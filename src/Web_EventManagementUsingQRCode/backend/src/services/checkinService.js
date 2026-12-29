const { pool } = require("../config/db");

const CheckinModel = require(
    "../models/checkinModel"
);

const NotificationService = require(
    "./notificationService"
);

const {
    generateQRToken,
    hashQRToken,
    createQRPayload,
    generateQRImage,
    parseQRPayload
} = require("../utils/qrCode");

// ==========================================
// TẠO LỖI
// ==========================================

function createError(message, statusCode = 400) {

    const error = new Error(message);

    error.statusCode = statusCode;

    return error;
}

// ==========================================
// KIỂM TRA ID
// ==========================================

function validateId(value, fieldName = "ID") {

    const id = Number(value);

    if (!Number.isSafeInteger(id) || id <= 0) {

        throw createError(
            `${fieldName} không hợp lệ.`
        );
    }

    return id;
}

// ==========================================
// KIỂM TRA QUYỀN QUẢN LÝ
// ==========================================

function validateManager(user) {

    if (!user || !user.user_id) {

        throw createError(
            "Bạn chưa đăng nhập.",
            401
        );
    }

    if (
        !["admin", "organizer"].includes(
            user.role_name
        )
    ) {

        throw createError(
            "Bạn không có quyền quản lý điểm danh.",
            403
        );
    }
}

// ==========================================
// KIỂM TRA QUYỀN NGƯỜI THAM GIA
// ==========================================

function validateStudent(user) {

    if (!user || !user.user_id) {

        throw createError(
            "Bạn chưa đăng nhập.",
            401
        );
    }

    if (user.role_name !== "user") {

        throw createError(
            "Bạn không có quyền thực hiện điểm danh.",
            403
        );
    }
}

// ==========================================
// KIỂM TRA QUYỀN SỞ HỮU SỰ KIỆN
// ==========================================

function validateOwnership(event, user) {

    validateManager(user);

    if (user.role_name === "admin") {

        return;
    }

    if (
        Number(event.organizer_id) !==
        Number(user.user_id)
    ) {

        throw createError(
            "Bạn không có quyền quản lý sự kiện này.",
            403
        );
    }
}

// ==========================================
// KIỂM TRA SỰ KIỆN ĐANG DIỄN RA
// ==========================================

function validateRunningEvent(event) {

    if (event.status !== "published") {

        throw createError(
            "Sự kiện không ở trạng thái cho phép điểm danh.",
            409
        );
    }

    if (Number(event.is_running) !== 1) {

        throw createError(
            "Sự kiện chưa bắt đầu hoặc đã kết thúc.",
            409
        );
    }
}

// ==========================================
// TRANSACTION
// ==========================================

async function withTransaction(callback) {

    const connection = await pool.getConnection();

    try {

        await connection.query(
            "SET TRANSACTION ISOLATION LEVEL READ COMMITTED"
        );

        await connection.beginTransaction();

        const result = await callback(connection);

        await connection.commit();

        return result;

    } catch (error) {

        await connection.rollback();

        throw error;

    } finally {

        connection.release();

    }
}

// ==========================================
// TẠO HOẶC LÀM MỚI MÃ QR
// ==========================================

