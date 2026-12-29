import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";

import MainLayout from "../../layouts/MainLayout.jsx";
import { logout } from "../../services/authService";
import { getAllEvents } from "../../services/eventService";

import {
    openCheckin,
    refreshQRCode,
    closeCheckin,
    getCheckinStatus,
    getEventParticipants,
    manualCheckin
} from "../../services/checkinService";

import "../../styles/Checkin.css";

// ==========================================
// XỬ LÝ THỜI GIAN
// ==========================================

function parseDate(value) {
    if (!value) return null;

    let text = String(value).replace(" ", "T");

    if (!/(Z|[+-]\d{2}:\d{2})$/i.test(text)) {
        text += "+07:00";
    }

    const date = new Date(text);

    return Number.isNaN(date.getTime())
        ? null
        : date;
}

function formatDate(value) {
    const date = parseDate(value);

    if (!date) return "—";

    return date.toLocaleString("vi-VN", {
        timeZone: "Asia/Ho_Chi_Minh"
    });
}

function formatCountdown(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remaining = seconds % 60;

    return (
        String(minutes).padStart(2, "0") +
        ":" +
        String(remaining).padStart(2, "0")
    );
}

// ==========================================
// TRANG ĐIỂM DANH
// ==========================================

function Checkin() {

    const navigate = useNavigate();

    const role = localStorage.getItem("userRole") || "admin";

    // Danh sách sự kiện
    const [events, setEvents] = useState([]);

    const [selectedEvent, setSelectedEvent] =
        useState("");

    // Trạng thái điểm danh
    const [status, setStatus] = useState(null);

    // Danh sách người tham gia
    const [participants, setParticipants] =
        useState([]);

    // Tìm kiếm và lọc
    const [search, setSearch] = useState("");

    const [filter, setFilter] = useState("");

    // Mã QR
    const [qrImage, setQrImage] = useState("");

    const [qrExpiresAt, setQrExpiresAt] =
        useState(null);

    const [countdown, setCountdown] = useState(0);

    // Trạng thái giao diện
    const [loading, setLoading] = useState(false);

    const [processing, setProcessing] =
        useState(false);

    const [error, setError] = useState("");

    const [success, setSuccess] = useState("");

    // Modal điểm danh thủ công
    const [selectedParticipant, setSelectedParticipant] =
        useState(null);

    const [note, setNote] = useState("");

    // Yêu cầu tải lại dữ liệu
    const [reloadKey, setReloadKey] = useState(0);

    // Ngăn kết quả cũ ghi đè dữ liệu mới
    const requestVersion = useRef(0);

    const actionLock = useRef(false);

    // ======================================
    // ĐĂNG XUẤT
    // ======================================

    function handleLogout() {
        logout();
        navigate("/login", { replace: true });
    }

    // ======================================
    // LẤY DANH SÁCH SỰ KIỆN
    // ======================================

    useEffect(() => {

        let active = true;

        async function loadEvents() {
            try {
                const response = await getAllEvents();

                if (!active) return;

                const data = response.data || [];

                const availableEvents = data.filter(
                    event =>
                        event.status === "published" ||
                        event.status === "completed"
                );

                setEvents(availableEvents);

                setSelectedEvent(previous =>
                    previous ||
                    String(
                        availableEvents[0]?.event_id || ""
                    )
                );

            } catch (err) {
                if (active) {
                    setError(err.message);
                }
            }
        }

        loadEvents();

        return () => {
            active = false;
        };

    }, []);

    // ======================================
    // TẢI DỮ LIỆU ĐIỂM DANH
    // TỰ ĐỘNG CẬP NHẬT MỖI 5 GIÂY
    // ======================================

    useEffect(() => {

        if (!selectedEvent) return;

        let active = true;
        let fetching = false;

        const version = ++requestVersion.current;

        async function loadCheckinData(
            showLoading = false
        ) {

            if (fetching || actionLock.current) return;

            fetching = true;

            try {
                if (showLoading) {
                    setLoading(true);
                }

                const [
                    statusResponse,
                    participantsResponse
                ] = await Promise.all([

                    getCheckinStatus(selectedEvent),

                    getEventParticipants(
                        selectedEvent,
                        {
                            search: search.trim(),
                            checked_in: filter
                        }
                    )
                ]);

                if (
                    !active ||
                    version !== requestVersion.current
                ) {
                    return;
                }

                const currentStatus =
                    statusResponse.data;

                setStatus(currentStatus);

                setParticipants(
                    participantsResponse.data || []
                );

                setError("");

                // Xóa QR khi đã đóng hoặc hết hiệu lực
                if (!currentStatus.qr_valid) {
                    setQrImage("");
                    setQrExpiresAt(null);
                } else {
                    // Xóa QR cũ nếu phiên QR đã thay đổi
                    setQrExpiresAt(previous => {
                        const oldTime =
                            parseDate(previous)?.getTime();

                        const newTime =
                            parseDate(
                                currentStatus.expires_at
                            )?.getTime();

                        if (
                            previous &&
                            oldTime !== newTime
                        ) {
                            setQrImage("");
                            return null;
                        }

                        return previous;
                    });
                }

            } catch (err) {
                if (
                    active &&
                    version === requestVersion.current
                ) {
                    setError(err.message);
                }

            } finally {
                fetching = false;

                if (active) {
                    setLoading(false);
                }
            }
        }

        // Chờ người dùng nhập tìm kiếm
        const timeout = setTimeout(() => {
            loadCheckinData(true);
        }, 300);

        // Tự động tải lại
        const interval = setInterval(() => {
            loadCheckinData(false);
        }, 5000);

        return () => {
            active = false;
            clearTimeout(timeout);
            clearInterval(interval);
        };

    }, [
        selectedEvent,
        search,
        filter,
        reloadKey
    ]);

    // ======================================
    // ĐẾM NGƯỢC THỜI HẠN QR
    // ======================================

    useEffect(() => {

        if (!qrExpiresAt) {
            setCountdown(0);
            return;
        }

        function updateCountdown() {

            const expires = parseDate(qrExpiresAt);

            if (!expires) {
                setCountdown(0);
                return;
            }

            const seconds = Math.max(
                0,
                Math.ceil(
                    (expires.getTime() - Date.now()) / 1000
                )
            );

            setCountdown(seconds);
        }

        updateCountdown();

        const interval = setInterval(
            updateCountdown,
            1000
        );

        return () => clearInterval(interval);

    }, [qrExpiresAt]);

    // ======================================
    // CHỌN SỰ KIỆN
    // ======================================

    function handleSelectEvent(event) {

        requestVersion.current++;

        setSelectedEvent(event.target.value);

        setStatus(null);
        setParticipants([]);

        setQrImage("");
        setQrExpiresAt(null);
        setCountdown(0);

        setSearch("");
        setFilter("");

        setError("");
        setSuccess("");
    }

    // ======================================
    // XỬ LÝ THAO TÁC API
    // ======================================

    async function runAction(action) {

        if (actionLock.current) return;

        actionLock.current = true;
        requestVersion.current++;

        setProcessing(true);
        setError("");
        setSuccess("");

        try {
            await action();

        } catch (err) {
            setError(err.message);

        } finally {
            actionLock.current = false;
            setProcessing(false);

            setReloadKey(previous => previous + 1);
        }
    }

    // ======================================
    // MỞ ĐIỂM DANH
    // ======================================

    async function handleOpenCheckin() {

        if (!selectedEvent) return;

        await runAction(async () => {

            const response =
                await openCheckin(selectedEvent);

            setQrImage(response.data.qr_image);

            setQrExpiresAt(
                response.data.expires_at
            );

            setSuccess(
                "Mở điểm danh thành công."
            );
        });
    }

    // ======================================
    // LÀM MỚI MÃ QR
    // ======================================

    async function handleRefreshQR() {

        if (!selectedEvent) return;

        await runAction(async () => {

            const response =
                await refreshQRCode(selectedEvent);

            setQrImage(response.data.qr_image);

            setQrExpiresAt(
                response.data.expires_at
            );

            setSuccess(
                "Làm mới mã QR thành công."
            );
        });
    }

    // ======================================
    // ĐÓNG ĐIỂM DANH
    // ======================================

    async function handleCloseCheckin() {

        if (!selectedEvent) return;

        const confirmed = window.confirm(
            "Bạn có chắc muốn đóng điểm danh?"
        );

        if (!confirmed) return;

        await runAction(async () => {

            await closeCheckin(selectedEvent);

            setQrImage("");
            setQrExpiresAt(null);
            setCountdown(0);

            setSuccess(
                "Đã đóng điểm danh."
            );
        });
    }

    // ======================================
    // MỞ MODAL ĐIỂM DANH THỦ CÔNG
    // ======================================

    function handleOpenManual(participant) {

        setSelectedParticipant(participant);
        setNote("");
    }

    function handleCloseManual() {

        if (processing) return;

        setSelectedParticipant(null);
        setNote("");
    }

    // ======================================
    // ĐIỂM DANH THỦ CÔNG
    // ======================================

    async function handleManualCheckin(event) {

        event.preventDefault();

        if (!selectedParticipant) return;

        await runAction(async () => {

            await manualCheckin(
                selectedParticipant.registration_id,
                note
            );

            setSuccess(
                `Đã điểm danh cho ${selectedParticipant.full_name}.`
            );

            setSelectedParticipant(null);
            setNote("");
        });
    }

    // ======================================
    // DỮ LIỆU THỐNG KÊ
    // ======================================

    const summary = status?.summary || {};

    const totalRegistered =
        Number(summary.total_registered || 0);

    const totalCheckedIn =
        Number(summary.total_checked_in || 0);

    const totalNotCheckedIn =
        Number(summary.total_not_checked_in || 0);

    const totalQR =
        Number(summary.total_qr || 0);

    const totalManual =
        Number(summary.total_manual || 0);

    const percentage = totalRegistered > 0
        ? Math.round(
            totalCheckedIn / totalRegistered * 100
        )
        : 0;

    const isRunning =
        Boolean(status?.is_running);

    const isEnabled =
        Boolean(status?.checkin_enabled);

    const canManualCheckin =
        isRunning && isEnabled && !processing;

    // ======================================
    // GIAO DIỆN
    // ======================================

    return (
        <MainLayout
            role={role}
            onLogout={handleLogout}
        >
            <div className="checkin-content">


                    <div className="checkin-page-heading">

                        <div>
                            <h1>Quản lý điểm danh</h1>

                            <p>
                                Điểm danh bằng mã QR và
                                quản lý người tham gia sự kiện.
                            </p>
                        </div>

                        <button
                            className="ck-btn ck-btn-outline"
                            disabled={processing}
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

                    {/* THÔNG BÁO */}

                    {error && (
                        <div className="ck-alert ck-alert-error">
                            {error}

                            <button
                                onClick={() => setError("")}
                            >
                                ×
                            </button>
                        </div>
                    )}

                    {success && (
                        <div className="ck-alert ck-alert-success">
                            {success}

                            <button
                                onClick={() => setSuccess("")}
                            >
                                ×
                            </button>
                        </div>
                    )}

                    {/* CHỌN SỰ KIỆN */}

                    <section className="ck-panel">

                        <label
                            className="ck-label"
                            htmlFor="event-select"
                        >
                            <i className="bi bi-calendar-event"></i>
                            {" "}Chọn sự kiện
                        </label>

                        <select
                            id="event-select"
                            className="ck-select"
                            value={selectedEvent}
                            onChange={handleSelectEvent}
                            disabled={processing}
                        >

                            <option value="">
                                -- Chọn sự kiện --
                            </option>

                            {events.map(event => (

                                <option
                                    key={event.event_id}
                                    value={event.event_id}
                                >
                                    {event.title}
                                    {" - "}
                                    {formatDate(event.start_time)}
                                </option>

                            ))}

                        </select>

                        {status && (

                            <div className="ck-event-info">

                                <span>
                                    Bắt đầu:
                                    {" "}
                                    {formatDate(status.start_time)}
                                </span>

                                <span>
                                    Kết thúc:
                                    {" "}
                                    {formatDate(status.end_time)}
                                </span>

                                <span
                                    className={
                                        isRunning
                                            ? "ck-badge ck-badge-green"
                                            : "ck-badge ck-badge-gray"
                                    }
                                >
                                    {isRunning
                                        ? "Đang diễn ra"
                                        : "Không diễn ra"}
                                </span>

                            </div>

                        )}

                    </section>

                    {selectedEvent ? (

                        <>

                            {/* THỐNG KÊ */}

                            <div className="ck-stat-grid">

                                <div className="ck-stat-card">

                                    <div className="ck-stat-icon blue">
                                        <i className="bi bi-people-fill"></i>
                                    </div>

                                    <div>
                                        <p>Đã đăng ký</p>
                                        <h2>{totalRegistered}</h2>
                                    </div>

                                </div>

                                <div className="ck-stat-card">

                                    <div className="ck-stat-icon green">
                                        <i className="bi bi-person-check-fill"></i>
                                    </div>

                                    <div>
                                        <p>Đã điểm danh</p>
                                        <h2>{totalCheckedIn}</h2>
                                    </div>

                                </div>

                                <div className="ck-stat-card">

                                    <div className="ck-stat-icon orange">
                                        <i className="bi bi-person-dash-fill"></i>
                                    </div>

                                    <div>
                                        <p>Chưa điểm danh</p>
                                        <h2>{totalNotCheckedIn}</h2>
                                    </div>

                                </div>

                                <div className="ck-stat-card">

                                    <div className="ck-stat-icon purple">
                                        <i className="bi bi-pie-chart-fill"></i>
                                    </div>

                                    <div>
                                        <p>Tỷ lệ điểm danh</p>
                                        <h2>{percentage}%</h2>
                                    </div>

                                </div>

                            </div>

                            {/* KHU VỰC QR */}

                            <section className="ck-panel ck-qr-panel">

                                <h2>
                                    <i className="bi bi-qr-code"></i>
                                    {" "}Mã QR điểm danh
                                </h2>

                                <span
                                    className={
                                        isEnabled && isRunning
                                            ? "ck-badge ck-badge-green"
                                            : "ck-badge ck-badge-gray"
                                    }
                                >
                                    {isEnabled && isRunning
                                        ? "Đang mở điểm danh"
                                        : "Đang đóng điểm danh"}
                                </span>

                                {qrImage &&
                                countdown > 0 &&
                                isRunning ? (

                                    <>

                                        <div className="ck-qr-image">

                                            <img
                                                src={qrImage}
                                                alt="Mã QR điểm danh sự kiện"
                                            />

                                        </div>

                                        <p className="ck-qr-description">
                                            Sử dụng EventQR Android
                                            để quét mã và điểm danh.
                                        </p>

                                        <div className="ck-countdown">

                                            <span>
                                                Mã QR hết hạn sau
                                            </span>

                                            <strong>
                                                {formatCountdown(
                                                    countdown
                                                )}
                                            </strong>

                                        </div>

                                    </>

                                ) : (

                                    <div className="ck-qr-placeholder">

                                        <i className="bi bi-qr-code-scan"></i>

                                        <p>
                                            {!isRunning
                                                ? "Sự kiện chưa bắt đầu hoặc đã kết thúc."
                                                : isEnabled
                                                    ? "Hãy làm mới để hiển thị mã QR."
                                                    : "Chưa tạo mã QR điểm danh."}
                                        </p>

                                    </div>

                                )}

                                <div className="ck-qr-actions">

                                    {!isEnabled ? (

                                        <button
                                            className="ck-btn ck-btn-primary"
                                            onClick={handleOpenCheckin}
                                            disabled={
                                                !isRunning ||
                                                processing
                                            }
                                        >
                                            <i className="bi bi-qr-code"></i>
                                            Mở điểm danh
                                        </button>

                                    ) : (

                                        <>

                                            <button
                                                className="ck-btn ck-btn-primary"
                                                onClick={handleRefreshQR}
                                                disabled={
                                                    !isRunning ||
                                                    processing
                                                }
                                            >
                                                <i className="bi bi-arrow-repeat"></i>
                                                Làm mới QR
                                            </button>

                                            <button
                                                className="ck-btn ck-btn-danger"
                                                onClick={handleCloseCheckin}
                                                disabled={processing}
                                            >
                                                <i className="bi bi-stop-circle"></i>
                                                Đóng điểm danh
                                            </button>

                                        </>

                                    )}

                                </div>

                                <div className="ck-method-summary">

                                    <span>
                                        <i className="bi bi-qr-code-scan"></i>
                                        {" "}QR Code:
                                        {" "}<strong>{totalQR}</strong>
                                    </span>

                                    <span>
                                        <i className="bi bi-person-check"></i>
                                        {" "}Thủ công:
                                        {" "}<strong>{totalManual}</strong>
                                    </span>

                                </div>

                            </section>

                            {/* DANH SÁCH NGƯỜI THAM GIA */}

                            <section className="ck-panel">

                                <div className="ck-table-heading">

                                    <h2>
                                        Danh sách người tham gia
                                    </h2>

                                    <span className="ck-auto-refresh">
                                        <i className="bi bi-arrow-repeat"></i>
                                        Tự động cập nhật mỗi 5 giây
                                    </span>

                                </div>

                                {/* TÌM KIẾM VÀ LỌC */}

                                <div className="ck-toolbar">

                                    <div className="ck-search">

                                        <i className="bi bi-search"></i>

                                        <input
                                            type="text"
                                            placeholder="Tìm họ tên, email, số điện thoại..."
                                            value={search}
                                            maxLength={200}
                                            onChange={event =>
                                                setSearch(
                                                    event.target.value
                                                )
                                            }
                                        />

                                    </div>

                                    <select
                                        className="ck-select ck-filter"
                                        value={filter}
                                        onChange={event =>
                                            setFilter(
                                                event.target.value
                                            )
                                        }
                                    >

                                        <option value="">
                                            Tất cả trạng thái
                                        </option>

                                        <option value="1">
                                            Đã điểm danh
                                        </option>

                                        <option value="0">
                                            Chưa điểm danh
                                        </option>

                                    </select>

                                </div>

                                {/* BẢNG DỮ LIỆU */}

                                <div className="ck-table-wrapper">

                                    <table className="ck-table">

                                        <thead>
                                            <tr>
                                                <th>STT</th>
                                                <th>Họ và tên</th>
                                                <th>Email</th>
                                                <th>Số điện thoại</th>
                                                <th>Trạng thái</th>
                                                <th>Hình thức</th>
                                                <th>Thời gian điểm danh</th>
                                                <th>Thao tác</th>
                                            </tr>
                                        </thead>

                                        <tbody>

                                            {loading &&
                                            participants.length === 0 ? (

                                                <tr>
                                                    <td
                                                        colSpan="8"
                                                        className="ck-empty"
                                                    >
                                                        Đang tải dữ liệu...
                                                    </td>
                                                </tr>

                                            ) : participants.length === 0 ? (

                                                <tr>
                                                    <td
                                                        colSpan="8"
                                                        className="ck-empty"
                                                    >
                                                        Không tìm thấy người tham gia.
                                                    </td>
                                                </tr>

                                            ) : (

                                                participants.map(
                                                    (participant, index) => (

                                                    <tr
                                                        key={
                                                            participant.registration_id
                                                        }
                                                    >

                                                        <td>
                                                            {index + 1}
                                                        </td>

                                                        <td>
                                                            <strong>
                                                                {participant.full_name}
                                                            </strong>
                                                        </td>

                                                        <td>
                                                            {participant.email}
                                                        </td>

                                                        <td>
                                                            {participant.phone || "—"}
                                                        </td>

                                                        <td>

                                                            <span
                                                                className={
                                                                    Number(
                                                                        participant.is_checked_in
                                                                    ) === 1
                                                                        ? "ck-badge ck-badge-green"
                                                                        : "ck-badge ck-badge-orange"
                                                                }
                                                            >

                                                                {Number(
                                                                    participant.is_checked_in
                                                                ) === 1
                                                                    ? "Đã điểm danh"
                                                                    : "Chưa điểm danh"}

                                                            </span>

                                                        </td>

                                                        <td>

                                                            {participant.checkin_method === "qr"
                                                                ? "QR Code"
                                                                : participant.checkin_method === "manual"
                                                                    ? "Thủ công"
                                                                    : "—"}

                                                        </td>

                                                        <td>

                                                            {formatDate(
                                                                participant.checked_in_at
                                                            )}

                                                        </td>

                                                        <td>

                                                            {Number(
                                                                participant.is_checked_in
                                                            ) === 1 ? (

                                                                <span className="ck-checked">
                                                                    <i className="bi bi-check-circle-fill"></i>
                                                                    {" "}Hoàn thành
                                                                </span>

                                                            ) : (

                                                                <button
                                                                    className="ck-btn ck-btn-small ck-btn-primary"
                                                                    disabled={!canManualCheckin}
                                                                    onClick={() =>
                                                                        handleOpenManual(
                                                                            participant
                                                                        )
                                                                    }
                                                                >
                                                                    Điểm danh
                                                                </button>

                                                            )}

                                                        </td>

                                                    </tr>

                                                ))

                                            )}

                                        </tbody>

                                    </table>

                                </div>

                                <div className="ck-table-footer">
                                    Hiển thị {participants.length}
                                    {" "}người tham gia
                                </div>

                            </section>

                        </>

                    ) : (

                        <div className="ck-panel ck-empty">
                            Vui lòng chọn sự kiện để quản lý điểm danh.
                        </div>

                    )}


                {/* MODAL ĐIỂM DANH THỦ CÔNG */}


            {selectedParticipant && (

                <div className="ck-modal-overlay">

                    <div
                        className="ck-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="manual-title"
                    >

                        <div className="ck-modal-header">

                            <h2 id="manual-title">
                                Điểm danh thủ công
                            </h2>

                            <button
                                type="button"
                                onClick={handleCloseManual}
                                disabled={processing}
                            >
                                ×
                            </button>

                        </div>

                        <form onSubmit={handleManualCheckin}>

                            <div className="ck-modal-body">

                                <p>
                                    Xác nhận điểm danh cho:
                                </p>

                                <div className="ck-person-info">

                                    <strong>
                                        {selectedParticipant.full_name}
                                    </strong>

                                    <span>
                                        {selectedParticipant.email}
                                    </span>

                                    <span>
                                        {selectedParticipant.phone || ""}
                                    </span>

                                </div>

                                <label htmlFor="manual-note">
                                    Ghi chú
                                </label>

                                <textarea
                                    id="manual-note"
                                    rows="4"
                                    maxLength={255}
                                    placeholder="Ví dụ: Sinh viên không quét được mã QR..."
                                    value={note}
                                    onChange={event =>
                                        setNote(event.target.value)
                                    }
                                />

                                <small>
                                    {note.length}/255 ký tự
                                </small>

                                {error && (
                                    <p className="ck-modal-error">
                                        {error}
                                    </p>
                                )}

                            </div>

                            <div className="ck-modal-footer">

                                <button
                                    type="button"
                                    className="ck-btn ck-btn-outline"
                                    onClick={handleCloseManual}
                                    disabled={processing}
                                >
                                    Hủy
                                </button>

                                <button
                                    type="submit"
                                    className="ck-btn ck-btn-primary"
                                    disabled={!canManualCheckin}
                                >
                                    {processing
                                        ? "Đang xử lý..."
                                        : "Xác nhận điểm danh"}
                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}

            </div>
        </MainLayout>
    );
}

export default Checkin;