import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";

import MainLayout from "../../layouts/MainLayout.jsx";
import { getDashboard } from "../../services/statisticsService.js";
import { logout } from "../../services/authService.js";

import "../../styles/Dashboard.css";

function Dashboard() {
    const navigate = useNavigate();

    const role = localStorage.getItem("userRole") || "admin";

    const basePath =
        role === "admin" ? "/admin" : "/organizer";

    const [dashboard, setDashboard] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    function handleLogout() {
        logout();
        navigate("/login", { replace: true });
    }

    // ==========================================
    // LẤY DỮ LIỆU DASHBOARD TỪ BACKEND
    // ==========================================

    useEffect(() => {
        async function fetchDashboard() {
            try {
                setLoading(true);
                setError("");

                const response = await getDashboard();

                const data = response?.data ?? response;

                setDashboard(data);

            } catch (err) {
                console.error("Lỗi lấy dữ liệu Dashboard:", err);

                setError(
                    err.message ||
                    "Không thể tải dữ liệu thống kê."
                );
            } finally {
                setLoading(false);
            }
        }

        fetchDashboard();
    }, []);

    // ==========================================
    // LẤY THỐNG KÊ
    // ==========================================

    const overview = dashboard?.overview;

    const events = overview?.events || {};
    const users = overview?.users;
    const participation = overview?.participation || {};

    const upcomingEvents =
        dashboard?.upcoming_events || [];

    // ==========================================
    // THẺ THỐNG KÊ
    // ==========================================

    const statistics = [
        {
            title: "Tổng sự kiện",
            value: events.total_events,
            icon: "bi-calendar-event",
            color: "blue"
        },
        {
            title: "Đang diễn ra",
            value: events.total_running,
            icon: "bi-play-circle",
            color: "green"
        },
        {
            title: "Tổng lượt đăng ký",
            value: participation.total_registered,
            icon: "bi-people",
            color: "purple"
        },
        {
            title: "Đã điểm danh",
            value: participation.total_checked_in,
            icon: "bi-qr-code-scan",
            color: "orange"
        },
        {
            title: "Tỷ lệ điểm danh",
            value:
                participation.checkin_rate !== undefined
                    ? `${participation.checkin_rate}%`
                    : undefined,
            icon: "bi-graph-up-arrow",
            color: "green"
        }
    ];

    // Chỉ Admin mới có thống kê người dùng
    if (role === "admin" && users) {
        statistics.splice(2, 0, {
            title: "Tổng người dùng",
            value: users.total_users,
            icon: "bi-person-vcard",
            color: "orange"
        });
    }

    // ==========================================
    // TRẠNG THÁI SỰ KIỆN
    // ==========================================

    function getEventStatus(event) {
        const now = Date.now();

        const startTime = new Date(
            String(event.start_time).replace(" ", "T")
        ).getTime();

        const endTime = new Date(
            String(event.end_time).replace(" ", "T")
        ).getTime();

        if (event.status === "cancelled") {
            return {
                label: "Đã hủy",
                type: "finished"
            };
        }

        if (event.status === "completed") {
            return {
                label: "Đã hoàn thành",
                type: "finished"
            };
        }

        if (event.status === "draft") {
            return {
                label: "Bản nháp",
                type: "upcoming"
            };
        }

        if (event.status === "published") {
            if (now < startTime) {
                return {
                    label: "Sắp diễn ra",
                    type: "upcoming"
                };
            }

            if (now >= startTime && now <= endTime) {
                return {
                    label: "Đang diễn ra",
                    type: "active"
                };
            }

            return {
                label: "Đã kết thúc",
                type: "finished"
            };
        }

        return {
            label: event.status || "Không xác định",
            type: "upcoming"
        };
    }

    // ==========================================
    // NGÀY HIỆN TẠI
    // ==========================================

    const currentDate = new Date().toLocaleDateString("vi-VN");

    // ==========================================
    // GIAO DIỆN
    // ==========================================

    return (
        <MainLayout
            role={role}
            onLogout={handleLogout}
        >
            <div className="dashboard-container">

                {/* TIÊU ĐỀ */}
                <div className="db-page-heading">
                    <div>
                        <h1>Dashboard</h1>

                        <p>
                            Tổng quan hoạt động của hệ thống EventQR
                        </p>
                    </div>

                    <div className="db-date">
                        <i className="bi bi-calendar3"></i>
                        {" "}
                        {currentDate}
                    </div>
                </div>

                {/* THÔNG BÁO LỖI */}
                {error && (
                    <div className="alert alert-danger">
                        {error}
                    </div>
                )}

                {/* THẺ THỐNG KÊ */}
                <div className="db-stat-grid">

                    {statistics.map((item, index) => (
                        <div
                            className="db-stat-card"
                            key={index}
                        >
                            <div
                                className={`db-stat-icon ${item.color}`}
                            >
                                <i className={`bi ${item.icon}`}></i>
                            </div>

                            <div className="db-stat-info">
                                <p>{item.title}</p>

                                <h2>
                                    {loading
                                        ? "..."
                                        : item.value ?? 0}
                                </h2>
                            </div>
                        </div>
                    ))}

                </div>

                {/* THAO TÁC NHANH */}
                <section className="db-panel">

                    <div className="db-panel-heading">
                        <h2>
                            <i className="bi bi-lightning-charge"></i>
                            {" "}Thao tác nhanh
                        </h2>
                    </div>

                    <div className="db-quick-grid">

                        <NavLink
                            to={`${basePath}/events`}
                            className="db-quick-card"
                        >
                            <div className="db-quick-icon blue">
                                <i className="bi bi-calendar-plus"></i>
                            </div>

                            <div>
                                <h3>Quản lý sự kiện</h3>
                                <p>Tạo và quản lý sự kiện</p>
                            </div>

                            <i className="bi bi-chevron-right"></i>
                        </NavLink>

                        <NavLink
                            to={`${basePath}/checkin`}
                            className="db-quick-card"
                        >
                            <div className="db-quick-icon green">
                                <i className="bi bi-qr-code-scan"></i>
                            </div>

                            <div>
                                <h3>Điểm danh</h3>
                                <p>Quản lý check-in QR Code</p>
                            </div>

                            <i className="bi bi-chevron-right"></i>
                        </NavLink>

                        <NavLink
                            to={`${basePath}/statistics`}
                            className="db-quick-card"
                        >
                            <div className="db-quick-icon purple">
                                <i className="bi bi-bar-chart-line"></i>
                            </div>

                            <div>
                                <h3>Thống kê</h3>
                                <p>Xem báo cáo hoạt động</p>
                            </div>

                            <i className="bi bi-chevron-right"></i>
                        </NavLink>

                        {role === "admin" && (
                            <NavLink
                                to="/admin/users"
                                className="db-quick-card"
                            >
                                <div className="db-quick-icon orange">
                                    <i className="bi bi-people"></i>
                                </div>

                                <div>
                                    <h3>Người dùng</h3>
                                    <p>Quản lý tài khoản</p>
                                </div>

                                <i className="bi bi-chevron-right"></i>
                            </NavLink>
                        )}

                    </div>
                </section>

                {/* SỰ KIỆN SẮP DIỄN RA */}
                <section className="db-panel">

                    <div className="db-panel-heading">
                        <h2>
                            <i className="bi bi-calendar2-week"></i>
                            {" "}Sự kiện sắp diễn ra
                        </h2>

                        <NavLink
                            to={`${basePath}/events`}
                            className="db-view-all"
                        >
                            Xem tất cả
                            <i className="bi bi-arrow-right"></i>
                        </NavLink>
                    </div>

                    <div className="db-table-wrapper">

                        <table className="db-table">

                            <thead>
                                <tr>
                                    <th>STT</th>
                                    <th>Tên sự kiện</th>
                                    <th>Địa điểm</th>
                                    <th>Thời gian</th>
                                    <th>Trạng thái</th>
                                </tr>
                            </thead>

                            <tbody>

                                {loading && (
                                    <tr>
                                        <td colSpan="5">
                                            <div className="text-center p-3">
                                                <span
                                                    className="spinner-border spinner-border-sm"
                                                    role="status"
                                                ></span>
                                                {" "}Đang tải dữ liệu...
                                            </div>
                                        </td>
                                    </tr>
                                )}

                                {!loading && !error &&
                                    upcomingEvents.length === 0 && (
                                        <tr>
                                            <td
                                                colSpan="5"
                                                className="text-center p-3"
                                            >
                                                Chưa có sự kiện sắp diễn ra.
                                            </td>
                                        </tr>
                                    )}

                                {!loading && !error &&
                                    upcomingEvents.map((event, index) => {
                                        const status = getEventStatus(event);

                                        return (
                                            <tr key={event.event_id}>
                                                <td>{index + 1}</td>

                                                <td>
                                                    <div className="db-event-name">
                                                        <i className="bi bi-calendar-event"></i>
                                                        {" "}
                                                        {event.title}
                                                    </div>
                                                </td>

                                                <td>
                                                    {event.location || "Chưa cập nhật"}
                                                </td>

                                                <td>
                                                    {event.start_time
                                                        ? new Date(
                                                            String(event.start_time).replace(" ", "T")
                                                        ).toLocaleString("vi-VN")
                                                        : "Chưa cập nhật"}
                                                </td>

                                                <td>
                                                    <span
                                                        className={`db-status ${status.type}`}
                                                    >
                                                        {status.label}
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })}

                                {!loading && error && (
                                    <tr>
                                        <td colSpan="5" className="text-center p-3">
                                            Không thể tải danh sách sự kiện.
                                        </td>
                                    </tr>
                                )}

                            </tbody>
                        </table>

                    </div>
                </section>

            </div>
        </MainLayout>
    );
}

export default Dashboard;