async function issueQRCode(
    eventId,
    user,
    refresh = false
) {

    validateManager(user);

    const id = validateId(
        eventId,
        "Mã sự kiện"
    );

    // Tạo token ngẫu nhiên

    const token = generateQRToken();

    // Mã hóa token trước khi lưu vào MySQL

    const tokenHash = hashQRToken(token);

    // Tạo nội dung QR

    const payload = createQRPayload(
        id,
        token
    );

    // Tạo hình ảnh QR Code

    const qrImage = await generateQRImage(
        payload
    );

    return await withTransaction(
        async (connection) => {

            // Khóa sự kiện

            const event =
                await CheckinModel.findEventForUpdate(
                    connection,
                    id
                );

            if (!event) {

                throw createError(
                    "Không tìm thấy sự kiện.",
                    404
                );
            }

            validateOwnership(event, user);

            validateRunningEvent(event);

            // Kiểm tra trạng thái điểm danh trước đó

            const wasEnabled =
                Number(event.checkin_enabled) === 1;

            // Chỉ làm mới QR khi đã mở điểm danh

            if (refresh && !wasEnabled) {

                throw createError(
                    "Bạn cần mở điểm danh trước khi làm mới mã QR.",
                    409
                );
            }

            // Cập nhật token và thời gian hết hạn

            const updated =
                await CheckinModel.updateQRToken(
                    connection,
                    id,
                    tokenHash
                );

            if (!updated) {

                throw createError(
                    "Không thể tạo mã QR cho sự kiện.",
                    409
                );
            }

            // ==================================
            // THÔNG BÁO MỞ ĐIỂM DANH
            // ==================================

            // Chỉ gửi khi chuyển từ đóng sang mở.
            // Không gửi khi làm mới mã QR.

            if (!refresh && !wasEnabled) {

                /*await NotificationService
                    .notifyCheckinOpened(
                        event,
                        connection
                    );*/
            }

            // Lấy thông tin sự kiện sau cập nhật

            const updatedEvent =
                await CheckinModel.findEventById(
                    id,
                    connection
                );

            return {

                event_id: id,

                title: updatedEvent.title,

                checkin_enabled: true,

                qr_image: qrImage,

                qr_payload: payload,

                expires_at:
                    updatedEvent.checkin_token_expires_at

            };

        }
    );
}

// ==========================================
// MỞ ĐIỂM DANH
// ==========================================

async function openCheckin(eventId, user) {

    return await issueQRCode(
        eventId,
        user,
        false
    );
}

// ==========================================
// LÀM MỚI MÃ QR
// ==========================================

async function refreshQRCode(eventId, user) {

    return await issueQRCode(
        eventId,
        user,
        true
    );
}

// ==========================================
// ĐÓNG ĐIỂM DANH
// ==========================================

async function closeCheckin(eventId, user) {

    validateManager(user);

    const id = validateId(
        eventId,
        "Mã sự kiện"
    );

    return await withTransaction(
        async (connection) => {

            const event =
                await CheckinModel.findEventForUpdate(
                    connection,
                    id
                );

            if (!event) {

                throw createError(
                    "Không tìm thấy sự kiện.",
                    404
                );
            }

            validateOwnership(event, user);

            await CheckinModel.closeCheckin(
                connection,
                id
            );

            return {

                event_id: id,

                checkin_enabled: false,

                qr_valid: false

            };

        }
    );
}

// ==========================================
// LẤY TRẠNG THÁI ĐIỂM DANH
// ==========================================

async function getCheckinStatus(eventId, user) {

    validateManager(user);

    const id = validateId(
        eventId,
        "Mã sự kiện"
    );

    const event =
        await CheckinModel.findEventById(id);

    if (!event) {

        throw createError(
            "Không tìm thấy sự kiện.",
            404
        );
    }

    validateOwnership(event, user);

    const summary =
        await CheckinModel.getCheckinSummary(id);

    const isRunning =

        event.status === "published" &&

        Number(event.is_running) === 1;

    const checkinEnabled =

        Number(event.checkin_enabled) === 1;

    const qrValid =

        isRunning &&

        checkinEnabled &&

        Number(event.qr_valid) === 1;

    return {

        event_id: id,

        title: event.title,

        status: event.status,

        start_time: event.start_time,

        end_time: event.end_time,

        is_running: isRunning,

        checkin_enabled: checkinEnabled,

        qr_valid: qrValid,

        expires_at:
            event.checkin_token_expires_at,

        summary: {

            total_registered:
                Number(summary.total_registered || 0),

            total_checked_in:
                Number(summary.total_checked_in || 0),

            total_not_checked_in:
                Number(summary.total_not_checked_in || 0),

            total_qr:
                Number(summary.total_qr || 0),

            total_manual:
                Number(summary.total_manual || 0)

        }

    };
}

// ==========================================
// ĐIỂM DANH BẰNG QR CODE
// ==========================================

