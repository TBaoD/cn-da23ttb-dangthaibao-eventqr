const express = require("express");

const StatisticsController =
    require("../controllers/statisticsController");

const {
    authenticate
} = require("../middlewares/authMiddleware");

const {
    authorize
} = require("../middlewares/roleMiddleware");

const router = express.Router();

// ==========================================
// XÁC THỰC VÀ PHÂN QUYỀN
// ==========================================

router.use(authenticate);

router.use(
    authorize("admin", "organizer")
);

// ==========================================
// DASHBOARD
// ==========================================

router.get(
    "/dashboard",
    StatisticsController.getDashboard
);

// ==========================================
// THỐNG KÊ TỔNG QUAN
// ==========================================

router.get(
    "/overview",
    StatisticsController.getOverview
);

// ==========================================
// THỐNG KÊ THEO THÁNG
// ==========================================

router.get(
    "/monthly",
    StatisticsController.getMonthlyStatistics
);

// ==========================================
// DANH SÁCH THỐNG KÊ SỰ KIỆN
// ==========================================

router.get(
    "/events",
    StatisticsController.getEventStatistics
);

// ==========================================
// THỐNG KÊ CHI TIẾT SỰ KIỆN
// ==========================================

router.get(
    "/events/:eventId",
    StatisticsController.getEventStatisticsById
);

module.exports = router;