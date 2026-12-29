const EventService = require("../services/eventService");

// ==========================================
// XỬ LÝ LỖI
// ==========================================

function handleError(res, error) {

    const statusCode = error.statusCode || 500;

    if (statusCode === 500) {
        console.error("Event API Error:", error);
    }

    return res.status(statusCode).json({
        success: false,
        message: statusCode === 500
            ? "Lỗi máy chủ."
            : error.message
    });
}

// ==========================================
// LẤY DANH SÁCH SỰ KIỆN QUẢN LÝ
// ==========================================

async function getAllEvents(req, res) {

    try {

        const events = await EventService.getAllEvents(
            req.query,
            req.user
        );

        return res.status(200).json({
            success: true,
            message: "Lấy danh sách sự kiện thành công.",
            total: events.length,
            data: events
        });

    } catch (error) {

        return handleError(res, error);
    }
}

// ==========================================
// LẤY DANH SÁCH SỰ KIỆN CÔNG KHAI
// ==========================================

async function getPublicEvents(req, res) {

    try {

        const events = await EventService.getPublicEvents(
            req.query
        );

        return res.status(200).json({
            success: true,
            message: "Lấy danh sách sự kiện thành công.",
            total: events.length,
            data: events
        });

    } catch (error) {

        return handleError(res, error);
    }
}

// ==========================================
// LẤY CHI TIẾT SỰ KIỆN QUẢN LÝ
// ==========================================

async function getEventById(req, res) {

    try {

        const event = await EventService.getEventById(
            req.params.id,
            req.user
        );

        return res.status(200).json({
            success: true,
            message: "Lấy thông tin sự kiện thành công.",
            data: event
        });

    } catch (error) {

        return handleError(res, error);
    }
}

// ==========================================
// LẤY CHI TIẾT SỰ KIỆN CÔNG KHAI
// ==========================================

async function getPublicEventById(req, res) {

    try {

        const event = await EventService.getPublicEventById(
            req.params.id
        );

        return res.status(200).json({
            success: true,
            message: "Lấy thông tin sự kiện thành công.",
            data: event
        });

    } catch (error) {

        return handleError(res, error);
    }
}

// ==========================================
// TẠO SỰ KIỆN
// ==========================================

async function createEvent(req, res) {

    try {

        const event = await EventService.createEvent(
            req.body,
            req.user
        );

        return res.status(201).json({
            success: true,
            message: "Tạo sự kiện thành công.",
            data: event
        });

    } catch (error) {

        return handleError(res, error);
    }
}

// ==========================================
// CẬP NHẬT SỰ KIỆN
// ==========================================

async function updateEvent(req, res) {

    try {

        const event = await EventService.updateEvent(
            req.params.id,
            req.body,
            req.user
        );

        return res.status(200).json({
            success: true,
            message: "Cập nhật sự kiện thành công.",
            data: event
        });

    } catch (error) {

        return handleError(res, error);
    }
}

// ==========================================
// THAY ĐỔI TRẠNG THÁI
// ==========================================

async function updateStatus(req, res) {

    try {

        const { status } = req.body || {};

        const event = await EventService.updateStatus(
            req.params.id,
            status,
            req.user
        );

        return res.status(200).json({
            success: true,
            message: "Cập nhật trạng thái sự kiện thành công.",
            data: event
        });

    } catch (error) {

        return handleError(res, error);
    }
}

// ==========================================
// XÓA SỰ KIỆN
// ==========================================

async function deleteEvent(req, res) {

    try {

        await EventService.deleteEvent(
            req.params.id,
            req.user
        );

        return res.status(200).json({
            success: true,
            message: "Xóa sự kiện thành công."
        });

    } catch (error) {

        return handleError(res, error);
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