async function scanQRCode(payload, user) {

    validateStudent(user);

    // Phân tích nội dung QR

    const qrData = parseQRPayload(payload);

    if (!qrData) {

        throw createError(
            "Mã QR không hợp lệ."
        );
    }

    try {

        return await withTransaction(
            async (connection) => {

                // Khóa sự kiện

                const event =
                    await CheckinModel.findEventForUpdate(
                        connection,
                        qrData.event_id
                    );

                if (!event) {

                    throw createError(
                        "Không tìm thấy sự kiện.",
                        404
                    );
                }

                validateRunningEvent(event);

                // Kiểm tra đã mở điểm danh chưa

                if (
                    Number(event.checkin_enabled) !== 1
                ) {

                    throw createError(
                        "Sự kiện chưa mở điểm danh.",
                        409
                    );
                }

                // Kiểm tra thời hạn mã QR

                if (Number(event.qr_valid) !== 1) {

                    throw createError(
                        "Mã QR đã hết hạn.",
                        409
                    );
                }

                // Kiểm tra token

                const tokenHash = hashQRToken(
                    qrData.token
                );

                if (
                    tokenHash !==
                    event.checkin_token_hash
                ) {

                    throw createError(
                        "Mã QR không hợp lệ hoặc đã được thay thế.",
                        409
                    );
                }

                // Kiểm tra người dùng đã đăng ký chưa

                const registration =
                    await CheckinModel
                        .findRegistrationByUser(
                            connection,
                            event.event_id,
                            user.user_id
                        );

                if (
                    !registration ||
                    registration.status !== "registered"
                ) {

                    throw createError(
                        "Bạn chưa đăng ký tham gia sự kiện này.",
                        403
                    );
                }

                // Kiểm tra điểm danh trùng lặp

                const existingCheckin =
                    await CheckinModel
                        .findCheckinByRegistration(
                            connection,
                            registration.registration_id
                        );

                if (existingCheckin) {

                    throw createError(
                        "Bạn đã điểm danh sự kiện này.",
                        409
                    );
                }

                // Kiểm tra lại thời gian trước khi lưu

                const latestEvent =
                    await CheckinModel.findEventById(
                        event.event_id,
                        connection
                    );

                validateRunningEvent(latestEvent);

                if (
                    Number(latestEvent.checkin_enabled) !== 1 ||
                    Number(latestEvent.qr_valid) !== 1
                ) {

                    throw createError(
                        "Mã QR đã hết hạn hoặc điểm danh đã đóng.",
                        409
                    );
                }

                // Lưu điểm danh

                const checkinId =
                    await CheckinModel.createQRCheckin(
                        connection,
                        registration.registration_id
                    );

                // ==================================
                // THÔNG BÁO ĐIỂM DANH QR THÀNH CÔNG
                // ==================================

                /*await NotificationService
                    .notifyCheckinSuccess(
                        user.user_id,
                        event,
                        "qr",
                        connection
                    );*/

                return await CheckinModel.findCheckinById(
                    checkinId,
                    connection
                );

            }
        );

    } catch (error) {

        if (error.code === "ER_DUP_ENTRY") {

            throw createError(
                "Bạn đã điểm danh sự kiện này.",
                409
            );
        }

        throw error;

    }
}

// ==========================================
// ĐIỂM DANH THỦ CÔNG
// ==========================================

