const StatisticsService =
    require("../services/statisticsService");

// ==========================================
// XỬ LÝ LỖI
// ==========================================

function handleError(res, error) {
    const statusCode =
        error.statusCode || 500;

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
// THỐNG KÊ TỔNG QUAN
// ==========================================

async function getOverview(req, res) {
    try {
        const result =
            await StatisticsService.getOverview(
                req.user
            );

        return res.status(200).json({
            success: true,

            message:
                "Lấy thống kê tổng quan thành công.",

            data: result
        });

    } catch (error) {
        return handleError(res, error);
    }
}

// ==========================================
// DANH SÁCH THỐNG KÊ SỰ KIỆN
// ==========================================

async function getEventStatistics(req, res) {
    try {
        const result =
            await StatisticsService.getEventStatistics(
                req.query,
                req.user
            );

        return res.status(200).json({
            success: true,

            message:
                "Lấy thống kê sự kiện thành công.",

            total: result.length,

            data: result
        });

    } catch (error) {
        return handleError(res, error);
    }
}

// ==========================================
// THỐNG KÊ CHI TIẾT SỰ KIỆN
// ==========================================

async function getEventStatisticsById(
    req,
    res
) {
    try {
        const result =
            await StatisticsService.getEventStatisticsById(
                req.params.eventId,
                req.user
            );

        return res.status(200).json({
            success: true,

            message:
                "Lấy thống kê chi tiết thành công.",

            data: result
        });

    } catch (error) {
        return handleError(res, error);
    }
}

// ==========================================
// THỐNG KÊ THEO THÁNG
// ==========================================

async function getMonthlyStatistics(
    req,
    res
) {
    try {
        const result =
            await StatisticsService.getMonthlyStatistics(
                req.query.year,
                req.user
            );

        return res.status(200).json({
            success: true,

            message:
                "Lấy thống kê theo tháng thành công.",

            data: result
        });

    } catch (error) {
        return handleError(res, error);
    }
}

// ==========================================
// DỮ LIỆU DASHBOARD
// ==========================================

async function getDashboard(req, res) {
    try {
        const result =
            await StatisticsService.getDashboard(
                req.user
            );

        return res.status(200).json({
            success: true,

            message:
                "Lấy dữ liệu Dashboard thành công.",

            data: result
        });

    } catch (error) {
        return handleError(res, error);
    }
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