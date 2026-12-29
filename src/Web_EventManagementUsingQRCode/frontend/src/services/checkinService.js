import { apiRequest } from "./api";

// ==========================================
// MỞ ĐIỂM DANH VÀ TẠO QR
// ==========================================

export async function openCheckin(eventId) {
    return await apiRequest(
        `/checkins/events/${eventId}/open`,
        {
            method: "POST"
        }
    );
}

// ==========================================
// LÀM MỚI MÃ QR
// ==========================================

export async function refreshQRCode(eventId) {
    return await apiRequest(
        `/checkins/events/${eventId}/refresh`,
        {
            method: "POST"
        }
    );
}

// ==========================================
// ĐÓNG ĐIỂM DANH
// ==========================================

export async function closeCheckin(eventId) {
    return await apiRequest(
        `/checkins/events/${eventId}/close`,
        {
            method: "PATCH"
        }
    );
}

// ==========================================
// LẤY TRẠNG THÁI ĐIỂM DANH
// ==========================================

export async function getCheckinStatus(eventId) {
    return await apiRequest(
        `/checkins/events/${eventId}/status`,
        {
            method: "GET"
        }
    );
}

// ==========================================
// LẤY DANH SÁCH NGƯỜI THAM GIA
// ==========================================

export async function getEventParticipants(
    eventId,
    filters = {}
) {
    const params = new URLSearchParams();

    // Tìm kiếm
    if (filters.search) {
        params.append(
            "search",
            filters.search
        );
    }

    // Lọc trạng thái điểm danh
    if (
        filters.checked_in !== undefined &&
        filters.checked_in !== null &&
        filters.checked_in !== ""
    ) {
        params.append(
            "checked_in",
            filters.checked_in
        );
    }

    const queryString = params.toString();

    const url =
        `/checkins/events/${eventId}/participants` +
        (queryString ? `?${queryString}` : "");

    return await apiRequest(url, {
        method: "GET"
    });
}

// ==========================================
// ĐIỂM DANH THỦ CÔNG
// ==========================================

export async function manualCheckin(
    registrationId,
    note = ""
) {
    return await apiRequest(
        "/checkins/manual",
        {
            method: "POST",

            body: JSON.stringify({
                registration_id:
                    Number(registrationId),

                note: note.trim() || null
            })
        }
    );
}