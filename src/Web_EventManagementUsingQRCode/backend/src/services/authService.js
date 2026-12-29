const bcrypt = require("bcryptjs");
const UserModel = require("../models/userModel");
const { generateToken } = require("../utils/jwt");

// Tạo lỗi nghiệp vụ
function createError(message, statusCode) {

    const error = new Error(message);
    error.statusCode = statusCode;

    return error;
}

// Kiểm tra định dạng email
function isValidEmail(email) {

    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Kiểm tra mật khẩu mới
function isValidPassword(password) {

    return typeof password === "string"
        && password.length >= 8
        && Buffer.byteLength(password, "utf8") <= 72;
}

// ==========================================
// ĐĂNG NHẬP
// ==========================================

async function login(email, password) {

    if (
        typeof email !== "string" ||
        typeof password !== "string" ||
        !email.trim() ||
        !password
    ) {
        throw createError(
            "Vui lòng nhập email và mật khẩu",
            400
        );
    }

    email = email.trim().toLowerCase();

    if (!isValidEmail(email)) {
        throw createError("Email không hợp lệ", 400);
    }

    if (Buffer.byteLength(password, "utf8") > 72) {
        throw createError("Mật khẩu không hợp lệ", 400);
    }

    // Tìm tài khoản trong MySQL
    const user = await UserModel.findByEmail(email);

    if (!user) {
        throw createError(
            "Email hoặc mật khẩu không chính xác",
            401
        );
    }

    // Kiểm tra mật khẩu
    const isMatch = await bcrypt.compare(
        password,
        user.password_hash
    );

    if (!isMatch) {
        throw createError(
            "Email hoặc mật khẩu không chính xác",
            401
        );
    }

    // Kiểm tra trạng thái tài khoản
    if (Number(user.status) !== 1) {
        throw createError(
            "Tài khoản đã bị khóa",
            403
        );
    }

    // Tạo JWT
    const token = generateToken(user);

    return {
        token,
        user: {
            user_id: user.user_id,
            full_name: user.full_name,
            email: user.email,
            phone: user.phone,
            avatar_url: user.avatar_url,
            role_id: user.role_id,
            role: user.role_name
        }
    };
}

// ==========================================
// ĐĂNG KÝ
// ==========================================

async function register(data, roleName = "user") {

    const {
        full_name,
        email,
        password,
        phone
    } = data;

    if (
        typeof full_name !== "string" ||
        typeof email !== "string" ||
        typeof password !== "string" ||
        !full_name.trim() ||
        !email.trim()
    ) {
        throw createError(
            "Vui lòng nhập đầy đủ thông tin",
            400
        );
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (
        !isValidEmail(normalizedEmail) ||
        normalizedEmail.length > 150
    ) {
        throw createError("Email không hợp lệ", 400);
    }

    if (full_name.trim().length > 100) {
        throw createError("Họ tên quá dài", 400);
    }

    if (!isValidPassword(password)) {
        throw createError(
            "Mật khẩu phải có ít nhất 8 ký tự và không quá 72 byte",
            400
        );
    }

    if (
        phone != null &&
        phone !== "" &&
        (
            typeof phone !== "string" ||
            !/^[0-9+\s-]{9,20}$/.test(phone)
        )
    ) {
        throw createError(
            "Số điện thoại không hợp lệ",
            400
        );
    }

    // Kiểm tra email đã tồn tại
    const existingUser =
        await UserModel.findByEmail(normalizedEmail);

    if (existingUser) {
        throw createError(
            "Email đã được sử dụng",
            409
        );
    }

    // Lấy vai trò do Backend chỉ định
    if (!["user", "organizer"].includes(roleName)) {
        throw createError(
            "Vai trò đăng ký không hợp lệ",
            400
        );
    }

    const role = await UserModel.findRoleByName(roleName);

    if (!role) {
        throw createError(
            `Chưa cấu hình vai trò ${roleName} trong hệ thống`,
            500
        );
    }
    
    // Băm mật khẩu
    const passwordHash = await bcrypt.hash(password, 12);

    // Lưu tài khoản vào MySQL
    let userId;

    try {

        userId = await UserModel.createUser({
            role_id: role.role_id,
            full_name: full_name.trim(),
            email: normalizedEmail,
            password_hash: passwordHash,
            phone: phone || null
        });

    } catch (error) {

        if (error.code === "ER_DUP_ENTRY") {
            throw createError(
                "Email đã được sử dụng",
                409
            );
        }

        throw error;
    }

    const user = await UserModel.findById(userId);

    return user;
}

// ==========================================
// CẬP NHẬT HỒ SƠ CÁ NHÂN
// ==========================================

async function updateProfile(userId, data = {}) {

    const fullName = typeof data.full_name === "string"
        ? data.full_name.trim()
        : "";

    const phone = data.phone == null
        ? null
        : (typeof data.phone === "string" ? data.phone.trim() : "INVALID");

    if (!fullName || fullName.length > 100) {
        throw createError("Họ tên phải có từ 1 đến 100 ký tự", 400);
    }

    if (phone === "INVALID" || (phone && !/^[0-9+\s-]{9,20}$/.test(phone))) {
        throw createError("Số điện thoại không hợp lệ", 400);
    }

    const currentUser = await UserModel.findById(userId);

    if (!currentUser || Number(currentUser.status) !== 1) {
        throw createError("Tài khoản không khả dụng", 403);
    }

    await UserModel.updateOwnProfile(userId, {
        full_name: fullName,
        phone: phone || null
    });

    return await UserModel.findById(userId);
}

// ==========================================
// ĐỔI MẬT KHẨU
// ==========================================

async function changePassword(
    userId,
    oldPassword,
    newPassword
) {

    if (
        typeof oldPassword !== "string" ||
        !oldPassword ||
        !isValidPassword(newPassword)
    ) {
        throw createError(
            "Thông tin mật khẩu không hợp lệ",
            400
        );
    }

    const profile = await UserModel.findById(userId);

    if (!profile || Number(profile.status) !== 1) {
        throw createError(
            "Tài khoản không khả dụng",
            403
        );
    }

    const user = await UserModel.findByEmail(profile.email);

    if (!user || user.user_id !== profile.user_id) {
        throw createError(
            "Tài khoản không khả dụng",
            403
        );
    }

    const isMatch = await bcrypt.compare(
        oldPassword,
        user.password_hash
    );

    if (!isMatch) {
        throw createError(
            "Mật khẩu hiện tại không chính xác",
            400
        );
    }

    if (oldPassword === newPassword) {
        throw createError(
            "Mật khẩu mới phải khác mật khẩu cũ",
            400
        );
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);

    const updated = await UserModel.updatePassword(
        userId,
        passwordHash,
        user.password_hash
    );

    if (!updated) {
        throw createError(
            "Không thể cập nhật mật khẩu, vui lòng thử lại",
            409
        );
    }
}

module.exports = {
    login,
    register,
    updateProfile,
    changePassword
};