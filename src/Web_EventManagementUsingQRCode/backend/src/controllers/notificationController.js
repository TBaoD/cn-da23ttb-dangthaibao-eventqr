const NotificationService = require(
    "../services/notificationService"
);

// ==========================================
// XỬ LÝ LỖI
// ==========================================

function handleError(res, error) {
    const statusCode = error.statusCode || 500;

    if (statusCode === 500) {
        console.error(
            "Notification error:",
            error
        );
    }

    return res.status(statusCode).json({
        success: false,
        message: statusCode === 500
            ? "Lỗi máy chủ."
            : error.message
    });
}

// ==========================================
// LẤY DANH SÁCH THÔNG BÁO
// ==========================================

async function getMyNotifications(req, res) {
    try {
        const result =
            await NotificationService.getMyNotifications(
                req.query,
                req.user
            );

        return res.status(200).json({
            success: true,
            message: "Lấy thông báo thành công.",
            ...result
        });

    } catch (error) {
        return handleError(res, error);
    }
}

// ==========================================
// ĐẾM THÔNG BÁO CHƯA ĐỌC
// ==========================================

async function getUnreadCount(req, res) {
    try {
        const data =
            await NotificationService.getUnreadCount(
                req.user
            );

        return res.status(200).json({
            success: true,
            data
        });

    } catch (error) {
        return handleError(res, error);
    }
}

// ==========================================
// XEM CHI TIẾT THÔNG BÁO
// ==========================================

async function getNotificationById(req, res) {
    try {
        const data =
            await NotificationService.getNotificationById(
                req.params.id,
                req.user
            );

        return res.status(200).json({
            success: true,
            data
        });

    } catch (error) {
        return handleError(res, error);
    }
}

// ==========================================
// ĐÁNH DẤU ĐÃ ĐỌC
// ==========================================

async function markAsRead(req, res) {
    try {
        const data =
            await NotificationService.markAsRead(
                req.params.id,
                req.user
            );

        return res.status(200).json({
            success: true,
            message: "Đã đọc thông báo.",
            data
        });

    } catch (error) {
        return handleError(res, error);
    }
}

// ==========================================
// ĐÁNH DẤU TẤT CẢ ĐÃ ĐỌC
// ==========================================

async function markAllAsRead(req, res) {
    try {
        const data =
            await NotificationService.markAllAsRead(
                req.user
            );

        return res.status(200).json({
            success: true,
            message: "Đã đọc tất cả thông báo.",
            data
        });

    } catch (error) {
        return handleError(res, error);
    }
}

// ==========================================
// XÓA THÔNG BÁO
// ==========================================

async function deleteNotification(req, res) {
    try {
        const data =
            await NotificationService.deleteNotification(
                req.params.id,
                req.user
            );

        return res.status(200).json({
            success: true,
            message: "Xóa thông báo thành công.",
            data
        });

    } catch (error) {
        return handleError(res, error);
    }
}

// ==========================================
// XÓA THÔNG BÁO ĐÃ ĐỌC
// ==========================================

async function deleteReadNotifications(req, res) {
    try {
        const data =
            await NotificationService
                .deleteReadNotifications(req.user);

        return res.status(200).json({
            success: true,
            message: "Đã xóa các thông báo đã đọc.",
            data
        });

    } catch (error) {
        return handleError(res, error);
    }
}

// ==========================================
// EXPORT
// ==========================================

module.exports = {
    getMyNotifications,
    getUnreadCount,
    getNotificationById,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    deleteReadNotifications
};