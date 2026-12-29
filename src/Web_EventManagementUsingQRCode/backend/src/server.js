const express = require("express");
const cors = require("cors");

// ==========================================
// KẾT NỐI MYSQL
// ==========================================

const {
    pool,
    testConnection
} = require("./config/db");

// ==========================================
// IMPORT ROUTES
// ==========================================

const roleRoutes = require("./routes/roleRoutes");
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const eventRoutes = require("./routes/eventRoutes");
const registrationRoutes = require("./routes/registrationRoutes");
const checkinRoutes = require("./routes/checkinRoutes");
const statisticsRoutes = require("./routes/statisticsRoutes");
const notificationRoutes = require("./routes/notificationRoutes");

// ==========================================
// KHỞI TẠO EXPRESS
// ==========================================

const app = express();

const PORT = Number(process.env.PORT) || 5000;

// ==========================================
// MIDDLEWARE
// ==========================================

app.use(cors());

app.use(express.json({
    limit: "100kb"
}));

app.use(express.urlencoded({
    extended: true
}));

// ==========================================
// API KIỂM TRA SERVER
// ==========================================

app.get("/", (req, res) => {

    res.status(200).json({
        success: true,
        message: "EventQR Backend đang hoạt động!"
    });

});

// ==========================================
// API KIỂM TRA MYSQL
// ==========================================

app.get("/api/health", async (req, res) => {

    try {

        await pool.query("SELECT 1");

        res.status(200).json({
            success: true,
            message: "Kết nối MySQL thành công!"
        });

    } catch (error) {

        console.error(error.message);

        res.status(500).json({
            success: false,
            message: "Lỗi kết nối cơ sở dữ liệu"
        });

    }

});

// ==========================================
// ROUTES
// ==========================================

// Quản lý vai trò
app.use("/api/roles", roleRoutes);

// Đăng nhập, đăng ký và xác thực
app.use("/api/auth", authRoutes);

// Quản lý người dùng
app.use("/api/users", userRoutes);

// Quản lý sự kiện
app.use("/api/events", eventRoutes);

// Đăng ký và hủy đăng ký sự kiện
app.use("/api/registrations", registrationRoutes);

// Điểm danh QR Code và thủ công
app.use("/api/checkins", checkinRoutes);

// Dashboard và thống kê
app.use("/api/statistics", statisticsRoutes);

// Quản lý thông báo
app.use("/api/notifications", notificationRoutes);

// ==========================================
// API KHÔNG TỒN TẠI
// ==========================================

app.use((req, res) => {

    res.status(404).json({
        success: false,
        message: "API không tồn tại"
    });

});

// ==========================================
// XỬ LÝ LỖI
// ==========================================

app.use((error, req, res, next) => {

    console.error(error.message);

    if (res.headersSent) {
        return next(error);
    }

    const status =
        error.statusCode ||
        error.status ||
        500;

    res.status(status).json({
        success: false,
        message: status === 400
            ? "Dữ liệu gửi lên không hợp lệ"
            : "Lỗi hệ thống"
    });

});

// ==========================================
// KHỞI ĐỘNG SERVER
// ==========================================

async function startServer() {

    if (
        !process.env.JWT_SECRET ||
        process.env.JWT_SECRET.length < 32
    ) {

        console.error(
            "JWT_SECRET chua duoc cau hinh an toan!"
        );

        process.exit(1);

    }

    await testConnection();

    app.listen(PORT, "0.0.0.0", () => {

        console.log("==============================");
        console.log("       EVENTQR BACKEND");
        console.log("==============================");
        console.log("Server dang hoat dong!");
        console.log(`URL: http://localhost:${PORT}`);
        console.log("==============================");

    });

}

startServer().catch(error => {

    console.error(
        "Khong the khoi dong Backend:",
        error.message
    );

    process.exit(1);

});