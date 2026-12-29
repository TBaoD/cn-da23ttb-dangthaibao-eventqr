import { apiRequest } from "./api";

// ==========================================
// DASHBOARD
// ==========================================

export function getDashboard() {
    return apiRequest("/statistics/dashboard", {
        method: "GET"
    });
}

// ==========================================
// THỐNG KÊ TỔNG QUAN
// ==========================================

export function getOverview() {
    return apiRequest("/statistics/overview", {
        method: "GET"
    });
}

// ==========================================
// THỐNG KÊ THEO THÁNG
// ==========================================

export function getMonthlyStatistics(year) {
    const params = new URLSearchParams();

    if (year) {
        params.set("year", year);
    }

    const query = params.toString();

    return apiRequest(
        `/statistics/monthly${query ? `?${query}` : ""}`,
        {
            method: "GET"
        }
    );
}

// ==========================================
// DANH SÁCH THỐNG KÊ SỰ KIỆN
// ==========================================

export function getEventStatistics(filters = {}) {
    const params = new URLSearchParams();

    if (filters.search?.trim()) {
        params.set("search", filters.search.trim());
    }

    if (filters.status) {
        params.set("status", filters.status);
    }

    if (filters.from_date) {
        params.set("from_date", filters.from_date);
    }

    if (filters.to_date) {
        params.set("to_date", filters.to_date);
    }

    const query = params.toString();

    return apiRequest(
        `/statistics/events${query ? `?${query}` : ""}`,
        {
            method: "GET"
        }
    );
}

// ==========================================
// THỐNG KÊ CHI TIẾT SỰ KIỆN
// ==========================================

export function getEventStatisticsById(eventId) {
    return apiRequest(
        `/statistics/events/${encodeURIComponent(eventId)}`,
        {
            method: "GET"
        }
    );
}