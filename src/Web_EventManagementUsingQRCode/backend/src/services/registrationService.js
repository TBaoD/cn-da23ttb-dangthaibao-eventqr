const { pool } = require("../config/db");

const RegistrationModel = require(
    "../models/registrationModel"
);

/*const NotificationService = require(
    "../services/notificationService"
);
*/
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
            "Bạn không có quyền đăng ký sự kiện.",
            403
        );

    }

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
            "Bạn không có quyền thực hiện chức năng này.",
            403
        );

    }

}

// ==========================================
// KIỂM TRA BỘ LỌC
// ==========================================

function validateFilters(filters = {}) {

    const result = {};

    if (filters.search !== undefined) {

        if (
            typeof filters.search !== "string" ||
            filters.search.length > 200
        ) {

            throw createError(
                "Từ khóa tìm kiếm không hợp lệ."
            );

        }

        result.search = filters.search.trim();

    }

    if (
        filters.status !== undefined &&
        filters.status !== ""
    ) {

        if (
            !["registered", "cancelled"].includes(
                filters.status
            )
        ) {

            throw createError(
                "Trạng thái đăng ký không hợp lệ."
            );

        }

        result.status = filters.status;

    }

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

        result.checked_in = filters.checked_in;

    }

    return result;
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
// ĐĂNG KÝ SỰ KIỆN
// ==========================================

async function registerEvent(eventId, user) {

    validateStudent(user);

    const id = validateId(
        eventId,
        "Mã sự kiện"
    );

    try {

        return await withTransaction(
            async (connection) => {

                // Khóa sự kiện để tránh đăng ký
                // vượt quá số lượng cho phép

                const event =
                    await RegistrationModel.findEventForUpdate(
                        connection,
                        id
                    );

                if (!event) {

                    throw createError(
                        "Không tìm thấy sự kiện.",
                        404
                    );

                }

                // Kiểm tra trạng thái sự kiện

                if (event.status !== "published") {

                    throw createError(
                        "Sự kiện chưa mở đăng ký hoặc đã bị đóng.",
                        409
                    );

                }

                // Kiểm tra thời gian bắt đầu

                if (!Number(event.not_started)) {

                    throw createError(
                        "Sự kiện đã bắt đầu.",
                        409
                    );

                }

                // Kiểm tra hạn đăng ký

                if (!Number(event.registration_open)) {

                    throw createError(
                        "Sự kiện đã hết hạn đăng ký.",
                        409
                    );

                }

                // Kiểm tra người dùng đã đăng ký chưa

                const existingRegistration =
                    await RegistrationModel.findByEventAndUser(
                        id,
                        user.user_id,
                        connection
                    );

                if (
                    existingRegistration &&
                    existingRegistration.status === "registered"
                ) {

                    throw createError(
                        "Bạn đã đăng ký sự kiện này.",
                        409
                    );

                }

                // Kiểm tra số lượng đăng ký

                const totalRegistered =
                    await RegistrationModel.countRegistered(
                        connection,
                        id
                    );

                if (
                    totalRegistered >=
                    Number(event.max_participants)
                ) {

                    throw createError(
                        "Sự kiện đã đủ số lượng người tham gia.",
                        409
                    );

                }

                let registrationId;

                // Đăng ký lại nếu trước đó đã hủy

                if (
                    existingRegistration &&
                    existingRegistration.status === "cancelled"
                ) {

                    const hasCheckin =
                        await RegistrationModel.hasCheckin(
                            connection,
                            existingRegistration.registration_id
                        );

                    if (hasCheckin) {

                        throw createError(
                            "Không thể đăng ký lại sự kiện đã điểm danh.",
                            409
                        );

                    }

                    const updated =
                        await RegistrationModel.reactivateRegistration(
                            connection,
                            existingRegistration.registration_id
                        );

                    if (!updated) {

                        throw createError(
                            "Không thể đăng ký lại sự kiện.",
                            409
                        );

                    }

                    registrationId =
                        existingRegistration.registration_id;

                } else {

                    // Tạo đăng ký mới

                    registrationId =
                        await RegistrationModel.createRegistration(
                            connection,
                            id,
                            user.user_id
                        );

                }

                // ==================================
                // TẠO THÔNG BÁO ĐĂNG KÝ THÀNH CÔNG
                // ==================================

                /*await NotificationService
                    .notifyRegistrationSuccess(
                        user.user_id,
                        event,
                        connection
                    );*/

                // Trả về thông tin đăng ký

                return await RegistrationModel.findById(
                    registrationId,
                    connection
                );

            }
        );

    } catch (error) {

        if (error.code === "ER_DUP_ENTRY") {

            throw createError(
                "Bạn đã đăng ký sự kiện này.",
                409
            );

        }

        throw error;

    }

}

// ==========================================
// HỦY ĐĂNG KÝ SỰ KIỆN
// ==========================================

