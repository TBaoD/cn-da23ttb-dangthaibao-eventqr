import { apiRequest } from "./api.js";

// ==========================================
// LẤY DANH SÁCH NGƯỜI DÙNG
// ==========================================

export function getAllUsers(filters = {}) {

    const params = new URLSearchParams();

    if (filters.search) {
        params.set("search", filters.search);
    }

    if (filters.role) {
        params.set("role", filters.role);
    }

    if (
        filters.status !== undefined &&
        filters.status !== ""
    ) {
        params.set("status", filters.status);
    }

    const query = params.toString();

    return apiRequest(
        `/users${query ? `?${query}` : ""}`,
        {
            method: "GET"
        }
    );
}

// ==========================================
// LẤY CHI TIẾT NGƯỜI DÙNG
// ==========================================

export function getUserById(userId) {

    return apiRequest(`/users/${userId}`, {
        method: "GET"
    });
}

// ==========================================
// THÊM NGƯỜI DÙNG
// ==========================================

export function createUser(userData) {

    return apiRequest("/users", {
        method: "POST",
        body: JSON.stringify(userData)
    });
}

// ==========================================
// CẬP NHẬT THÔNG TIN
// ==========================================

export function updateUser(userId, userData) {

    return apiRequest(`/users/${userId}`, {
        method: "PUT",
        body: JSON.stringify(userData)
    });
}

// ==========================================
// KHÓA VÀ MỞ KHÓA TÀI KHOẢN
// ==========================================

export function updateStatus(userId, status) {

    return apiRequest(`/users/${userId}/status`, {
        method: "PATCH",
        body: JSON.stringify({
            status
        })
    });
}

// ==========================================
// THAY ĐỔI VAI TRÒ
// ==========================================

export function updateRole(userId, roleId) {

    return apiRequest(`/users/${userId}/role`, {
        method: "PATCH",
        body: JSON.stringify({
            role_id: roleId
        })
    });
}

// ==========================================
// ĐẶT LẠI MẬT KHẨU
// ==========================================

export function resetPassword(userId, password) {

    return apiRequest(`/users/${userId}/password`, {
        method: "PATCH",
        body: JSON.stringify({
            password
        })
    });
}

// ==========================================
// XÓA NGƯỜI DÙNG
// ==========================================

export function deleteUser(userId) {

    return apiRequest(`/users/${userId}`, {
        method: "DELETE"
    });
}