const StatisticsModel =
    require("../models/statisticsModel");

// ==========================================
// XỬ LÝ LỖI
// ==========================================

function createError(
    message,
    statusCode = 400
) {
    const error = new Error(message);

    error.statusCode = statusCode;

    return error;
}

// ==========================================
// KIỂM TRA PHÂN QUYỀN
// ==========================================

function getOrganizerScope(user) {
    if (!user) {
        throw createError(
            "Bạn chưa đăng nhập.",
            401
        );
    }

    // Admin xem toàn hệ thống
    if (user.role_name === "admin") {
        return null;
    }

    // Organizer chỉ xem sự kiện của mình
    if (user.role_name === "organizer") {
        const id = Number(user.user_id);

        if (
            !Number.isSafeInteger(id) ||
            id <= 0
        ) {
            throw createError(
                "Tài khoản không hợp lệ.",
                403
            );
        }

        return id;
    }

    throw createError(
        "Bạn không có quyền xem thống kê.",
        403
    );
}

// ==========================================
// KIỂM TRA ID
// ==========================================

function validateId(value) {
    const id = Number(value);

    if (
        !Number.isSafeInteger(id) ||
        id <= 0
    ) {
        throw createError(
            "ID không hợp lệ."
        );
    }

    return id;
}

// ==========================================
// KIỂM TRA NĂM
// ==========================================

function validateYear(value) {
    const currentYear = Number(
        new Intl.DateTimeFormat("en", {
            year: "numeric",
            timeZone: "Asia/Ho_Chi_Minh"
        }).format(new Date())
    );

    const year = value === undefined ||
        value === ""
        ? currentYear
        : Number(value);

    if (
        !Number.isInteger(year) ||
        year < 2000 ||
        year > 2100
    ) {
        throw createError(
            "Năm thống kê không hợp lệ."
        );
    }

    return year;
}

// ==========================================
// KIỂM TRA NGÀY
// ==========================================

function validateDate(value) {
    if (
        typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
        throw createError(
            "Ngày phải có định dạng YYYY-MM-DD."
        );
    }

    const date = new Date(
        value + "T00:00:00Z"
    );

    if (
        Number.isNaN(date.getTime()) ||
        date.toISOString().slice(0, 10) !== value
    ) {
        throw createError(
            "Ngày không hợp lệ."
        );
    }

    return value;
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

        result.search =
            filters.search.trim();
    }

    if (
        filters.status !== undefined &&
        filters.status !== ""
    ) {
        const allowedStatuses = [
            "draft",
            "published",
            "cancelled",
            "completed"
        ];

        if (
            !allowedStatuses.includes(
                filters.status
            )
        ) {
            throw createError(
                "Trạng thái sự kiện không hợp lệ."
            );
        }

        result.status = filters.status;
    }

    if (filters.from_date) {
        result.from_date =
            validateDate(filters.from_date);
    }

    if (filters.to_date) {
        result.to_date =
            validateDate(filters.to_date);
    }

    if (
        result.from_date &&
        result.to_date &&
        result.from_date > result.to_date
    ) {
        throw createError(
            "Ngày bắt đầu không được lớn hơn ngày kết thúc."
        );
    }

    return result;
}

// ==========================================
// CHUYỂN SỐ LIỆU MYSQL SANG NUMBER
// ==========================================

function normalizeNumbers(data) {
    const result = {};

    for (const [key, value] of Object.entries(data)) {
        result[key] = Number(value || 0);
    }

    return result;
}

// ==========================================
// CHUẨN HÓA THỐNG KÊ SỰ KIỆN
// ==========================================

function normalizeEvent(event) {
    return {
        ...event,

        total_registered:
            Number(event.total_registered || 0),

        total_checked_in:
            Number(event.total_checked_in || 0),

        total_not_checked_in:
            Number(event.total_not_checked_in || 0),

        total_qr:
            Number(event.total_qr || 0),

        total_manual:
            Number(event.total_manual || 0),

        checkin_rate:
            Number(event.checkin_rate || 0),

        total_reviews:
            Number(event.total_reviews || 0),

        average_rating:
            Number(event.average_rating || 0)
    };
}

