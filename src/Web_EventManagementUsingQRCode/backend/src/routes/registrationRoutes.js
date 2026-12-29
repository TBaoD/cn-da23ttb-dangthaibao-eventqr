const express = require("express");

const RegistrationController =
    require("../controllers/registrationController");

const {
    authenticate
} = require("../middlewares/authMiddleware");

const {
    authorize
} = require("../middlewares/roleMiddleware");

const router = express.Router();

// ==========================================
// TẤT CẢ API ĐỀU YÊU CẦU ĐĂNG NHẬP
// ==========================================

router.use(authenticate);

// ==========================================
// API DÀNH CHO ANDROID APP
// ROLE: USER
// ==========================================

// Đăng ký tham gia sự kiện
router.post(
    "/",
    authorize("user"),
    RegistrationController.registerEvent
);

// Danh sách sự kiện đã đăng ký
router.get(
    "/me",
    authorize("user"),
    RegistrationController.getMyRegistrations
);

// Danh sách sự kiện đã tham gia
router.get(
    "/me/attended",
    authorize("user"),
    RegistrationController.getMyAttendedEvents
);

// Kiểm tra trạng thái đăng ký
router.get(
    "/me/:eventId",
    authorize("user"),
    RegistrationController.getMyRegistrationStatus
);

// Hủy đăng ký sự kiện
router.patch(
    "/:id/cancel",
    authorize("user"),
    RegistrationController.cancelRegistration
);

// ==========================================
// API DÀNH CHO WEB APP
// ROLE: ADMIN / ORGANIZER
// ==========================================

// Xem danh sách người đăng ký theo sự kiện
router.get(
    "/event/:eventId",
    authorize("admin", "organizer"),
    RegistrationController.getEventRegistrations
);

// ==========================================
// EXPORT
// ==========================================

module.exports = router;