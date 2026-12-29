import { apiRequest } from "./api.js";

// Đăng nhập
export function login(email, password) {
    return apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({
            email,
            password
        })
    });
}

// Đăng ký
export function register(userData) {
    return apiRequest("/auth/register", {
        method: "POST",
        body: JSON.stringify(userData)
    });
}

// Đăng ký Organizer (Website)
export function registerOrganizer(userData) {
    return apiRequest("/auth/register-organizer", {
        method: "POST",
        body: JSON.stringify(userData)
    });
}

// Lấy thông tin tài khoản
export function getMe() {
    return apiRequest("/auth/me", {
        method: "GET"
    });
}

// Cập nhật hồ sơ cá nhân của tài khoản đang đăng nhập
export function updateProfile(profileData) {
    return apiRequest("/auth/profile", {
        method: "PUT",
        body: JSON.stringify(profileData)
    });
}

// Đổi mật khẩu
export function changePassword(
    oldPassword,
    newPassword
) {
    return apiRequest("/auth/change-password", {
        method: "PUT",
        body: JSON.stringify({
            old_password: oldPassword,
            new_password: newPassword
        })
    });
}

// Đăng xuất
export function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("userRole");
    localStorage.removeItem("userId");
    localStorage.removeItem("userName");
    localStorage.removeItem("userEmail");
    localStorage.removeItem("user");
}