// ==========================================
// THỐNG KÊ TỔNG QUAN
// ==========================================
async function getOverview(user) {
    const organizerId =
        getOrganizerScope(user);

    const [
        eventSummary,
        participationSummary,
        cancelledSummary,
        userSummary
    ] = await Promise.all([

        StatisticsModel.getEventSummary(
            organizerId
        ),

        StatisticsModel.getParticipationSummary(
            organizerId
        ),

        StatisticsModel.getCancelledRegistrations(
            organizerId
        ),

        user.role_name === "admin"
            ? StatisticsModel.getUserSummary()
            : Promise.resolve(null)
    ]);

    const events =
        normalizeNumbers(eventSummary);

    const participation =
        normalizeNumbers(participationSummary);

    const cancelled =
        normalizeNumbers(cancelledSummary);

    const checkinRate =
        participation.total_registered > 0

            ? Number((
                participation.total_checked_in
                * 100
                / participation.total_registered
            ).toFixed(2))

            : 0;

    return {
        scope: user.role_name === "admin"
            ? "system"
            : "organizer",

        users: userSummary
            ? normalizeNumbers(userSummary)
            : null,

        events: events,

        participation: {
            ...participation,
            ...cancelled,

            checkin_rate: checkinRate
        }
    };
}

// ==========================================
// THỐNG KÊ THEO DANH SÁCH SỰ KIỆN
// ==========================================

async function getEventStatistics(
    filters,
    user
) {
    const organizerId =
        getOrganizerScope(user);

    const queryFilters =
        validateFilters(filters);

    const rows =
        await StatisticsModel.getEventStatistics(
            organizerId,
            queryFilters
        );

    return rows.map(normalizeEvent);
}

// ==========================================
// THỐNG KÊ CHI TIẾT SỰ KIỆN
// ==========================================

async function getEventStatisticsById(
    eventId,
    user
) {
    const organizerId =
        getOrganizerScope(user);

    const id = validateId(eventId);

    const event =
        await StatisticsModel.getEventStatisticsById(
            id,
            organizerId
        );

    if (!event) {
        throw createError(
            "Không tìm thấy sự kiện hoặc bạn không có quyền truy cập.",
            404
        );
    }

    return normalizeEvent(event);
}

// ==========================================
// THỐNG KÊ THEO THÁNG
// ==========================================

async function getMonthlyStatistics(
    yearValue,
    user
) {
    const organizerId =
        getOrganizerScope(user);

    const year =
        validateYear(yearValue);

    const [
        events,
        registrations,
        checkins
    ] = await Promise.all([

        StatisticsModel.getMonthlyEvents(
            year,
            organizerId
        ),

        StatisticsModel.getMonthlyRegistrations(
            year,
            organizerId
        ),

        StatisticsModel.getMonthlyCheckins(
            year,
            organizerId
        )
    ]);

    // Khởi tạo đầy đủ 12 tháng
    const months = Array.from(
        { length: 12 },
        (_, index) => ({
            month: index + 1,

            label: "Tháng " + (index + 1),

            total_events: 0,

            total_registrations: 0,

            total_checkins: 0,

            total_qr: 0,

            total_manual: 0
        })
    );

    for (const item of events) {
        const index = Number(item.month) - 1;

        months[index].total_events =
            Number(item.total_events);
    }

    for (const item of registrations) {
        const index = Number(item.month) - 1;

        months[index].total_registrations =
            Number(item.total_registrations);
    }

    for (const item of checkins) {
        const index = Number(item.month) - 1;

        months[index].total_checkins =
            Number(item.total_checkins);

        months[index].total_qr =
            Number(item.total_qr);

        months[index].total_manual =
            Number(item.total_manual);
    }

    return {
        year: year,
        months: months
    };
}

// ==========================================
// DỮ LIỆU DASHBOARD
// ==========================================

async function getDashboard(user) {
    const organizerId =
        getOrganizerScope(user);

    const [
        overview,
        upcomingEvents,
        recentCheckins,
        monthlyStatistics
    ] = await Promise.all([

        getOverview(user),

        StatisticsModel.getUpcomingEvents(
            organizerId
        ),

        StatisticsModel.getRecentCheckins(
            organizerId
        ),

        getMonthlyStatistics(
            undefined,
            user
        )
    ]);

    return {
        overview: overview,

        upcoming_events: upcomingEvents,

        recent_checkins: recentCheckins,

        monthly_statistics: monthlyStatistics
    };
}

// ==========================================
// EXPORT
// ==========================================

module.exports = {
    getOverview,
    getEventStatistics,
    getEventStatisticsById,
    getMonthlyStatistics,
    getDashboard
};