import { apiRequest } from "./api.js";

// ==========================================
// LẤY DANH SÁCH VAI TRÒ
// ==========================================

export function getAllRoles() {

    return apiRequest("/roles", {
        method: "GET"
    });
}