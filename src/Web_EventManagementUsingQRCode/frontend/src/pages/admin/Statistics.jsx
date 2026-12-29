import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";

import MainLayout from "../../layouts/MainLayout.jsx";
import { logout } from "../../services/authService";

import {
    getOverview,
    getMonthlyStatistics,
    getEventStatistics,
    getEventStatisticsById
} from "../../services/statisticsService";

import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    PieChart,
    Pie,
    Cell
} from "recharts";

import "../../styles/Dashboard.css";
import "../../styles/Statistics.css";

// ==========================================
// ĐỊNH DẠNG DỮ LIỆU
// ==========================================

const emptyFilters = {
    search: "",
    status: "",
    from_date: "",
    to_date: ""
};

function formatNumber(value) {
    return Number(value || 0).toLocaleString("vi-VN");
}

function parseDate(value) {
    if (!value) return null;

    let text = String(value).replace(" ", "T");

    if (!/(Z|[+-]\d{2}:\d{2})$/i.test(text)) {
        text += "+07:00";
    }

    const date = new Date(text);

    return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(value) {
    const date = parseDate(value);

    if (!date) return "—";

    return date.toLocaleString("vi-VN", {
        timeZone: "Asia/Ho_Chi_Minh"
    });
}

function getCurrentYear() {
    return Number(
        new Intl.DateTimeFormat("en", {
            year: "numeric",
            timeZone: "Asia/Ho_Chi_Minh"
        }).format(new Date())
    );
}

// ==========================================
// TRẠNG THÁI SỰ KIỆN
// ==========================================

function getEventStatus(event) {
    if (event.status === "draft") {
        return {
            label: "Bản nháp",
            color: "draft"
        };
    }

    if (event.status === "cancelled") {
        return {
            label: "Đã hủy",
            color: "cancelled"
        };
    }

    if (event.status === "completed") {
        return {
            label: "Đã hoàn thành",
            color: "completed"
        };
    }

    if (event.status === "published") {
        const now = Date.now();
        const start = parseDate(event.start_time);
        const end = parseDate(event.end_time);

        if (!start || !end) {
            return {
                label: "Đã công bố",
                color: "upcoming"
            };
        }

        if (now < start.getTime()) {
            return {
                label: "Sắp diễn ra",
                color: "upcoming"
            };
        }

        if (now < end.getTime()) {
            return {
                label: "Đang diễn ra",
                color: "running"
            };
        }

        return {
            label: "Đã kết thúc",
            color: "completed"
        };
    }

    return {
        label: "Không xác định",
        color: "draft"
    };
}

// ==========================================
// THẺ THỐNG KÊ
// ==========================================

function StatCard({ title, value, icon, color }) {
    return (
        <div className="db-stat-card">

            <div className={`db-stat-icon ${color}`}>
                <i className={`bi ${icon}`}></i>
            </div>

            <div className="db-stat-information">
                <p>{title}</p>
                <h2>{value}</h2>
            </div>

        </div>
    );
}

// ==========================================
// TRANG STATISTICS
// ==========================================

function Statistics() {

    const navigate = useNavigate();

    const userRole =
        localStorage.getItem("userRole");

    const currentYear = getCurrentYear();

    // ======================================
    // STATE
    // ======================================

    const [overview, setOverview] = useState(null);

    const [monthlyData, setMonthlyData] =
        useState([]);

    const [eventList, setEventList] =
        useState([]);

    const [year, setYear] =
        useState(currentYear);

    const [filters, setFilters] =
        useState({ ...emptyFilters });

    const [appliedFilters, setAppliedFilters] =
        useState({ ...emptyFilters });

    const [loading, setLoading] =
        useState(true);

    const [monthlyLoading, setMonthlyLoading] =
        useState(true);

    const [eventsLoading, setEventsLoading] =
        useState(true);

    const [error, setError] =
        useState("");

    const [monthlyError, setMonthlyError] =
        useState("");

    const [eventsError, setEventsError] =
        useState("");

    const [filterError, setFilterError] =
        useState("");

    const [reloadKey, setReloadKey] =
        useState(0);

    // Modal chi tiết

    const [showDetail, setShowDetail] =
        useState(false);

    const [selectedEvent, setSelectedEvent] =
        useState(null);

    const [detailLoading, setDetailLoading] =
        useState(false);

    const [detailError, setDetailError] =
        useState("");

    const detailRequest = useRef(0);

    // ======================================
    // ĐĂNG XUẤT
    // ======================================

    function handleLogout() {
        logout();
        navigate("/login");
    }

    // ======================================
    // LẤY THỐNG KÊ TỔNG QUAN
    // ======================================

    useEffect(() => {

        let active = true;

        async function loadOverview() {

            try {
                setLoading(true);
                setError("");

                const response = await getOverview();

                if (active) {
                    setOverview(response.data);
                }

            } catch (err) {

                if (active) {
                    setError(err.message);
                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }
        }

        loadOverview();

        return () => {
            active = false;
        };

    }, [reloadKey]);

    // ======================================
    // THỐNG KÊ THEO THÁNG
    // ======================================

    useEffect(() => {

        let active = true;

        async function loadMonthly() {

            try {
                setMonthlyLoading(true);
                setMonthlyError("");
                setMonthlyData([]);

                const response =
                    await getMonthlyStatistics(year);

                if (active) {
                    setMonthlyData(
                        response.data.months || []
                    );
                }

            } catch (err) {

                if (active) {
                    setMonthlyError(err.message);
                }

            } finally {

                if (active) {
                    setMonthlyLoading(false);
                }

            }
        }

        loadMonthly();

        return () => {
            active = false;
        };

    }, [year, reloadKey]);

    // ======================================
    // DANH SÁCH THỐNG KÊ SỰ KIỆN
    // ======================================

    useEffect(() => {

        let active = true;

        async function loadEvents() {

            try {
                setEventsLoading(true);
                setEventsError("");
                setEventList([]);

                const response =
                    await getEventStatistics(
                        appliedFilters
                    );

                if (active) {
                    setEventList(response.data || []);
                }

            } catch (err) {

                if (active) {
                    setEventsError(err.message);
                }

            } finally {

                if (active) {
                    setEventsLoading(false);
                }

            }
        }

        loadEvents();

        return () => {
            active = false;
        };

    }, [appliedFilters, reloadKey]);

    // ======================================
    // XỬ LÝ BỘ LỌC
    // ======================================

    function handleFilterChange(event) {

        const { name, value } = event.target;

        setFilters(previous => ({
            ...previous,
            [name]: value
        }));

        setFilterError("");
    }

    function handleApplyFilters(event) {

        event.preventDefault();

        if (
            filters.from_date &&
            filters.to_date &&
            filters.from_date > filters.to_date
        ) {
            setFilterError(
                "Ngày bắt đầu không được lớn hơn ngày kết thúc."
            );

            return;
        }

        setFilterError("");

        setAppliedFilters({
            ...filters,
            search: filters.search.trim()
        });
    }

    function handleResetFilters() {

        setFilters({ ...emptyFilters });

        setAppliedFilters({ ...emptyFilters });

        setFilterError("");
    }

    // ======================================
    // XEM CHI TIẾT SỰ KIỆN
    // ======================================

    async function handleViewDetail(eventId) {

        const requestId = ++detailRequest.current;

        setShowDetail(true);
        setSelectedEvent(null);
        setDetailLoading(true);
        setDetailError("");

        try {

            const response =
                await getEventStatisticsById(eventId);

            if (requestId === detailRequest.current) {
                setSelectedEvent(response.data);
            }

        } catch (err) {

            if (requestId === detailRequest.current) {
                setDetailError(err.message);
            }

        } finally {

            if (requestId === detailRequest.current) {
                setDetailLoading(false);
            }

        }
    }

    function handleCloseDetail() {

        detailRequest.current += 1;

        setShowDetail(false);
        setSelectedEvent(null);
        setDetailError("");
        setDetailLoading(false);
    }

    useEffect(() => {

        if (!showDetail) return;

        function handleEscape(event) {
            if (event.key === "Escape") {
                detailRequest.current += 1;
                setShowDetail(false);
                setSelectedEvent(null);
                setDetailLoading(false);
                setDetailError("");
            }
        }

        window.addEventListener("keydown", handleEscape);

        return () => {
            window.removeEventListener(
                "keydown",
                handleEscape
            );
        };

    }, [showDetail]);

    // ======================================
    // DỮ LIỆU TỔNG QUAN
    // ======================================

    const isAdmin = overview
        ? overview.scope === "system"
        : userRole === "admin";

    const users = overview?.users || {};

    const events = overview?.events || {};

    const participation =
        overview?.participation || {};

    const years = Array.from(
        { length: 5 },
        (_, index) => currentYear - index
    );

    const methodData = [
        {
            name: "QR Code",
            value: Number(participation.total_qr || 0),
            color: "#2563eb"
        },
        {
            name: "Thủ công",
            value: Number(participation.total_manual || 0),
            color: "#14b8a6"
        }
    ];

    const hasMethodData = methodData.some(
        item => item.value > 0
    );

    // ======================================
    // GIAO DIỆN
    // ======================================

    return (

        <MainLayout
            role={userRole || "admin"}
            onLogout={handleLogout}
        >
                <main className="db-content st-content">

                    {/* TIÊU ĐỀ */}

                    <div className="db-page-heading">

                        <div>

                            <h1>Thống kê và báo cáo</h1>

                            <p>
                                {isAdmin
                                    ? "Thống kê hoạt động toàn hệ thống"
                                    : "Thống kê các sự kiện do bạn tổ chức"}
                            </p>

                        </div>

                        <button
                            className="db-refresh-btn"
                            disabled={
                                loading ||
                                monthlyLoading ||
                                eventsLoading
                            }
                            onClick={() =>
                                setReloadKey(
                                    previous => previous + 1
                                )
                            }
                        >
                            <i className="bi bi-arrow-clockwise"></i>
                            Làm mới dữ liệu
                        </button>

                    </div>

                    {/* THỐNG KÊ TỔNG QUAN */}

                    {error && (
                        <div className="db-error">
                            {error}
                        </div>
                    )}

                    {loading && !overview ? (

                        <div className="db-loading">
                            Đang tải thống kê tổng quan...
                        </div>

                    ) : overview && (

                        <>

                            <div className="db-stat-grid">

                                {isAdmin && (

                                    <StatCard
                                        title="Tổng người dùng"
                                        value={formatNumber(
                                            users.total_users
                                        )}
                                        icon="bi-people-fill"
                                        color="blue"
                                    />

                                )}

                                <StatCard
                                    title="Tổng sự kiện"
                                    value={formatNumber(
                                        events.total_events
                                    )}
                                    icon="bi-calendar-event"
                                    color="purple"
                                />

                                <StatCard
                                    title="Tổng lượt đăng ký"
                                    value={formatNumber(
                                        participation.total_registered
                                    )}
                                    icon="bi-clipboard-check"
                                    color="orange"
                                />

                                <StatCard
                                    title="Tổng lượt điểm danh"
                                    value={formatNumber(
                                        participation.total_checked_in
                                    )}
                                    icon="bi-person-check-fill"
                                    color="green"
                                />

                                <StatCard
                                    title="Chưa điểm danh"
                                    value={formatNumber(
                                        participation.total_not_checked_in
                                    )}
                                    icon="bi-person-dash"
                                    color="red"
                                />

                                <StatCard
                                    title="Tỷ lệ điểm danh"
                                    value={
                                        formatNumber(
                                            participation.checkin_rate
                                        ) + "%"
                                    }
                                    icon="bi-pie-chart"
                                    color="cyan"
                                />

                            </div>

                            {/* THỐNG KÊ BỔ SUNG */}

                            <div className="st-summary-grid">

                                <div className="st-summary-item">

                                    <span>Sự kiện sắp diễn ra</span>

                                    <strong>
                                        {formatNumber(
                                            events.total_upcoming
                                        )}
                                    </strong>

                                </div>

                                <div className="st-summary-item">

                                    <span>Sự kiện đang diễn ra</span>

                                    <strong>
                                        {formatNumber(
                                            events.total_running
                                        )}
                                    </strong>

                                </div>

                                <div className="st-summary-item">

                                    <span>Sự kiện đã kết thúc</span>

                                    <strong>
                                        {formatNumber(
                                            events.total_ended
                                        )}
                                    </strong>

                                </div>

                                <div className="st-summary-item">

                                    <span>Đã hủy đăng ký</span>

                                    <strong>
                                        {formatNumber(
                                            participation.total_cancelled_registrations
                                        )}
                                    </strong>

                                </div>

                            </div>

                        </>

                    )}

                    {/* BIỂU ĐỒ THEO THÁNG */}

                    <section className="db-panel">

                        <div className="db-panel-heading">

                            <div>

                                <h2>
                                    Thống kê hoạt động theo tháng
                                </h2>

                                <p>
                                    Số lượng sự kiện, đăng ký
                                    và điểm danh
                                </p>

                            </div>

                            <select
                                className="db-year-select"
                                value={year}
                                onChange={event =>
                                    setYear(
                                        Number(event.target.value)
                                    )
                                }
                            >

                                {years.map(item => (

                                    <option
                                        key={item}
                                        value={item}
                                    >
                                        Năm {item}
                                    </option>

                                ))}

                            </select>

                        </div>

                        {monthlyError ? (

                            <div className="db-error">
                                {monthlyError}
                            </div>

                        ) : monthlyLoading ? (

                            <div className="db-loading">
                                Đang tải biểu đồ...
                            </div>

                        ) : (

                            <ResponsiveContainer
                                width="100%"
                                height={330}
                            >

                                <BarChart data={monthlyData}>

                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        vertical={false}
                                    />

                                    <XAxis
                                        dataKey="month"
                                        tickFormatter={
                                            value => `T${value}`
                                        }
                                    />

                                    <YAxis allowDecimals={false} />

                                    <Tooltip
                                        labelFormatter={
                                            value => `Tháng ${value}`
                                        }
                                        formatter={formatNumber}
                                    />

                                    <Legend />

                                    <Bar
                                        dataKey="total_events"
                                        name="Sự kiện được tạo"
                                        fill="#8b5cf6"
                                        radius={[4, 4, 0, 0]}
                                    />

                                    <Bar
                                        dataKey="total_registrations"
                                        name="Lượt đăng ký"
                                        fill="#2563eb"
                                        radius={[4, 4, 0, 0]}
                                    />

                                    <Bar
                                        dataKey="total_checkins"
                                        name="Lượt điểm danh"
                                        fill="#14b8a6"
                                        radius={[4, 4, 0, 0]}
                                    />

                                </BarChart>

                            </ResponsiveContainer>

                        )}

                    </section>

                    {/* HÌNH THỨC ĐIỂM DANH */}

                    {overview && (

                        <section className="db-panel">

                            <h2>Thống kê hình thức điểm danh</h2>

                            <div className="st-method-layout">

                                <div className="st-method-chart">

                                    {hasMethodData ? (

                                        <ResponsiveContainer
                                            width="100%"
                                            height={250}
                                        >

                                            <PieChart>

                                                <Pie
                                                    data={methodData}
                                                    dataKey="value"
                                                    nameKey="name"
                                                    innerRadius={60}
                                                    outerRadius={95}
                                                >

                                                    {methodData.map(item => (

                                                        <Cell
                                                            key={item.name}
                                                            fill={item.color}
                                                        />

                                                    ))}

                                                </Pie>

                                                <Tooltip
                                                    formatter={formatNumber}
                                                />

                                                <Legend />

                                            </PieChart>

                                        </ResponsiveContainer>

                                    ) : (

                                        <div className="db-empty-chart">

                                            <i className="bi bi-pie-chart"></i>

                                            <p>Chưa có dữ liệu điểm danh</p>

                                        </div>

                                    )}

                                </div>

                                <div className="st-method-information">

                                    <div className="st-method-item">

                                        <i className="bi bi-qr-code-scan st-blue"></i>

                                        <div>

                                            <span>Điểm danh QR Code</span>

                                            <h3>
                                                {formatNumber(
                                                    participation.total_qr
                                                )}
                                            </h3>

                                        </div>

                                    </div>

                                    <div className="st-method-item">

                                        <i className="bi bi-person-check st-green"></i>

                                        <div>

                                            <span>Điểm danh thủ công</span>

                                            <h3>
                                                {formatNumber(
                                                    participation.total_manual
                                                )}
                                            </h3>

                                        </div>

                                    </div>

                                </div>

                            </div>

                        </section>

                    )}

                    {/* DANH SÁCH THỐNG KÊ SỰ KIỆN */}

                    <section className="db-panel">

                        <div className="db-panel-heading">

                            <div>

                                <h2>
                                    Thống kê theo sự kiện
                                </h2>

                                <p>
                                    Tìm kiếm và xem chi tiết
                                    từng sự kiện
                                </p>

                            </div>

                        </div>

                        {/* BỘ LỌC */}

                        <form
                            className="st-filter-form"
                            onSubmit={handleApplyFilters}
                        >

                            <div className="st-filter-field">

                                <label htmlFor="st-search">
                                    Tìm kiếm
                                </label>

                                <div className="st-search-box">

                                    <i className="bi bi-search"></i>

                                    <input
                                        id="st-search"
                                        type="text"
                                        name="search"
                                        placeholder="Tên sự kiện, địa điểm..."
                                        maxLength={200}
                                        value={filters.search}
                                        onChange={handleFilterChange}
                                    />

                                </div>

                            </div>

                            <div className="st-filter-field">

                                <label htmlFor="st-status">
                                    Trạng thái
                                </label>

                                <select
                                    id="st-status"
                                    name="status"
                                    value={filters.status}
                                    onChange={handleFilterChange}
                                >

                                    <option value="">
                                        Tất cả trạng thái
                                    </option>

                                    <option value="draft">
                                        Bản nháp
                                    </option>

                                    <option value="published">
                                        Đã công bố
                                    </option>

                                    <option value="completed">
                                        Đã hoàn thành
                                    </option>

                                    <option value="cancelled">
                                        Đã hủy
                                    </option>

                                </select>

                            </div>

                            <div className="st-filter-field">

                                <label htmlFor="st-from">
                                    Từ ngày
                                </label>

                                <input
                                    id="st-from"
                                    type="date"
                                    name="from_date"
                                    value={filters.from_date}
                                    onChange={handleFilterChange}
                                />

                            </div>

                            <div className="st-filter-field">

                                <label htmlFor="st-to">
                                    Đến ngày
                                </label>

                                <input
                                    id="st-to"
                                    type="date"
                                    name="to_date"
                                    value={filters.to_date}
                                    onChange={handleFilterChange}
                                />

                            </div>

                            <div className="st-filter-actions">

                                <button
                                    type="submit"
                                    className="st-primary-btn"
                                >
                                    <i className="bi bi-funnel"></i>
                                    Lọc dữ liệu
                                </button>

                                <button
                                    type="button"
                                    className="st-secondary-btn"
                                    onClick={handleResetFilters}
                                >
                                    <i className="bi bi-arrow-counterclockwise"></i>
                                    Đặt lại
                                </button>

                            </div>

                        </form>

                        {filterError && (
                            <div className="db-error">
                                {filterError}
                            </div>
                        )}

                        {eventsError && (
                            <div className="db-error">
                                {eventsError}
                            </div>
                        )}

                        {/* BẢNG THỐNG KÊ */}

                        <div className="st-result-count">

                            {eventsLoading
                                ? "Đang tải dữ liệu..."
                                : `Tìm thấy ${eventList.length} sự kiện`}

                        </div>

                        <div className="db-table-wrapper">

                            <table className="db-table st-table">

                                <thead>

                                    <tr>

                                        <th>STT</th>

                                        <th>Tên sự kiện</th>

                                        {isAdmin && (
                                            <th>Người tổ chức</th>
                                        )}

                                        <th>Thời gian</th>

                                        <th>Đăng ký</th>

                                        <th>Điểm danh</th>

                                        <th>Chưa điểm danh</th>

                                        <th>Tỷ lệ</th>

                                        <th>Trạng thái</th>

                                        <th>Thao tác</th>

                                    </tr>

                                </thead>

                                <tbody>

                                    {eventsLoading ? (

                                        <tr>

                                            <td
                                                colSpan={isAdmin ? 10 : 9}
                                                className="db-empty"
                                            >
                                                Đang tải danh sách...
                                            </td>

                                        </tr>

                                    ) : eventsError ? (

                                        <tr>

                                            <td
                                                colSpan={isAdmin ? 10 : 9}
                                                className="db-empty"
                                            >
                                                Không thể tải danh sách.
                                            </td>

                                        </tr>

                                    ) : eventList.length === 0 ? (

                                        <tr>

                                            <td
                                                colSpan={isAdmin ? 10 : 9}
                                                className="db-empty"
                                            >
                                                Không tìm thấy sự kiện.
                                            </td>

                                        </tr>

                                    ) : (

                                        eventList.map((event, index) => {

                                            const status =
                                                getEventStatus(event);

                                            return (

                                                <tr key={event.event_id}>

                                                    <td>{index + 1}</td>

                                                    <td>

                                                        <strong>
                                                            {event.title}
                                                        </strong>

                                                        <small className="st-location">
                                                            {event.location}
                                                        </small>

                                                    </td>

                                                    {isAdmin && (
                                                        <td>
                                                            {event.organizer_name}
                                                        </td>
                                                    )}

                                                    <td>
                                                        {formatDate(
                                                            event.start_time
                                                        )}
                                                    </td>

                                                    <td>

                                                        <strong>
                                                            {formatNumber(
                                                                event.total_registered
                                                            )}
                                                        </strong>

                                                        {" / "}

                                                        {formatNumber(
                                                            event.max_participants
                                                        )}

                                                    </td>

                                                    <td className="st-green">

                                                        {formatNumber(
                                                            event.total_checked_in
                                                        )}

                                                    </td>

                                                    <td className="st-orange">

                                                        {formatNumber(
                                                            event.total_not_checked_in
                                                        )}

                                                    </td>

                                                    <td>

                                                        <div className="st-rate">

                                                            <strong>
                                                                {formatNumber(
                                                                    event.checkin_rate
                                                                )}%
                                                            </strong>

                                                            <div className="st-rate-track">

                                                                <div
                                                                    className="st-rate-fill"
                                                                    style={{
                                                                        width: `${Math.min(
                                                                            100,
                                                                            Math.max(
                                                                                0,
                                                                                Number(
                                                                                    event.checkin_rate || 0
                                                                                )
                                                                            )
                                                                        )}%`
                                                                    }}
                                                                />

                                                            </div>

                                                        </div>

                                                    </td>

                                                    <td>

                                                        <span
                                                            className={`st-status ${status.color}`}
                                                        >
                                                            {status.label}
                                                        </span>

                                                    </td>

                                                    <td>

                                                        <button
                                                            className="st-detail-btn"
                                                            onClick={() =>
                                                                handleViewDetail(
                                                                    event.event_id
                                                                )
                                                            }
                                                        >
                                                            <i className="bi bi-eye"></i>
                                                            Chi tiết
                                                        </button>

                                                    </td>

                                                </tr>

                                            );
                                        })

                                    )}

                                </tbody>

                            </table>

                        </div>

                    </section>

                </main>

                        {/* MODAL THỐNG KÊ CHI TIẾT */}

            {showDetail && (

                <div
                    className="st-modal-overlay"
                    onClick={handleCloseDetail}
                >

                    <div
                        className="st-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="st-modal-title"
                        onClick={event =>
                            event.stopPropagation()
                        }
                    >

                        <div className="st-modal-header">

                            <h2 id="st-modal-title">
                                Thống kê chi tiết sự kiện
                            </h2>

                            <button
                                className="st-close-btn"
                                onClick={handleCloseDetail}
                                aria-label="Đóng"
                            >
                                <i className="bi bi-x-lg"></i>
                            </button>

                        </div>

                        <div className="st-modal-body">

                            {detailLoading ? (

                                <div className="db-loading">
                                    Đang tải thông tin...
                                </div>

                            ) : detailError ? (

                                <div className="db-error">
                                    {detailError}
                                </div>

                            ) : selectedEvent && (

                                <>

                                    <div className="st-event-heading">

                                        <h3>{selectedEvent.title}</h3>

                                        <span
                                            className={`st-status ${
                                                getEventStatus(
                                                    selectedEvent
                                                ).color
                                            }`}
                                        >
                                            {
                                                getEventStatus(
                                                    selectedEvent
                                                ).label
                                            }
                                        </span>

                                    </div>

                                    <div className="st-event-info">

                                        <div>

                                            <span>Người tổ chức</span>

                                            <strong>
                                                {selectedEvent.organizer_name}
                                            </strong>

                                        </div>

                                        <div>

                                            <span>Địa điểm</span>

                                            <strong>
                                                {selectedEvent.location}
                                            </strong>

                                        </div>

                                        <div>

                                            <span>Thời gian bắt đầu</span>

                                            <strong>
                                                {formatDate(
                                                    selectedEvent.start_time
                                                )}
                                            </strong>

                                        </div>

                                        <div>

                                            <span>Thời gian kết thúc</span>

                                            <strong>
                                                {formatDate(
                                                    selectedEvent.end_time
                                                )}
                                            </strong>

                                        </div>

                                    </div>

                                    <div className="st-detail-grid">

                                        <StatCard
                                            title="Số lượng tối đa"
                                            value={formatNumber(
                                                selectedEvent.max_participants
                                            )}
                                            icon="bi-people"
                                            color="purple"
                                        />

                                        <StatCard
                                            title="Lượt đăng ký"
                                            value={formatNumber(
                                                selectedEvent.total_registered
                                            )}
                                            icon="bi-clipboard-check"
                                            color="blue"
                                        />

                                        <StatCard
                                            title="Đã điểm danh"
                                            value={formatNumber(
                                                selectedEvent.total_checked_in
                                            )}
                                            icon="bi-person-check"
                                            color="green"
                                        />

                                        <StatCard
                                            title="Chưa điểm danh"
                                            value={formatNumber(
                                                selectedEvent.total_not_checked_in
                                            )}
                                            icon="bi-person-dash"
                                            color="orange"
                                        />

                                    </div>

                                    {/* TỶ LỆ ĐIỂM DANH */}

                                    <div className="st-detail-section">

                                        <h3>Tỷ lệ điểm danh</h3>

                                        <div className="db-progress-heading">

                                            <span>

                                                {formatNumber(
                                                    selectedEvent.total_checked_in
                                                )}

                                                {" / "}

                                                {formatNumber(
                                                    selectedEvent.total_registered
                                                )}

                                                {" "}lượt đăng ký

                                            </span>

                                            <strong>

                                                {formatNumber(
                                                    selectedEvent.checkin_rate
                                                )}%

                                            </strong>

                                        </div>

                                        <div className="db-progress-track">

                                            <div
                                                className="db-progress-fill"
                                                style={{
                                                    width: `${Math.min(
                                                        100,
                                                        Math.max(
                                                            0,
                                                            Number(
                                                                selectedEvent.checkin_rate || 0
                                                            )
                                                        )
                                                    )}%`
                                                }}
                                            />

                                        </div>

                                    </div>

                                    {/* HÌNH THỨC ĐIỂM DANH */}

                                    <div className="st-detail-section">

                                        <h3>Hình thức điểm danh</h3>

                                        <div className="st-event-info">

                                            <div>

                                                <span>QR Code</span>

                                                <strong className="st-blue">

                                                    {formatNumber(
                                                        selectedEvent.total_qr
                                                    )}

                                                </strong>

                                            </div>

                                            <div>

                                                <span>Thủ công</span>

                                                <strong className="st-green">

                                                    {formatNumber(
                                                        selectedEvent.total_manual
                                                    )}

                                                </strong>

                                            </div>

                                        </div>

                                    </div>

                                    {/* ĐÁNH GIÁ SỰ KIỆN */}

                                    <div className="st-detail-section">

                                        <h3>Đánh giá sự kiện</h3>

                                        <div className="st-rating-box">

                                            <i className="bi bi-star-fill"></i>

                                            <div>

                                                <h2>

                                                    {Number(
                                                        selectedEvent.total_reviews
                                                    ) > 0
                                                        ? formatNumber(
                                                            selectedEvent.average_rating
                                                        ) + " / 5"
                                                        : "Chưa có đánh giá"}

                                                </h2>

                                                <span>

                                                    {formatNumber(
                                                        selectedEvent.total_reviews
                                                    )}

                                                    {" "}lượt đánh giá

                                                </span>

                                            </div>

                                        </div>

                                    </div>

                                </>

                            )}

                        </div>

                        <div className="st-modal-footer">

                            <button
                                className="st-secondary-btn"
                                onClick={handleCloseDetail}
                            >
                                Đóng
                            </button>

                        </div>

                    </div>

                </div>

            )}


        </MainLayout>

    );
}

export default Statistics;