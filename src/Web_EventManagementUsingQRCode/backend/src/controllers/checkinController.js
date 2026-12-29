const CheckinService = require("../services/checkinService");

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
// MỞ ĐIỂM DANH VÀ TẠO QR
// ==========================================

async function openCheckin(req, res) {
    try {
        const result = await CheckinService.openCheckin(
            req.params.eventId,
            req.user
        );

        return res.status(200).json({
            success: true,
            message: "Mở điểm danh thành công.",
            data: result
        });

    } catch (error) {
        return handleError(res, error);
    }
}

// ==========================================
// LÀM MỚI MÃ QR
// ==========================================

async function refreshQRCode(req, res) {
    try {
        const result = await CheckinService.refreshQRCode(
            req.params.eventId,
            req.user
        );

        return res.status(200).json({
            success: true,
            message: "Làm mới mã QR thành công.",
            data: result
        });

    } catch (error) {
        return handleError(res, error);
    }
}

// ==========================================
// ĐÓNG ĐIỂM DANH
// ==========================================

async function closeCheckin(req, res) {
    try {
        const result = await CheckinService.closeCheckin(
            req.params.eventId,
            req.user
        );

        return res.status(200).json({
            success: true,
            message: "Đóng điểm danh thành công.",
            data: result
        });

    } catch (error) {
        return handleError(res, error);
    }
}

// ==========================================
// XEM TRẠNG THÁI ĐIỂM DANH
// ==========================================

async function getCheckinStatus(req, res) {
    try {
        const result = await CheckinService.getCheckinStatus(
            req.params.eventId,
            req.user
        );

        return res.status(200).json({
            success: true,
            message: "Lấy trạng thái điểm danh thành công.",
            data: result
        });

    } catch (error) {
        return handleError(res, error);
    }
}

// ==========================================
// QUÉT QR ĐIỂM DANH - ANDROID
// ==========================================

async function scanQRCode(req, res) {
    try {
        const { payload } = req.body || {};

        const result = await CheckinService.scanQRCode(
            payload,
            req.user
        );

        return res.status(201).json({
            success: true,
            message: "Điểm danh bằng QR thành công.",
            data: result
        });

    } catch (error) {
        return handleError(res, error);
    }
}

// ==========================================
// ĐIỂM DANH THỦ CÔNG - WEB
// ==========================================

async function manualCheckin(req, res) {
    try {
        const result = await CheckinService.manualCheckin(
            req.body,
            req.user
        );

        return res.status(201).json({
            success: true,
            message: "Điểm danh thủ công thành công.",
            data: result
        });

    } catch (error) {
        return handleError(res, error);
    }
}

// ==========================================
// DANH SÁCH NGƯỜI THAM GIA
// ==========================================

async function getEventParticipants(req, res) {
    try {
        const participants =
            await CheckinService.getEventParticipants(
                req.params.eventId,
                req.query,
                req.user
            );

        return res.status(200).json({
            success: true,
            message: "Lấy danh sách người tham gia thành công.",
            total: participants.length,
            data: participants
        });

    } catch (error) {
        return handleError(res, error);
    }
}

// ==========================================
// LỊCH SỬ ĐIỂM DANH - ANDROID
// ==========================================

async function getMyCheckins(req, res) {
    try {
        const checkins = await CheckinService.getMyCheckins(
            req.user
        );

        return res.status(200).json({
            success: true,
            message: "Lấy lịch sử điểm danh thành công.",
            total: checkins.length,
            data: checkins
        });

    } catch (error) {
        return handleError(res, error);
    }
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