async function cancelRegistration(
    registrationId,
    user
) {

    validateStudent(user);

    const id = validateId(
        registrationId,
        "Mã đăng ký"
    );

    // Lấy thông tin đăng ký ban đầu

    const initialRegistration =
        await RegistrationModel.findById(id);

    if (
        !initialRegistration ||
        Number(initialRegistration.user_id) !==
        Number(user.user_id)
    ) {

        throw createError(
            "Không tìm thấy thông tin đăng ký.",
            404
        );

    }

    return await withTransaction(
        async (connection) => {

            // Khóa sự kiện trước khi hủy đăng ký

            const event =
                await RegistrationModel.findEventForUpdate(
                    connection,
                    initialRegistration.event_id
                );

            if (!event) {

                throw createError(
                    "Không tìm thấy sự kiện.",
                    404
                );

            }

            // Đọc lại thông tin đăng ký

            const registration =
                await RegistrationModel.findById(
                    id,
                    connection
                );

            if (
                !registration ||
                Number(registration.user_id) !==
                Number(user.user_id)
            ) {

                throw createError(
                    "Không tìm thấy thông tin đăng ký.",
                    404
                );

            }

            if (registration.status !== "registered") {

                throw createError(
                    "Đăng ký này đã được hủy.",
                    409
                );

            }

            // Không cho hủy nếu đã điểm danh

            const hasCheckin =
                await RegistrationModel.hasCheckin(
                    connection,
                    id
                );

            if (hasCheckin) {

                throw createError(
                    "Không thể hủy đăng ký sau khi đã điểm danh.",
                    409
                );

            }

            // Không cho hủy khi sự kiện đã bắt đầu

            if (!Number(event.not_started)) {

                throw createError(
                    "Không thể hủy đăng ký khi sự kiện đã bắt đầu.",
                    409
                );

            }

            if (event.status === "completed") {

                throw createError(
                    "Sự kiện đã hoàn thành.",
                    409
                );

            }

            // Cập nhật trạng thái đăng ký

            const cancelled =
                await RegistrationModel.cancelRegistration(
                    connection,
                    id,
                    user.user_id
                );

            if (!cancelled) {

                throw createError(
                    "Không thể hủy đăng ký.",
                    409
                );

            }

            // ==================================
            // TẠO THÔNG BÁO HỦY ĐĂNG KÝ
            // ==================================

            /*await NotificationService
                .notifyRegistrationCancelled(
                    user.user_id,
                    event,
                    connection
                );*/

            return await RegistrationModel.findById(
                id,
                connection
            );

        }
    );

}

// ==========================================
// DANH SÁCH SỰ KIỆN ĐÃ ĐĂNG KÝ
// ==========================================

async function getMyRegistrations(
    filters,
    user
) {

    validateStudent(user);

    const validFilters = validateFilters(
        filters
    );

    return await RegistrationModel.getMyRegistrations(
        user.user_id,
        validFilters
    );

}

// ==========================================
// DANH SÁCH SỰ KIỆN ĐÃ THAM GIA
// ==========================================

async function getMyAttendedEvents(user) {

    validateStudent(user);

    return await RegistrationModel.getMyAttendedEvents(
        user.user_id
    );

}

// ==========================================
// KIỂM TRA TRẠNG THÁI ĐĂNG KÝ
// ==========================================

async function getMyRegistrationStatus(
    eventId,
    user
) {

    validateStudent(user);

    const id = validateId(
        eventId,
        "Mã sự kiện"
    );

    const event =
        await RegistrationModel.findEventById(id);

    if (!event) {

        throw createError(
            "Không tìm thấy sự kiện.",
            404
        );

    }

    const registration =
        await RegistrationModel.findByEventAndUser(
            id,
            user.user_id
        );

    if (
        event.status === "draft" &&
        !registration
    ) {

        throw createError(
            "Không tìm thấy sự kiện.",
            404
        );

    }

    if (!registration) {

        return {

            event_id: id,

            is_registered: false,

            registration_id: null,

            registration_status: null,

            registered_at: null,

            cancelled_at: null,

            is_checked_in: false

        };

    }

    const detail =
        await RegistrationModel.findById(
            registration.registration_id
        );

    return {

        event_id: id,

        is_registered:
            registration.status === "registered",

        registration_id:
            registration.registration_id,

        registration_status:
            registration.status,

        registered_at:
            registration.registered_at,

        cancelled_at:
            registration.cancelled_at,

        is_checked_in:
            Boolean(detail?.checkin_id)

    };

}

// ==========================================
// DANH SÁCH ĐĂNG KÝ THEO SỰ KIỆN
// ==========================================

async function getEventRegistrations(
    eventId,
    filters,
    user
) {

    validateManager(user);

    const id = validateId(
        eventId,
        "Mã sự kiện"
    );

    const event =
        await RegistrationModel.findEventById(id);

    if (!event) {

        throw createError(
            "Không tìm thấy sự kiện.",
            404
        );

    }

    // Organizer chỉ được xem sự kiện của mình

    if (
        user.role_name === "organizer" &&
        Number(event.organizer_id) !==
        Number(user.user_id)
    ) {

        throw createError(
            "Bạn không có quyền xem sự kiện này.",
            403
        );

    }

    const validFilters =
        validateFilters(filters);

    return await RegistrationModel.getEventRegistrations(
        id,
        validFilters
    );

}

// ==========================================
// EXPORT
// ==========================================

module.exports = {

    registerEvent,

    cancelRegistration,

    getMyRegistrations,

    getMyAttendedEvents,

    getMyRegistrationStatus,

    getEventRegistrations

};