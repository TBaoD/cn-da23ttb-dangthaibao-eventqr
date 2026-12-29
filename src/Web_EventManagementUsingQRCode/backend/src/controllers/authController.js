const AuthService = require("../services/authService");

// Xử lý lỗi
function handleError(res, error) {

    const status = error.statusCode || 500;

    if (status >= 500) {
        console.error(error.message);
    }

    return res.status(status).json({
        success: false,
        message: status >= 500
            ? "Lỗi hệ thống"
            : error.message
    });
}

// ==========================================
// ĐĂNG NHẬP
// ==========================================

async function login(req, res) {

    try {

        const { email, password } = req.body || {};

        const result = await AuthService.login(
            email,
            password
        );

        return res.status(200).json({
            success: true,
            message: "Đăng nhập thành công",
            token: result.token,
            user: result.user
        });

    } catch (error) {

        return handleError(res, error);
    }
}

// ==========================================
// ĐĂNG KÝ
// ==========================================

// ==========================================
// ĐĂNG KÝ USER (ANDROID)
// ==========================================

async function register(req, res) {
    try {
        const user = await AuthService.register(
            req.body || {},
            "user"
        );

        return res.status(201).json({
            success: true,
            message: "Đăng ký tài khoản thành công",
            data: user
        });

    } catch (error) {
        return handleError(res, error);
    }
}

// ==========================================
// ĐĂNG KÝ ORGANIZER (WEBSITE)
// ==========================================

async function registerOrganizer(req, res) {
    try {
        const user = await AuthService.register(
            req.body || {},
            "organizer"
        );

        return res.status(201).json({
            success: true,
            message: "Đăng ký tài khoản Organizer thành công",
            data: user
        });

    } catch (error) {
        return handleError(res, error);
    }
}


// ==========================================
// THÔNG TIN CÁ NHÂN
// ==========================================

async function getMe(req, res) {

    return res.status(200).json({
        success: true,
        data: req.user
    });
}

// ==========================================
// CẬP NHẬT HỒ SƠ CÁ NHÂN
// ==========================================

async function updateProfile(req, res) {

    try {
        const user = await AuthService.updateProfile(
            req.user.user_id,
            req.body || {}
        );

        return res.status(200).json({
            success: true,
            message: "Cập nhật hồ sơ thành công",
            data: user
        });

    } catch (error) {
        return handleError(res, error);
    }
}

// ==========================================
// ĐỔI MẬT KHẨU
// ==========================================

async function changePassword(req, res) {

    try {

        const {
            old_password,
            new_password
        } = req.body || {};

        await AuthService.changePassword(
            req.user.user_id,
            old_password,
            new_password
        );

        return res.status(200).json({
            success: true,
            message: "Đổi mật khẩu thành công"
        });

    } catch (error) {

        return handleError(res, error);
    }
}

module.exports = {
    login,
    register,
    registerOrganizer,
    getMe,
    updateProfile,
    changePassword
};