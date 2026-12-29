const bcrypt = require("bcryptjs");
const UserModel = require("../models/userModel");

// ==========================================
// HÀM HỖ TRỢ XỬ LÝ LỖI
// ==========================================

function createError(message, statusCode) {

    const error = new Error(message);

    error.statusCode = statusCode;

    return error;
}

// ==========================================
// KIỂM TRA ID
// ==========================================

function validateId(value) {

    const id = Number(value);

    if (!Number.isSafeInteger(id) || id <= 0) {
        throw createError("ID không hợp lệ.", 400);
    }

    return id;
}

// ==========================================
// KIỂM TRA EMAIL
// ==========================================

function isValidEmail(email) {

    return typeof email === "string" &&
        email.length <= 150 &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// ==========================================
// KIỂM TRA MẬT KHẨU
// ==========================================

function isValidPassword(password) {

    return typeof password === "string" &&
        password.length >= 8 &&
        Buffer.byteLength(password, "utf8") <= 72;
}

// ==========================================
// KIỂM TRA SỐ ĐIỆN THOẠI
// ==========================================

function isValidPhone(phone) {

    if (phone === null || phone === undefined || phone === "") {
        return true;
    }

    return typeof phone === "string" &&
        /^[0-9+\s-]{9,20}$/.test(phone);
}

// ==========================================
// KIỂM TRA TRẠNG THÁI
// ==========================================

function validateStatus(status) {

    if (![0, 1, "0", "1"].includes(status)) {
        throw createError("Trạng thái không hợp lệ.", 400);
    }

    return Number(status);
}

// ==========================================
// KIỂM TRA THÔNG TIN NGƯỜI DÙNG
// ==========================================

function validateUserInfo(data) {

    const full_name = typeof data.full_name === "string"
        ? data.full_name.trim()
        : "";

    const email = typeof data.email === "string"
        ? data.email.trim().toLowerCase()
        : "";

    const phone = typeof data.phone === "string"
        ? data.phone.trim()
        : data.phone ?? null;

    if (!full_name || full_name.length > 100) {
        throw createError("Họ tên không hợp lệ.", 400);
    }

    if (!isValidEmail(email)) {
        throw createError("Email không hợp lệ.", 400);
    }

    if (!isValidPhone(phone)) {
        throw createError("Số điện thoại không hợp lệ.", 400);
    }

    return {
        full_name,
        email,
        phone: phone || null
    };
}

// ==========================================
// LẤY DANH SÁCH NGƯỜI DÙNG
// ==========================================

async function getAllUsers(filters = {}) {

    const search = typeof filters.search === "string"
        ? filters.search.trim()
        : "";

    const role = filters.role || "";

    let status = "";

    if (
        filters.status !== undefined &&
        filters.status !== ""
    ) {
        status = validateStatus(filters.status);
    }

    if (
        role !== "" &&
        !["admin", "organizer", "user"].includes(role)
    ) {
        throw createError("Vai trò không hợp lệ.", 400);
    }

    return await UserModel.getAllUsers({
        search,
        role,
        status
    });
}

// ==========================================
// LẤY CHI TIẾT NGƯỜI DÙNG
// ==========================================

async function getUserById(userId) {

    userId = validateId(userId);

    const user = await UserModel.findById(userId);

    if (!user) {
        throw createError("Không tìm thấy người dùng.", 404);
    }

    return user;
}

// ==========================================
// THÊM NGƯỜI DÙNG
// ==========================================

async function createUser(data) {

    const {
        full_name,
        email,
        phone
    } = validateUserInfo(data);

    const password = data.password;

    const roleId = validateId(data.role_id);

    const status = validateStatus(
        data.status === undefined ? 1 : data.status
    );

    if (!isValidPassword(password)) {

        throw createError(
            "Mật khẩu phải có ít nhất 8 ký tự và không quá 72 byte.",
            400
        );
    }

    // Kiểm tra email đã tồn tại
    const existingUser = await UserModel.findByEmail(email);

    if (existingUser) {
        throw createError("Email đã được sử dụng.", 409);
    }

    // Kiểm tra vai trò
    const role = await UserModel.findRoleById(roleId);

    if (!role) {
        throw createError("Vai trò không tồn tại.", 404);
    }

    // Mã hóa mật khẩu
    const passwordHash = await bcrypt.hash(password, 12);

    // Thêm vào MySQL
    const userId = await UserModel.createUserByAdmin({
        full_name,
        email,
        phone,
        password_hash: passwordHash,
        role_id: roleId,
        status
    });

    return await UserModel.findById(userId);
}

// ==========================================
// CẬP NHẬT THÔNG TIN NGƯỜI DÙNG
// ==========================================

async function updateUser(userId, data) {

    userId = validateId(userId);

    await getUserById(userId);

    const {
        full_name,
        email,
        phone
    } = validateUserInfo(data);

    // Kiểm tra email trùng
    const existingUser = await UserModel.findByEmail(email);

    if (
        existingUser &&
        Number(existingUser.user_id) !== userId
    ) {
        throw createError("Email đã được sử dụng.", 409);
    }

    await UserModel.updateUser(userId, {
        full_name,
        email,
        phone
    });

    return await getUserById(userId);
}

// ==========================================
// KHÓA VÀ MỞ KHÓA TÀI KHOẢN
// ==========================================

async function updateStatus(userId, status, adminId) {

    userId = validateId(userId);

    status = validateStatus(status);

    await getUserById(userId);

    // Không cho Admin tự khóa tài khoản
    if (userId === Number(adminId) && status === 0) {

        throw createError(
            "Bạn không thể tự khóa tài khoản của mình.",
            400
        );
    }

    await UserModel.updateStatus(userId, status);

    return await getUserById(userId);
}

// ==========================================
// THAY ĐỔI VAI TRÒ
// ==========================================

async function updateRole(userId, roleId, adminId) {

    userId = validateId(userId);

    roleId = validateId(roleId);

    await getUserById(userId);

    const role = await UserModel.findRoleById(roleId);

    if (!role) {
        throw createError("Vai trò không tồn tại.", 404);
    }

    // Không cho Admin tự hạ quyền
    if (
        userId === Number(adminId) &&
        role.role_name !== "admin"
    ) {

        throw createError(
            "Bạn không thể tự thay đổi quyền Admin của mình.",
            400
        );
    }

    await UserModel.updateRole(userId, roleId);

    return await getUserById(userId);
}

// ==========================================
// ĐẶT LẠI MẬT KHẨU
// ==========================================

async function resetPassword(userId, password, adminId) {

    userId = validateId(userId);

    await getUserById(userId);

    if (userId === Number(adminId)) {

        throw createError(
            "Hãy sử dụng chức năng đổi mật khẩu cá nhân.",
            400
        );
    }

    if (!isValidPassword(password)) {

        throw createError(
            "Mật khẩu phải có ít nhất 8 ký tự và không quá 72 byte.",
            400
        );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const updated = await UserModel.resetPassword(
        userId,
        passwordHash
    );

    if (!updated) {
        throw createError("Không thể cập nhật mật khẩu.", 409);
    }
}

// ==========================================
// XÓA NGƯỜI DÙNG
// ==========================================

async function deleteUser(userId, adminId) {

    userId = validateId(userId);

    await getUserById(userId);

    // Không cho Admin tự xóa tài khoản
    if (userId === Number(adminId)) {

        throw createError(
            "Bạn không thể tự xóa tài khoản của mình.",
            400
        );
    }

    try {

        const deleted = await UserModel.deleteUser(userId);

        if (!deleted) {
            throw createError("Không tìm thấy người dùng.", 404);
        }

    } catch (error) {

        // Kiểm tra ràng buộc khóa ngoại
        if (error.code === "ER_ROW_IS_REFERENCED_2") {

            throw createError(
                "Tài khoản có dữ liệu liên quan. Hãy khóa tài khoản thay vì xóa.",
                409
            );
        }

        throw error;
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