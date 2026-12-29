const EventModel = require("../models/eventModel");
const { pool } = require("../config/db");

const NotificationService = require(
    "./notificationService"
);

// ==========================================
// TRẠNG THÁI SỰ KIỆN
// ==========================================

const VALID_STATUSES = [
    "draft",
    "published",
    "cancelled",
    "completed"
];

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

function validateId(value) {

    const id = Number(value);

    if (!Number.isSafeInteger(id) || id <= 0) {

        throw createError(
            "ID sự kiện không hợp lệ."
        );
    }

    return id;
}

// ==========================================
// KIỂM TRA QUYỀN QUẢN LÝ
// ==========================================

function getRoleName(user) {
    return String(user?.role_name || "").trim().toLowerCase();
}

function validateManager(user) {

    if (!user) {

        throw createError(
            "Bạn chưa đăng nhập.",
            401
        );
    }

    const roleName = getRoleName(user);

    if (
        roleName !== "admin" &&
        roleName !== "organizer"
    ) {

        throw createError(
            "Bạn không có quyền quản lý sự kiện.",
            403
        );
    }
}

// ==========================================
// KIỂM TRA QUYỀN SỞ HỮU SỰ KIỆN
// ==========================================

function validateOwnership(event, user) {

    validateManager(user);

    // Admin được quản lý tất cả sự kiện

    if (getRoleName(user) === "admin") {

        return;
    }

    // Organizer chỉ quản lý sự kiện của mình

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
// KIỂM TRA TRẠNG THÁI
// ==========================================

function validateStatus(status) {

    if (!VALID_STATUSES.includes(status)) {

        throw createError(
            "Trạng thái sự kiện không hợp lệ."
        );
    }
}

// ==========================================
// CHUẨN HÓA THỜI GIAN MYSQL
// ==========================================

function normalizeDateTime(value, fieldName) {

    if (typeof value !== "string") {

        throw createError(
            `${fieldName} không hợp lệ.`
        );
    }

    let dateTime = value.trim().replace("T", " ");

    // YYYY-MM-DD HH:mm

    if (dateTime.length === 16) {

        dateTime += ":00";
    }

    // YYYY-MM-DD HH:mm:ss

    if (
        !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/
            .test(dateTime)
    ) {

        throw createError(
            `${fieldName} không đúng định dạng.`
        );
    }

    // Kiểm tra theo múi giờ Việt Nam

    const date = new Date(
        dateTime.replace(" ", "T") + "+07:00"
    );

    if (Number.isNaN(date.getTime())) {

        throw createError(
            `${fieldName} không hợp lệ.`
        );
    }

    // Kiểm tra ngày không tồn tại

    const normalized = new Date(
        date.getTime() + 7 * 60 * 60 * 1000
    )
        .toISOString()
        .slice(0, 19)
        .replace("T", " ");

    if (normalized !== dateTime) {

        throw createError(
            `${fieldName} không tồn tại.`
        );
    }

    return dateTime;
}

// ==========================================
// CHUYỂN THỜI GIAN MYSQL SANG TIMESTAMP
// ==========================================

function toTimestamp(value) {

    if (value instanceof Date) {

        return value.getTime();
    }

    return new Date(
        String(value).replace(" ", "T") + "+07:00"
    ).getTime();
}

// ==========================================
// KIỂM TRA CHUỖI
// ==========================================

function cleanText(
    value,
    fieldName,
    maxLength,
    required = false
) {

    if (value === undefined || value === null) {

        if (required) {

            throw createError(
                `${fieldName} không được để trống.`
            );
        }

        return null;
    }

    if (typeof value !== "string") {

        throw createError(
            `${fieldName} không hợp lệ.`
        );
    }

    const text = value.trim();

    if (required && !text) {

        throw createError(
            `${fieldName} không được để trống.`
        );
    }

    if (text.length > maxLength) {

        throw createError(
            `${fieldName} không được vượt quá ${maxLength} ký tự.`
        );
    }

    return text || null;
}

// ==========================================
// KIỂM TRA DỮ LIỆU SỰ KIỆN
// ==========================================

function validateEventData(data) {

    if (!data || typeof data !== "object") {

        throw createError(
            "Dữ liệu sự kiện không hợp lệ."
        );
    }

    const title = cleanText(
        data.title,
        "Tên sự kiện",
        200,
        true
    );

    const description = cleanText(
        data.description,
        "Mô tả",
        10000
    );

    const location = cleanText(
        data.location,
        "Địa điểm",
        255,
        true
    );

    const imageUrl = cleanText(
        data.image_url,
        "Đường dẫn hình ảnh",
        500
    );

    // Chỉ chấp nhận URL HTTP hoặc HTTPS

    if (imageUrl) {

        try {

            const url = new URL(imageUrl);

            if (
                url.protocol !== "http:" &&
                url.protocol !== "https:"
            ) {

                throw new Error();
            }

        } catch {

            throw createError(
                "Đường dẫn hình ảnh không hợp lệ."
            );
        }
    }

    const startTime = normalizeDateTime(
        data.start_time,
        "Thời gian bắt đầu"
    );

    const endTime = normalizeDateTime(
        data.end_time,
        "Thời gian kết thúc"
    );

    if (
        toTimestamp(endTime) <=
        toTimestamp(startTime)
    ) {

        throw createError(
            "Thời gian kết thúc phải sau thời gian bắt đầu."
        );
    }

    let registrationDeadline = null;

    if (
        data.registration_deadline !== undefined &&
        data.registration_deadline !== null &&
        data.registration_deadline !== ""
    ) {

        registrationDeadline = normalizeDateTime(
            data.registration_deadline,
            "Hạn đăng ký"
        );

        if (
            toTimestamp(registrationDeadline) >
            toTimestamp(startTime)
        ) {

            throw createError(
                "Hạn đăng ký không được sau thời gian bắt đầu."
            );
        }
    }

    const maxParticipants = Number(
        data.max_participants
    );

    if (
        !Number.isInteger(maxParticipants) ||
        maxParticipants <= 0 ||
        maxParticipants > 2147483647
    ) {

        throw createError(
            "Số lượng người tham gia tối đa phải là số nguyên dương hợp lệ."
        );
    }

    return {

        title,

        description,

        location,

        start_time: startTime,

        end_time: endTime,

        registration_deadline: registrationDeadline,

        max_participants: maxParticipants,

        image_url: imageUrl
    };
}

// ==========================================
// LẤY DANH SÁCH SỰ KIỆN QUẢN LÝ
// ==========================================

async function getAllEvents(filters = {}, user) {

    validateManager(user);

    const queryFilters = {};

    if (filters.search) {

        queryFilters.search = cleanText(
            filters.search,
            "Từ khóa tìm kiếm",
            200
        );
    }

    if (filters.status) {

        validateStatus(filters.status);

        queryFilters.status = filters.status;
    }

    // Organizer chỉ xem sự kiện của mình

    if (getRoleName(user) === "organizer") {

        queryFilters.organizer_id = user.user_id;

    } else if (
        filters.organizer_id !== undefined &&
        filters.organizer_id !== ""
    ) {

        // Admin có thể lọc theo người tổ chức

        queryFilters.organizer_id = validateId(
            filters.organizer_id
        );
    }

    return EventModel.getAllEvents(queryFilters);
}

// ==========================================
// LẤY DANH SÁCH SỰ KIỆN ĐÃ CÔNG BỐ
// ==========================================

async function getPublicEvents(filters = {}) {

    const queryFilters = {

        status: "published"
    };

    if (filters.search) {

        queryFilters.search = cleanText(
            filters.search,
            "Từ khóa tìm kiếm",
            200
        );
    }

    const events = await EventModel.getAllEvents(
        queryFilters
    );

    // Chỉ hiển thị sự kiện chưa kết thúc

    return events.filter(
        (event) =>
            toTimestamp(event.end_time) > Date.now()
    );
}

// ==========================================
// LẤY CHI TIẾT SỰ KIỆN QUẢN LÝ
// ==========================================

async function getEventById(eventId, user) {

    validateManager(user);

    const id = validateId(eventId);

    const event = await EventModel.findById(id);

    if (!event) {

        throw createError(
            "Không tìm thấy sự kiện.",
            404
        );
    }

    validateOwnership(event, user);

    return event;
}

// ==========================================
// LẤY CHI TIẾT SỰ KIỆN CÔNG KHAI
// ==========================================

async function getPublicEventById(eventId) {

    const id = validateId(eventId);

    const event = await EventModel.findById(id);

    if (
        !event ||
        event.status !== "published" ||
        toTimestamp(event.end_time) <= Date.now()
    ) {

        throw createError(
            "Không tìm thấy sự kiện.",
            404
        );
    }

    return event;
}

// ==========================================
// TẠO SỰ KIỆN
// ==========================================

async function createEvent(data, user) {

    validateManager(user);

    const eventData = validateEventData(data);

    if (
        toTimestamp(eventData.start_time) <=
        Date.now()
    ) {

        throw createError(
            "Thời gian bắt đầu sự kiện phải ở tương lai."
        );
    }

    // Chỉ cho phép tạo bản nháp hoặc công bố

    const status = data.status ?? "draft";

    if (
        status !== "draft" &&
        status !== "published"
    ) {

        throw createError(
            "Sự kiện mới chỉ có thể là bản nháp hoặc đã công bố."
        );
    }

    // Người tạo chính là người tổ chức

    const eventId = await EventModel.createEvent({

        ...eventData,

        organizer_id: user.user_id,

        status
    });

    return EventModel.findById(eventId);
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
// KIỂM TRA THÔNG TIN SỰ KIỆN THAY ĐỔI
// ==========================================

function hasEventChanged(oldEvent, newEvent) {

    const textFields = [

        "title",

        "description",

        "location",

        "image_url"
    ];

    for (const field of textFields) {

        const oldValue = String(
            oldEvent[field] ?? ""
        ).trim();

        const newValue = String(
            newEvent[field] ?? ""
        ).trim();

        if (oldValue !== newValue) {

            return true;
        }
    }

    const dateFields = [

        "start_time",

        "end_time",

        "registration_deadline"
    ];

    for (const field of dateFields) {

        const oldValue = oldEvent[field] == null
            ? null
            : toTimestamp(oldEvent[field]);

        const newValue = newEvent[field] == null
            ? null
            : toTimestamp(newEvent[field]);

        if (oldValue !== newValue) {

            return true;
        }
    }

    return Number(oldEvent.max_participants) !==
           Number(newEvent.max_participants);
}

// ==========================================
// CẬP NHẬT SỰ KIỆN
// ==========================================

async function updateEvent(eventId, data, user) {

    validateManager(user);

    const id = validateId(eventId);

    const eventData = validateEventData(data);

    await withTransaction(async (connection) => {

        // Khóa sự kiện

        const event =
            await EventModel.findEventForUpdate(
                connection,
                id
            );

        if (!event) {

            throw createError(
                "Không tìm thấy sự kiện.",
                404
            );
        }

        // Kiểm tra quyền sở hữu

        validateOwnership(event, user);

        // Kiểm tra trạng thái sự kiện

        if (
            !["draft", "published"].includes(
                event.status
            )
        ) {

            throw createError(
                "Không thể chỉnh sửa sự kiện đã hủy hoặc đã hoàn thành.",
                409
            );
        }

        // Kiểm tra thời gian kết thúc

        if (
            toTimestamp(eventData.end_time) <=
            Date.now()
        ) {

            throw createError(
                "Thời gian kết thúc phải ở tương lai."
            );
        }

        // Đếm số lượng người đã đăng ký

        const registeredCount =
            await EventModel
                .countActiveRegistrationsInTransaction(
                    connection,
                    id
                );

        if (
            eventData.max_participants <
            registeredCount
        ) {

            throw createError(
                `Số lượng tối đa không được thấp hơn ${registeredCount} người đã đăng ký.`,
                409
            );
        }

        // Kiểm tra thông tin có thay đổi không

        const changed = hasEventChanged(
            event,
            eventData
        );

        if (!changed) {

            return;
        }

        // Cập nhật sự kiện

        const updated =
            await EventModel.updateEventInTransaction(
                connection,
                id,
                eventData
            );

        if (!updated) {

            throw createError(
                "Không thể cập nhật sự kiện. Vui lòng tải lại dữ liệu.",
                409
            );
        }

        // ==================================
        // VÔ HIỆU HÓA QR KHI THAY ĐỔI LỊCH
        // ==================================

        const scheduleChanged =

            toTimestamp(event.start_time) !==
            toTimestamp(eventData.start_time) ||

            toTimestamp(event.end_time) !==
            toTimestamp(eventData.end_time);

        if (scheduleChanged) {

            await connection.execute(
                `
                UPDATE events
                SET
                    checkin_enabled = 0,
                    checkin_token_hash = NULL,
                    checkin_token_expires_at = NULL
                WHERE event_id = ?
                `,
                [id]
            );
        }

        // ==================================
        // THÔNG BÁO CẬP NHẬT SỰ KIỆN
        // ==================================

        if (event.status === "published") {

            /*await NotificationService
                .notifyEventUpdated(
                    {
                        ...event,
                        ...eventData,
                        event_id: id
                    },
                    connection
                );
                */
        }

    });

    return EventModel.findById(id);
}

// ==========================================
// THAY ĐỔI TRẠNG THÁI SỰ KIỆN
// ==========================================

async function updateStatus(eventId, status, user) {

    validateManager(user);

    validateStatus(status);

    const id = validateId(eventId);

    await withTransaction(async (connection) => {

        // Khóa sự kiện

        const event =
            await EventModel.findEventForUpdate(
                connection,
                id
            );

        if (!event) {

            throw createError(
                "Không tìm thấy sự kiện.",
                404
            );
        }

        // Kiểm tra quyền sở hữu

        validateOwnership(event, user);

        // Trạng thái không thay đổi

        if (event.status === status) {

            return;
        }

        // Các trạng thái được phép chuyển đổi

        const allowedTransitions = {

            draft: [
                "published",
                "cancelled"
            ],

            published: [
                "cancelled",
                "completed"
            ],

            cancelled: [],

            completed: []
        };

        if (
            !allowedTransitions[event.status]
                ?.includes(status)
        ) {

            throw createError(
                `Không thể chuyển trạng thái từ ${event.status} sang ${status}.`,
                409
            );
        }

        // Kiểm tra khi công bố sự kiện

        if (
            status === "published" &&
            toTimestamp(event.start_time) <=
            Date.now()
        ) {

            throw createError(
                "Không thể công bố sự kiện đã đến hoặc qua thời gian bắt đầu.",
                409
            );
        }

        // Kiểm tra khi hoàn thành sự kiện

        if (
            status === "completed" &&
            toTimestamp(event.end_time) >
            Date.now()
        ) {

            throw createError(
                "Sự kiện chưa đến thời gian kết thúc.",
                409
            );
        }

        // Cập nhật trạng thái

        const updated =
            await EventModel.updateStatusInTransaction(
                connection,
                id,
                status
            );

        if (!updated) {

            throw createError(
                "Trạng thái sự kiện đã thay đổi. Vui lòng tải lại dữ liệu.",
                409
            );
        }

        // ==================================
        // THÔNG BÁO HỦY SỰ KIỆN
        // ==================================

        if (status === "cancelled") {

            /*await NotificationService
                .notifyEventCancelled(
                    event,
                    connection
                );*/
        }

    });

    return EventModel.findById(id);
}

// ==========================================
// XÓA SỰ KIỆN
// ==========================================

async function deleteEvent(eventId, user) {

    const event = await getEventById(
        eventId,
        user
    );

    if (event.status !== "draft") {

        throw createError(
            "Chỉ được xóa sự kiện ở trạng thái bản nháp.",
            409
        );
    }

    const registrationCount =
        await EventModel.countRegistrations(
            event.event_id
        );

    if (registrationCount > 0) {

        throw createError(
            "Sự kiện đã có dữ liệu đăng ký nên không thể xóa.",
            409
        );
    }

    try {

        const deleted = await EventModel.deleteEvent(

            event.event_id,

            event.organizer_id
        );

        if (!deleted) {

            throw createError(
                "Không thể xóa sự kiện. Vui lòng tải lại dữ liệu.",
                409
            );
        }

    } catch (error) {

        if (error.code === "ER_ROW_IS_REFERENCED_2") {

            throw createError(
                "Sự kiện có dữ liệu liên quan nên không thể xóa.",
                409
            );
        }

        throw error;
    }
}

// ==========================================
// EXPORT
// ==========================================

module.exports = {

    getAllEvents,

    getPublicEvents,

    getEventById,

    getPublicEventById,

    createEvent,

    updateEvent,

    updateStatus,

    deleteEvent

};