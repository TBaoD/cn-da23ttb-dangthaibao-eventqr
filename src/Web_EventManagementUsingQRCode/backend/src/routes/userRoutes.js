const express = require("express");

const UserController = require("../controllers/userController");

const { authenticate } = require("../middlewares/authMiddleware");

const { authorize } = require("../middlewares/roleMiddleware");

const router = express.Router();

// ==========================================
// XÁC THỰC VÀ PHÂN QUYỀN ADMIN
// ==========================================

router.use(authenticate);

router.use(authorize("admin"));

// ==========================================
// LẤY DANH SÁCH NGƯỜI DÙNG
// ==========================================

router.get("/", UserController.getAllUsers);

// ==========================================
// LẤY CHI TIẾT NGƯỜI DÙNG
// ==========================================

router.get("/:id", UserController.getUserById);

// ==========================================
// THÊM NGƯỜI DÙNG
// ==========================================

router.post("/", UserController.createUser);

// ==========================================
// CẬP NHẬT NGƯỜI DÙNG
// ==========================================

router.put("/:id", UserController.updateUser);

// ==========================================
// KHÓA VÀ MỞ KHÓA TÀI KHOẢN
// ==========================================

router.patch("/:id/status", UserController.updateStatus);

// ==========================================
// THAY ĐỔI VAI TRÒ
// ==========================================

router.patch("/:id/role", UserController.updateRole);

// ==========================================
// ĐẶT LẠI MẬT KHẨU
// ==========================================

router.patch("/:id/password", UserController.resetPassword);

// ==========================================
// XÓA NGƯỜI DÙNG
// ==========================================

router.delete("/:id", UserController.deleteUser);

module.exports = router;