const mysql = require("mysql2/promise");
const path = require("path");

// Đọc cấu hình từ file .env
require("dotenv").config({
    path: path.resolve(__dirname, "../../.env")
});

// Khởi tạo nhóm kết nối MySQL
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,

    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: "utf8mb4"
});

// Kiểm tra kết nối cơ sở dữ liệu
async function testConnection() {
    try {
        await pool.query("SELECT 1");

        console.log("Ket noi MySQL thanh cong!");
        console.log("Database:", process.env.DB_NAME);
        console.log("MySQL Port:", process.env.DB_PORT);

    } catch (error) {
        console.error("Loi ket noi MySQL:", error.message);
        process.exit(1);
    }
}

// Xuất kết nối để sử dụng ở các file khác
module.exports = {
    pool,
    testConnection
};