const RegistrationService = require("../services/registrationService");

// ==========================================
// XỬ LÝ LỖI
// ==========================================

function handleError(res, error) {

    const statusCode = error.statusCode || 500;

    if (statusCode === 500) {
        console.error(error);
    }

    return res.status(statusCode).json({
        success: false,
        message: statusCode === 500
            ? "Lỗi máy chủ."
            : error.message
    });
}

// ==========================================
// ĐĂNG KÝ THAM GIA SỰ KIỆN
// ANDROID APP
// ==========================================

async function registerEvent(req, res) {

    try {

        const { event_id } = req.body || {};

        const registration =
            await RegistrationService.registerEvent(
                event_id,
                req.user
            );

        return res.status(201).json({
            success: true,
            message: "Đăng ký sự kiện thành công.",
            data: registration
        });

    } catch (error) {

    console.error("Lỗi đăng ký sự kiện:", error);

    return handleError(res, error);
    }
}

// ==========================================
// HỦY ĐĂNG KÝ
// ANDROID APP
// ==========================================

async function cancelRegistration(req, res) {

    try {

        const registration =
            await RegistrationService.cancelRegistration(
                req.params.id,
                req.user
            );

        return res.status(200).json({
            success: true,
            message: "Hủy đăng ký sự kiện thành công.",
            data: registration
        });

    } catch (error) {

        return handleError(res, error);
    }
}

// ==========================================
// DANH SÁCH SỰ KIỆN ĐÃ ĐĂNG KÝ
// ANDROID APP
// ==========================================

async function getMyRegistrations(req, res) {

    try {

        const registrations =
            await RegistrationService.getMyRegistrations(
                req.query,
                req.user
            );

        return res.status(200).json({
            success: true,
            message: "Lấy danh sách đăng ký thành công.",
            total: registrations.length,
            data: registrations
        });

    } catch (error) {

        return handleError(res, error);
    }
}

// ==========================================
// DANH SÁCH SỰ KIỆN ĐÃ THAM GIA
// ANDROID APP
// ==========================================

async function getMyAttendedEvents(req, res) {

    try {

        const events =
            await RegistrationService.getMyAttendedEvents(
                req.user
            );

        return res.status(200).json({
            success: true,
            message: "Lấy danh sách sự kiện đã tham gia thành công.",
            total: events.length,
            data: events
        });

    } catch (error) {

        return handleError(res, error);
    }
}

// ==========================================
// KIỂM TRA TRẠNG THÁI ĐĂNG KÝ
// ANDROID APP
// ==========================================

async function getMyRegistrationStatus(req, res) {

    try {

        const registration =
            await RegistrationService.getMyRegistrationStatus(
                req.params.eventId,
                req.user
            );

        return res.status(200).json({
            success: true,
            message: "Lấy trạng thái đăng ký thành công.",
            data: registration
        });

    } catch (error) {

        return handleError(res, error);
    }
}

// ==========================================
// DANH SÁCH NGƯỜI ĐĂNG KÝ
// WEB APP - ADMIN / ORGANIZER
// ==========================================

async function getEventRegistrations(req, res) {

    try {

        const registrations =
            await RegistrationService.getEventRegistrations(
                req.params.eventId,
                req.query,
                req.user
            );

        return res.status(200).json({
            success: true,
            message: "Lấy danh sách người đăng ký thành công.",
            total: registrations.length,
            data: registrations
        });

    } catch (error) {

        return handleError(res, error);
    }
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