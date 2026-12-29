import { apiRequest } from "./api.js";

// ==========================================
// LẤY DANH SÁCH SỰ KIỆN QUẢN LÝ
// ==========================================

export function getAllEvents(filters = {}) {

    const params = new URLSearchParams();

    if (filters.search) {
        params.set("search", filters.search);
    }

    if (filters.status) {
        params.set("status", filters.status);
    }

    if (filters.organizer_id) {
        params.set(
            "organizer_id",
            filters.organizer_id
        );
    }

    const query = params.toString();

    return apiRequest(
        `/events${query ? `?${query}` : ""}`,
        {
            method: "GET"
        }
    );
}

// ==========================================
// LẤY CHI TIẾT SỰ KIỆN
// ==========================================

export function getEventById(eventId) {

    return apiRequest(`/events/${eventId}`, {
        method: "GET"
    });
}

// ==========================================
// TẠO SỰ KIỆN
// ==========================================

export function createEvent(eventData) {

    return apiRequest("/events", {
        method: "POST",
        body: JSON.stringify(eventData)
    });
}

// ==========================================
// CẬP NHẬT SỰ KIỆN
// ==========================================

export function updateEvent(eventId, eventData) {

    return apiRequest(`/events/${eventId}`, {
        method: "PUT",
        body: JSON.stringify(eventData)
    });
}

// ==========================================
// THAY ĐỔI TRẠNG THÁI SỰ KIỆN
// ==========================================

export function updateEventStatus(eventId, status) {

    return apiRequest(
        `/events/${eventId}/status`,
        {
            method: "PATCH",
            body: JSON.stringify({
                status: status
            })
        }
    );
}

// ==========================================
// XÓA SỰ KIỆN
// ==========================================

export function deleteEvent(eventId) {

    return apiRequest(`/events/${eventId}`, {
        method: "DELETE"
    });
}

// ==========================================
// LẤY DANH SÁCH SỰ KIỆN CÔNG KHAI
// ==========================================

export function getPublicEvents(filters = {}) {

    const params = new URLSearchParams();

    if (filters.search) {
        params.set("search", filters.search);
    }

    const query = params.toString();

    return apiRequest(
        `/events/public${query ? `?${query}` : ""}`,
        {
            method: "GET"
        }
    );
}

// ==========================================
// LẤY CHI TIẾT SỰ KIỆN CÔNG KHAI
// ==========================================

export function getPublicEventById(eventId) {

    return apiRequest(
        `/events/public/${eventId}`,
        {
            method: "GET"
        }
    );
}