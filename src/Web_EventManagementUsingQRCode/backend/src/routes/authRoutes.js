const express = require("express");

const AuthController = require(
    "../controllers/authController"
);

const { authenticate } = require(
    "../middlewares/authMiddleware"
);

const router = express.Router();

// Đăng nhập
router.post(
    "/login",
    AuthController.login
);

// Đăng ký
router.post(
    "/register",
    AuthController.register
);

// Đăng ký Organizer (Website)
router.post(
    "/register-organizer",
    AuthController.registerOrganizer
);

// Xem thông tin cá nhân
router.get(
    "/me",
    authenticate,
    AuthController.getMe
);

// Cập nhật hồ sơ cá nhân của chính tài khoản đang đăng nhập
router.put(
    "/profile",
    authenticate,
    AuthController.updateProfile
);

// Đổi mật khẩu
router.put(
    "/change-password",
    authenticate,
    AuthController.changePassword
);

module.exports = router;