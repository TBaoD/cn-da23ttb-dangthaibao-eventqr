const express = require("express");

const router = express.Router();

const NotificationController = require(
    "../controllers/notificationController"
);

const { authenticate } = require(
    "../middlewares/authMiddleware"
);

// ==========================================
// XÁC THỰC JWT
// ==========================================

router.use(authenticate);

// ==========================================
// LẤY DANH SÁCH THÔNG BÁO
// ==========================================

router.get(
    "/",
    NotificationController.getMyNotifications
);

// ==========================================
// SỐ THÔNG BÁO CHƯA ĐỌC
// ==========================================

router.get(
    "/unread-count",
    NotificationController.getUnreadCount
);

// ==========================================
// ĐÁNH DẤU TẤT CẢ ĐÃ ĐỌC
// ==========================================

router.patch(
    "/read-all",
    NotificationController.markAllAsRead
);

// ==========================================
// XÓA CÁC THÔNG BÁO ĐÃ ĐỌC
// ==========================================

router.delete(
    "/read",
    NotificationController.deleteReadNotifications
);

// ==========================================
// XEM CHI TIẾT THÔNG BÁO
// ==========================================

router.get(
    "/:id",
    NotificationController.getNotificationById
);

// ==========================================
// ĐÁNH DẤU MỘT THÔNG BÁO ĐÃ ĐỌC
// ==========================================

router.patch(
    "/:id/read",
    NotificationController.markAsRead
);

// ==========================================
// XÓA MỘT THÔNG BÁO
// ==========================================

router.delete(
    "/:id",
    NotificationController.deleteNotification
);

// ==========================================
// EXPORT
// ==========================================

module.exports = router;