async function manualCheckin(data, user) {

    validateManager(user);

    if (!data || typeof data !== "object") {

        throw createError(
            "Dữ liệu điểm danh không hợp lệ."
        );
    }

    const registrationId = validateId(
        data.registration_id,
        "Mã đăng ký"
    );

    let note = null;

    if (
        data.note !== undefined &&
        data.note !== null
    ) {

        if (
            typeof data.note !== "string" ||
            data.note.trim().length > 255
        ) {

            throw createError(
                "Ghi chú không hợp lệ."
            );
        }

        note = data.note.trim() || null;
    }

    // Lấy thông tin đăng ký ban đầu

    const initialRegistration =
        await CheckinModel.findRegistrationById(
            registrationId
        );

    if (!initialRegistration) {

        throw createError(
            "Không tìm thấy thông tin đăng ký.",
            404
        );
    }

    try {

        return await withTransaction(
            async (connection) => {

                // Khóa sự kiện

                const event =
                    await CheckinModel.findEventForUpdate(
                        connection,
                        initialRegistration.event_id
                    );

                if (!event) {

                    throw createError(
                        "Không tìm thấy sự kiện.",
                        404
                    );
                }

                validateOwnership(event, user);

                validateRunningEvent(event);

                // Kiểm tra đã mở điểm danh chưa

                if (
                    Number(event.checkin_enabled) !== 1
                ) {

                    throw createError(
                        "Sự kiện chưa mở điểm danh.",
                        409
                    );
                }

                // Đọc lại thông tin đăng ký

                const registration =
                    await CheckinModel.findRegistrationById(
                        registrationId,
                        connection
                    );

                if (
                    !registration ||
                    Number(registration.event_id) !==
                    Number(event.event_id) ||
                    registration.status !== "registered"
                ) {

                    throw createError(
                        "Thông tin đăng ký không hợp lệ.",
                        409
                    );
                }

                // Kiểm tra đã điểm danh chưa

                const existingCheckin =
                    await CheckinModel
                        .findCheckinByRegistration(
                            connection,
                            registrationId
                        );

                if (existingCheckin) {

                    throw createError(
                        "Người tham gia đã được điểm danh.",
                        409
                    );
                }

                // Kiểm tra lại thời gian sự kiện

                const latestEvent =
                    await CheckinModel.findEventById(
                        event.event_id,
                        connection
                    );

                validateRunningEvent(latestEvent);

                if (
                    Number(latestEvent.checkin_enabled) !== 1
                ) {

                    throw createError(
                        "Điểm danh đã đóng.",
                        409
                    );
                }

                // Lưu điểm danh thủ công

                const checkinId =
                    await CheckinModel.createManualCheckin(
                        connection,
                        registrationId,
                        user.user_id,
                        note
                    );

                // ==================================
                // THÔNG BÁO ĐIỂM DANH THỦ CÔNG
                // ==================================

                /*await NotificationService
                    .notifyCheckinSuccess(
                        registration.user_id,
                        event,
                        "manual",
                        connection
                    );*/

                return await CheckinModel.findCheckinById(
                    checkinId,
                    connection
                );

            }
        );

    } catch (error) {

        if (error.code === "ER_DUP_ENTRY") {

            throw createError(
                "Người tham gia đã được điểm danh.",
                409
            );
        }

        throw error;

    }
}

// ==========================================
// DANH SÁCH NGƯỜI THAM GIA
// ==========================================

async function getEventParticipants(
    eventId,
    filters = {},
    user
) {

    validateManager(user);

    const id = validateId(
        eventId,
        "Mã sự kiện"
    );

    const event =
        await CheckinModel.findEventById(id);

    if (!event) {

        throw createError(
            "Không tìm thấy sự kiện.",
            404
        );
    }

    validateOwnership(event, user);

    const validFilters = {};

    // Kiểm tra từ khóa tìm kiếm

    if (filters.search !== undefined) {

        if (
            typeof filters.search !== "string" ||
            filters.search.length > 200
        ) {

            throw createError(
                "Từ khóa tìm kiếm không hợp lệ."
            );
        }

        validFilters.search =
            filters.search.trim();
    }

    // Kiểm tra bộ lọc điểm danh

    if (
        filters.checked_in !== undefined &&
        filters.checked_in !== ""
    ) {

        if (
            !["0", "1"].includes(
                filters.checked_in
            )
        ) {

            throw createError(
                "Trạng thái điểm danh không hợp lệ."
            );
        }

        validFilters.checked_in =
            filters.checked_in;
    }

    return await CheckinModel.getEventParticipants(
        id,
        validFilters
    );
}

// ==========================================
// LỊCH SỬ ĐIỂM DANH CÁ NHÂN
// ==========================================

async function getMyCheckins(user) {

    validateStudent(user);

    return await CheckinModel.getMyCheckins(
        user.user_id
    );
}

// ==========================================
// EXPORT
// ==========================================

module.exports = {

    openCheckin,

    refreshQRCode,

    closeCheckin,

    getCheckinStatus,

    scanQRCode,

    manualCheckin,

    getEventParticipants,

    getMyCheckins

};