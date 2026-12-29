const express = require("express");

const EventController = require("../controllers/eventController");

const {
    authenticate
} = require("../middlewares/authMiddleware");

const {
    authorize
} = require("../middlewares/roleMiddleware");

const router = express.Router();

// ==========================================
// API CÔNG KHAI
// ==========================================

// Lấy danh sách sự kiện đã công bố
router.get(
    "/public",
    EventController.getPublicEvents
);

// Lấy chi tiết sự kiện đã công bố
router.get(
    "/public/:id",
    EventController.getPublicEventById
);

// ==========================================
// XÁC THỰC VÀ PHÂN QUYỀN
// ==========================================

router.use(authenticate);

router.use(
    authorize("admin", "organizer")
);

// ==========================================
// API QUẢN LÝ SỰ KIỆN
// ==========================================

// Lấy danh sách sự kiện
router.get(
    "/",
    EventController.getAllEvents
);

// Lấy chi tiết sự kiện
router.get(
    "/:id",
    EventController.getEventById
);

// Tạo sự kiện
router.post(
    "/",
    EventController.createEvent
);

// Cập nhật sự kiện
router.put(
    "/:id",
    EventController.updateEvent
);

// Thay đổi trạng thái sự kiện
router.patch(
    "/:id/status",
    EventController.updateStatus
);

// Xóa sự kiện
router.delete(
    "/:id",
    EventController.deleteEvent
);

module.exports = router;