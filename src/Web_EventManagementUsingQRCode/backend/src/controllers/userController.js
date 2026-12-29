const UserService = require("../services/userService");

// ==========================================
// XỬ LÝ LỖI
// ==========================================

function handleError(res, error) {

    if (error.code === "ER_DUP_ENTRY") {
        return res.status(409).json({
            success: false,
            message: "Email đã được sử dụng."
        });
    }

    const statusCode = error.statusCode || 500;

    if (statusCode === 500) {
        console.error(error);
    }

    return res.status(statusCode).json({
        success: false,
        message: statusCode === 500
            ? "Lỗi hệ thống."
            : error.message
    });
}

// ==========================================
// LẤY DANH SÁCH NGƯỜI DÙNG
// ==========================================

async function getAllUsers(req, res) {

    try {

        const users = await UserService.getAllUsers(
            req.query
        );

        return res.status(200).json({
            success: true,
            message: "Lấy danh sách người dùng thành công.",
            total: users.length,
            data: users
        });

    } catch (error) {
        return handleError(res, error);
    }
}

// ==========================================
// LẤY CHI TIẾT NGƯỜI DÙNG
// ==========================================

async function getUserById(req, res) {

    try {

        const user = await UserService.getUserById(
            req.params.id
        );

        return res.status(200).json({
            success: true,
            data: user
        });

    } catch (error) {
        return handleError(res, error);
    }
}

// ==========================================
// THÊM NGƯỜI DÙNG
// ==========================================

async function createUser(req, res) {

    try {

        const user = await UserService.createUser(
            req.body || {}
        );

        return res.status(201).json({
            success: true,
            message: "Thêm người dùng thành công.",
            data: user
        });

    } catch (error) {
        return handleError(res, error);
    }
}

// ==========================================
// CẬP NHẬT NGƯỜI DÙNG
// ==========================================

async function updateUser(req, res) {

    try {

        const user = await UserService.updateUser(
            req.params.id,
            req.body || {}
        );

        return res.status(200).json({
            success: true,
            message: "Cập nhật người dùng thành công.",
            data: user
        });

    } catch (error) {
        return handleError(res, error);
    }
}

// ==========================================
// KHÓA VÀ MỞ KHÓA TÀI KHOẢN
// ==========================================

async function updateStatus(req, res) {

    try {

        const user = await UserService.updateStatus(
            req.params.id,
            req.body?.status,
            req.user.user_id
        );

        return res.status(200).json({
            success: true,
            message: "Cập nhật trạng thái thành công.",
            data: user
        });

    } catch (error) {
        return handleError(res, error);
    }
}

// ==========================================
// THAY ĐỔI VAI TRÒ
// ==========================================

async function updateRole(req, res) {

    try {

        const user = await UserService.updateRole(
            req.params.id,
            req.body?.role_id,
            req.user.user_id
        );

        return res.status(200).json({
            success: true,
            message: "Cập nhật vai trò thành công.",
            data: user
        });

    } catch (error) {
        return handleError(res, error);
    }
}

// ==========================================
// ĐẶT LẠI MẬT KHẨU
// ==========================================

async function resetPassword(req, res) {

    try {

        await UserService.resetPassword(
            req.params.id,
            req.body?.password,
            req.user.user_id
        );

        return res.status(200).json({
            success: true,
            message: "Đặt lại mật khẩu thành công."
        });

    } catch (error) {
        return handleError(res, error);
    }
}

// ==========================================
// XÓA NGƯỜI DÙNG
// ==========================================

async function deleteUser(req, res) {

    try {

        await UserService.deleteUser(
            req.params.id,
            req.user.user_id
        );

        return res.status(200).json({
            success: true,
            message: "Xóa người dùng thành công."
        });

    } catch (error) {
        return handleError(res, error);
    }
}

// ==========================================
// EXPORT
// ==========================================

module.exports = {
    getAllUsers,
    getUserById,
    createUser,
    updateUser,
    updateStatus,
    updateRole,
    resetPassword,
    deleteUser
};