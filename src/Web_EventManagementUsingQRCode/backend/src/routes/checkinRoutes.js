const express = require("express");

const CheckinController =
    require("../controllers/checkinController");

const {
    authenticate
} = require("../middlewares/authMiddleware");

const {
    authorize
} = require("../middlewares/roleMiddleware");

const router = express.Router();

// ==========================================
// YÊU CẦU ĐĂNG NHẬP
// ==========================================

router.use(authenticate);

// ==========================================
// WEB APP - ADMIN VÀ ORGANIZER
// ==========================================

// Mở điểm danh và tạo mã QR
router.post(
    "/events/:eventId/open",
    authorize("admin", "organizer"),
    CheckinController.openCheckin
);

// Làm mới mã QR
router.post(
    "/events/:eventId/refresh",
    authorize("admin", "organizer"),
    CheckinController.refreshQRCode
);

// Đóng điểm danh
router.patch(
    "/events/:eventId/close",
    authorize("admin", "organizer"),
    CheckinController.closeCheckin
);

// Xem trạng thái điểm danh
router.get(
    "/events/:eventId/status",
    authorize("admin", "organizer"),
    CheckinController.getCheckinStatus
);

// Danh sách người tham gia
router.get(
    "/events/:eventId/participants",
    authorize("admin", "organizer"),
    CheckinController.getEventParticipants
);

// Điểm danh thủ công
router.post(
    "/manual",
    authorize("admin", "organizer"),
    CheckinController.manualCheckin
);

// ==========================================
// ANDROID APP - SINH VIÊN
// ==========================================

// Quét mã QR để tự điểm danh
router.post(
    "/scan",
    authorize("user"),
    CheckinController.scanQRCode
);

// Xem lịch sử điểm danh cá nhân
router.get(
    "/me",
    authorize("user"),
    CheckinController.getMyCheckins
);

module.exports = router;