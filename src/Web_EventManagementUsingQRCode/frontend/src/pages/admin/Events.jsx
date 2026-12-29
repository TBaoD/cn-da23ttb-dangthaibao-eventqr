import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";


import { logout } from "../../services/authService.js";
import MainLayout from "../../layouts/MainLayout.jsx";

import {
    getAllEvents,
    createEvent,
    updateEvent,
    updateEventStatus,
    deleteEvent
} from "../../services/eventService.js";

import "../../styles/Dashboard.css";
import "../../styles/Events.css";

// ==========================================
// FORM MẶC ĐỊNH
// ==========================================

const emptyForm = {
    title: "",
    description: "",
    location: "",
    start_time: "",
    end_time: "",
    registration_deadline: "",
    max_participants: "",
    image_url: "",
    status: "draft"
};

// ==========================================
// TRẠNG THÁI SỰ KIỆN
// ==========================================

const statusLabels = {
    draft: "Bản nháp",
    published: "Đã công bố",
    cancelled: "Đã hủy",
    completed: "Đã hoàn thành"
};

// ==========================================
// XỬ LÝ THỜI GIAN
// ==========================================

function parseEventDate(value) {
    if (!value) return null;

    let text = String(value).replace(" ", "T");

    if (!/(Z|[+-]\d{2}:\d{2})$/i.test(text)) {
        text += "+07:00";
    }

    const date = new Date(text);

    return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(value) {
    const date = parseEventDate(value);

    if (!date) return "—";

    return date.toLocaleString("vi-VN", {
        timeZone: "Asia/Ho_Chi_Minh",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
    });
}

function toInputDate(value) {
    const date = parseEventDate(value);

    if (!date) return "";

    return new Date(
        date.getTime() + 7 * 60 * 60 * 1000
    ).toISOString().slice(0, 19);
}

function getEventStatus(event) {
    if (event.status === "draft") {
        return {
            label: "Bản nháp",
            className: "draft"
        };
    }

    if (event.status === "cancelled") {
        return {
            label: "Đã hủy",
            className: "cancelled"
        };
    }

    if (event.status === "completed") {
        return {
            label: "Đã hoàn thành",
            className: "finished"
        };
    }

    if (event.status === "published") {
        const now = Date.now();
        const start = parseEventDate(event.start_time)?.getTime();
        const end = parseEventDate(event.end_time)?.getTime();

        if (now < start) {
            return {
                label: "Sắp diễn ra",
                className: "upcoming"
            };
        }

        if (now >= end) {
            return {
                label: "Đã kết thúc",
                className: "finished"
            };
        }

        if (now >= start && now < end) {
            return {
                label: "Đang diễn ra",
                className: "active"
            };
        }
    }

    return {
        label: statusLabels[event.status] || "Không xác định",
        className: "upcoming"
    };
}

// ==========================================
// COMPONENT EVENTS
// ==========================================

function Events() {

    const navigate = useNavigate();

    const role = localStorage.getItem("userRole");
    const isAdmin = role === "admin";

    // Danh sách sự kiện
    const [events, setEvents] = useState([]);

    // Tìm kiếm và lọc
    const [keyword, setKeyword] = useState("");
    const [statusFilter, setStatusFilter] = useState("");

    // Form thêm và sửa
    const [showModal, setShowModal] = useState(false);
    const [editingEvent, setEditingEvent] = useState(null);
    const [formData, setFormData] = useState({ ...emptyForm });

    // Xem chi tiết
    const [selectedEvent, setSelectedEvent] = useState(null);

    // Trạng thái xử lý
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [reloadKey, setReloadKey] = useState(0);

    // Thông báo
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [formError, setFormError] = useState("");

    // ==========================================
    // LẤY DỮ LIỆU TỪ BACKEND
    // ==========================================

    useEffect(() => {
        let active = true;

        setLoading(true);
        setError("");

        const timer = setTimeout(async () => {
            try {
                const result = await getAllEvents({
                    search: keyword.trim(),
                    status: statusFilter
                });

                if (!active) return;

                setEvents(
                    Array.isArray(result.data)
                        ? result.data
                        : []
                );

            } catch (error) {
                if (!active) return;

                setError(error.message);
                setEvents([]);

            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }, 300);

        return () => {
            active = false;
            clearTimeout(timer);
        };

    }, [keyword, statusFilter, reloadKey]);

    // Tải lại danh sách
    const refreshEvents = () => {
        setReloadKey(previous => previous + 1);
    };

    // ==========================================
    // ĐĂNG XUẤT
    // ==========================================

    const handleLogout = () => {
        logout();
        navigate("/login", { replace: true });
    };

    // ==========================================
    // MỞ FORM TẠO SỰ KIỆN
    // ==========================================

    const handleAdd = () => {
        setEditingEvent(null);
        setFormData({ ...emptyForm });
        setFormError("");
        setError("");
        setNotice("");
        setShowModal(true);
    };

    // ==========================================
    // MỞ FORM CHỈNH SỬA
    // ==========================================

    const handleEdit = (event) => {
        setEditingEvent(event);

        setFormData({
            title: event.title || "",
            description: event.description || "",
            location: event.location || "",
            start_time: toInputDate(event.start_time),
            end_time: toInputDate(event.end_time),
            registration_deadline: toInputDate(
                event.registration_deadline
            ),
            max_participants: event.max_participants,
            image_url: event.image_url || "",
            status: event.status
        });

        setFormError("");
        setError("");
        setNotice("");
        setShowModal(true);
    };

    // ==========================================
    // ĐÓNG FORM
    // ==========================================

    const handleCloseModal = () => {
        if (saving) return;

        setShowModal(false);
        setEditingEvent(null);
        setFormData({ ...emptyForm });
        setFormError("");
    };

    // ==========================================
    // THAY ĐỔI DỮ LIỆU FORM
    // ==========================================

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData(previous => ({
            ...previous,
            [name]: value
        }));
    };

    // ==========================================
    // THÊM HOẶC CẬP NHẬT SỰ KIỆN
    // ==========================================

    const handleSubmit = async (e) => {
        e?.preventDefault?.();

        if (saving) return;

        setFormError("");

        const title = formData.title.trim();
        const location = formData.location.trim();

        const start = parseEventDate(formData.start_time);
        const end = parseEventDate(formData.end_time);

        const deadline = parseEventDate(
            formData.registration_deadline
        );

        const maxParticipants = Number(
            formData.max_participants
        );

        // Kiểm tra tên
        if (!title) {
            setFormError("Tên sự kiện không được để trống.");
            return;
        }

        // Kiểm tra địa điểm
        if (!location) {
            setFormError("Địa điểm không được để trống.");
            return;
        }

        // Kiểm tra thời gian
        if (!start || !end || end <= start) {
            setFormError(
                "Thời gian kết thúc phải sau thời gian bắt đầu."
            );
            return;
        }

        // Sự kiện mới phải ở tương lai
        if (!editingEvent && start.getTime() <= Date.now()) {
            setFormError(
                "Thời gian bắt đầu phải ở tương lai."
            );
            return;
        }

        // Sự kiện chỉnh sửa chưa được kết thúc
        if (end.getTime() <= Date.now()) {
            setFormError(
                "Thời gian kết thúc phải ở tương lai."
            );
            return;
        }

        // Kiểm tra hạn đăng ký
        if (
            formData.registration_deadline &&
            (!deadline || deadline > start)
        ) {
            setFormError(
                "Hạn đăng ký không được sau thời gian bắt đầu."
            );
            return;
        }

        // Kiểm tra số lượng
        if (
            !Number.isInteger(maxParticipants) ||
            maxParticipants <= 0 ||
            maxParticipants > 2147483647
        ) {
            setFormError(
                "Số lượng tối đa phải là số nguyên dương hợp lệ."
            );
            return;
        }

        if (
            editingEvent &&
            maxParticipants < Number(editingEvent.registered_count)
        ) {
            setFormError(
                "Số lượng tối đa không được thấp hơn số người đã đăng ký."
            );
            return;
        }

        const eventData = {
            title,
            description: formData.description.trim(),
            location,
            start_time: formData.start_time,
            end_time: formData.end_time,
            registration_deadline:
                formData.registration_deadline || null,
            max_participants: maxParticipants,
            image_url: formData.image_url.trim() || null
        };

        setSaving(true);

        try {
            let result;

            if (editingEvent) {
                result = await updateEvent(
                    editingEvent.event_id,
                    eventData
                );
            } else {
                result = await createEvent({
                    ...eventData,
                    status: formData.status
                });
            }

            setNotice(
                result.message ||
                "Lưu sự kiện thành công."
            );

            setShowModal(false);
            setEditingEvent(null);
            setFormData({ ...emptyForm });

            refreshEvents();

        } catch (error) {
            setFormError(error.message);

        } finally {
            setSaving(false);
        }
    };

    // ==========================================
    // XÓA SỰ KIỆN
    // ==========================================

    const handleDelete = async (event) => {
        if (saving) return;

        if (event.status !== "draft") {
            setError(
                "Chỉ được xóa sự kiện ở trạng thái bản nháp."
            );
            return;
        }

        const confirmed = window.confirm(
            `Bạn có chắc chắn muốn xóa sự kiện "${event.title}" không?`
        );

        if (!confirmed) return;

        setSaving(true);
        setError("");
        setNotice("");

        try {
            const result = await deleteEvent(
                event.event_id
            );

            setNotice(
                result.message || "Xóa sự kiện thành công."
            );

            refreshEvents();

        } catch (error) {
            setError(error.message);

        } finally {
            setSaving(false);
        }
    };

    // ==========================================
    // THAY ĐỔI TRẠNG THÁI
    // ==========================================

    const handleStatusChange = async (event, status) => {
        if (saving) return;

        const confirmed = window.confirm(
            `Bạn có muốn chuyển sự kiện "${event.title}" sang trạng thái "${statusLabels[status]}" không?`
        );

        if (!confirmed) return;

        setSaving(true);
        setError("");
        setNotice("");

        try {
            const result = await updateEventStatus(
                event.event_id,
                status
            );

            setNotice(
                result.message ||
                "Cập nhật trạng thái thành công."
            );

            refreshEvents();

        } catch (error) {
            setError(error.message);

        } finally {
            setSaving(false);
        }
    };

    // ==========================================
    // GIAO DIỆN
    // ==========================================

    return (
        <MainLayout
            role={role}
            onLogout={handleLogout}
        >
            <div className="dashboard-container ev-content">

                <div className="ev-page-heading">

                    <div>

                        <h1>Quản lý sự kiện</h1>

                        <p>
                            Tạo, quản lý và theo dõi các sự kiện
                            trên hệ thống EventQR.
                        </p>

                    </div>
                </div>

                    {/* TOOLBAR */}
                    <div className="events-toolbar">

                        <h2>
                            <i className="bi bi-calendar-event"></i>
                                Danh sách sự kiện
                        </h2>
                             <div className="events-actions">

                            {/* TÌM KIẾM */}
                            <div className="events-search">
                                <i className="bi bi-search"></i>

                                <input
                                    type="text"
                                    placeholder="Tìm kiếm sự kiện..."
                                    value={keyword}
                                    onChange={(e) =>
                                        setKeyword(e.target.value)
                                    }
                                />
                            </div>

                            {/* LỌC TRẠNG THÁI */}
                            <select
                                className="events-filter"
                                value={statusFilter}
                                onChange={(e) =>
                                    setStatusFilter(e.target.value)
                                }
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

                            {/* TẢI LẠI */}
                            <button
                                className="btn-refresh-event"
                                onClick={refreshEvents}
                                disabled={loading || saving}
                                title="Tải lại danh sách"
                            >
                                <i className="bi bi-arrow-clockwise"></i>
                            </button>

                            {/* TẠO SỰ KIỆN */}
                            <button
                                className="btn-create-event"
                                onClick={handleAdd}
                                disabled={saving}
                            >
                                <i className="bi bi-plus-lg"></i>
                                Tạo sự kiện
                            </button>

                        </div>
                    </div>

                    {/* THÔNG BÁO */}
                    {error && (
                        <div className="events-message events-error" role="alert">
                            <i className="bi bi-exclamation-circle"></i>
                            {error}
                        </div>
                    )}

                    {notice && (
                        <div className="events-message events-success" role="status">
                            <i className="bi bi-check-circle"></i>
                            {notice}
                        </div>
                    )}

                    {/* TỔNG SỐ SỰ KIỆN */}
                    <div className="events-summary">
                        <span>
                            {isAdmin
                                ? "Danh sách sự kiện hệ thống"
                                : "Sự kiện do bạn tổ chức"}
                        </span>

                        <strong>
                            {loading ? "Đang tải..." : `${events.length} sự kiện`}
                        </strong>
                    </div>

                    {/* DANH SÁCH SỰ KIỆN */}
                    <div className="events-table-container">

                        <table className="events-table">

                            <thead>
                                <tr>
                                    <th>Tên sự kiện</th>

                                    {isAdmin && (
                                        <th>Người tổ chức</th>
                                    )}

                                    <th>Địa điểm</th>
                                    <th>Ngày bắt đầu</th>
                                    <th>Ngày kết thúc</th>
                                    <th>Đăng ký</th>
                                    <th>Điểm danh</th>
                                    <th>Trạng thái</th>
                                    <th>Thao tác</th>
                                </tr>
                            </thead>

                            <tbody>

                                {loading ? (
                                    <tr>
                                        <td
                                            colSpan={isAdmin ? 9 : 8}
                                            className="no-events"
                                        >
                                            <i className="bi bi-arrow-repeat"></i>
                                            <p>Đang tải dữ liệu...</p>
                                        </td>
                                    </tr>

                                ) : error && events.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={isAdmin ? 9 : 8}
                                            className="no-events"
                                        >
                                            <p>Không thể tải danh sách sự kiện.</p>
                                        </td>
                                    </tr>

                                ) : events.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={isAdmin ? 9 : 8}
                                            className="no-events"
                                        >
                                            <i className="bi bi-calendar-x"></i>
                                            <p>Không tìm thấy sự kiện nào</p>
                                        </td>
                                    </tr>

                                ) : (
                                    events.map((event) => {

                                        const displayStatus =
                                            getEventStatus(event);

                                        const canEdit =
                                            event.status === "draft" ||
                                            event.status === "published";

                                        const canComplete =
                                            event.status === "published" &&
                                            parseEventDate(event.end_time) !== null &&
                                            parseEventDate(event.end_time).getTime()
                                                <= Date.now();

                                        return (
                                            <tr key={event.event_id}>

                                                <td className="event-title">
                                                    <i className="bi bi-calendar2-event"></i>
                                                    {event.title}
                                                </td>

                                                {isAdmin && (
                                                    <td>
                                                        {event.organizer_name}
                                                    </td>
                                                )}

                                                <td>{event.location}</td>

                                                <td>
                                                    {formatDate(event.start_time)}
                                                </td>

                                                <td>
                                                    {formatDate(event.end_time)}
                                                </td>

                                                <td>
                                                    <strong className="event-count">
                                                        {event.registered_count ?? 0}
                                                    </strong>
                                                    {" / "}
                                                    {event.max_participants}
                                                </td>

                                                <td>
                                                    <strong className="event-checkin-count">
                                                        {event.checkin_count ?? 0}
                                                    </strong>
                                                </td>

                                                <td>
                                                    <span
                                                        className={`event-status ${displayStatus.className}`}
                                                        title={statusLabels[event.status]}
                                                    >
                                                        {displayStatus.label}
                                                    </span>
                                                </td>

                                                {/* THAO TÁC */}
                                                <td className="event-actions">

                                                    <button
                                                        className="btn-view"
                                                        onClick={() =>
                                                            setSelectedEvent(event)
                                                        }
                                                    >
                                                        <i className="bi bi-eye"></i>
                                                        Xem
                                                    </button>

                                                    {canEdit && (
                                                        <button
                                                            className="btn-edit"
                                                            disabled={saving}
                                                            onClick={() =>
                                                                handleEdit(event)
                                                            }
                                                        >
                                                            <i className="bi bi-pencil-square"></i>
                                                            Sửa
                                                        </button>
                                                    )}

                                                    {event.status === "draft" && (
                                                        <>
                                                            <button
                                                                className="btn-publish"
                                                                disabled={saving}
                                                                onClick={() =>
                                                                    handleStatusChange(
                                                                        event,
                                                                        "published"
                                                                    )
                                                                }
                                                            >
                                                                <i className="bi bi-megaphone"></i>
                                                                Công bố
                                                            </button>

                                                            <button
                                                                className="btn-delete"
                                                                disabled={saving}
                                                                onClick={() =>
                                                                    handleDelete(event)
                                                                }
                                                            >
                                                                <i className="bi bi-trash"></i>
                                                                Xóa
                                                            </button>
                                                        </>
                                                    )}

                                                    {canEdit && (
                                                        <button
                                                            className="btn-cancel-event"
                                                            disabled={saving}
                                                            onClick={() =>
                                                                handleStatusChange(
                                                                    event,
                                                                    "cancelled"
                                                                )
                                                            }
                                                        >
                                                            <i className="bi bi-x-circle"></i>
                                                            Hủy
                                                        </button>
                                                    )}

                                                    {canComplete && (
                                                        <button
                                                            className="btn-complete"
                                                            disabled={saving}
                                                            onClick={() =>
                                                                handleStatusChange(
                                                                    event,
                                                                    "completed"
                                                                )
                                                            }
                                                        >
                                                            <i className="bi bi-check-circle"></i>
                                                            Hoàn thành
                                                        </button>
                                                    )}

                                                </td>
                                            </tr>
                                        );
                                    })
                                )}

                            </tbody>
                        </table>
                    </div>

                    {/* MODAL THÊM / SỬA SỰ KIỆN */}
                    {showModal && (
                        <div className="edit-modal-overlay">

                            <div
                                className="edit-modal event-form-modal"
                                role="dialog"
                                aria-modal="true"
                                aria-labelledby="event-form-title"
                            >

                                <div className="edit-modal-header">

                                    <h3 id="event-form-title">
                                        <i className={`bi ${
                                            editingEvent
                                                ? "bi-pencil-square"
                                                : "bi-calendar-plus"
                                        }`}></i>

                                        {editingEvent
                                            ? "Chỉnh sửa sự kiện"
                                            : "Tạo sự kiện mới"}
                                    </h3>

                                    <button
                                        type="button"
                                        className="modal-close"
                                        aria-label="Đóng"
                                        disabled={saving}
                                        onClick={handleCloseModal}
                                    >
                                        <i className="bi bi-x-lg"></i>
                                    </button>

                                </div>

                                {formError && (
                                    <div className="events-message events-error" role="alert">
                                        {formError}
                                    </div>
                                )}

                                <form onSubmit={handleSubmit} noValidate>

                                    <fieldset disabled={saving} className="event-form-fields">

                                        {/* TÊN SỰ KIỆN */}
                                        <div className="edit-form-group">
                                            <label htmlFor="event-title">
                                                Tên sự kiện *
                                            </label>

                                            <input
                                                id="event-title"
                                                type="text"
                                                name="title"
                                                value={formData.title}
                                                onChange={handleChange}
                                                maxLength={200}
                                                placeholder="Nhập tên sự kiện"
                                                required
                                            />
                                        </div>

                                        {/* ĐỊA ĐIỂM */}
                                        <div className="edit-form-group">
                                            <label htmlFor="event-location">
                                                Địa điểm *
                                            </label>

                                            <input
                                                id="event-location"
                                                type="text"
                                                name="location"
                                                value={formData.location}
                                                onChange={handleChange}
                                                maxLength={255}
                                                placeholder="Nhập địa điểm tổ chức"
                                                required
                                            />
                                        </div>

                                        {/* MÔ TẢ */}
                                        <div className="edit-form-group">
                                            <label htmlFor="event-description">
                                                Mô tả sự kiện
                                            </label>

                                            <textarea
                                                id="event-description"
                                                name="description"
                                                rows={4}
                                                maxLength={10000}
                                                value={formData.description}
                                                onChange={handleChange}
                                                placeholder="Nhập nội dung chương trình..."
                                            />
                                        </div>

                                        {/* THỜI GIAN */}
                                        <div className="event-form-row">

                                            <div className="edit-form-group">
                                                <label htmlFor="event-start">
                                                    Thời gian bắt đầu *
                                                </label>

                                                <input
                                                    id="event-start"
                                                    type="datetime-local"
                                                    name="start_time"
                                                    step="1"
                                                    value={formData.start_time}
                                                    onChange={handleChange}
                                                    required
                                                />
                                            </div>

                                            <div className="edit-form-group">
                                                <label htmlFor="event-end">
                                                    Thời gian kết thúc *
                                                </label>

                                                <input
                                                    id="event-end"
                                                    type="datetime-local"
                                                    name="end_time"
                                                    step="1"
                                                    value={formData.end_time}
                                                    onChange={handleChange}
                                                    required
                                                />
                                            </div>

                                        </div>

                                        <div className="event-form-hint">
                                            Thời gian được tính theo múi giờ Việt Nam (UTC+7).
                                        </div>

                                        <div className="event-form-row">

                                            {/* HẠN ĐĂNG KÝ */}
                                            <div className="edit-form-group">
                                                <label htmlFor="event-deadline">
                                                    Hạn đăng ký
                                                </label>

                                                <input
                                                    id="event-deadline"
                                                    type="datetime-local"
                                                    name="registration_deadline"
                                                    step="1"
                                                    value={formData.registration_deadline}
                                                    onChange={handleChange}
                                                />
                                            </div>

                                            {/* SỐ LƯỢNG */}
                                            <div className="edit-form-group">
                                                <label htmlFor="event-capacity">
                                                    Số lượng tối đa *
                                                </label>

                                                <input
                                                    id="event-capacity"
                                                    type="number"
                                                    name="max_participants"
                                                    min="1"
                                                    max="2147483647"
                                                    step="1"
                                                    value={formData.max_participants}
                                                    onChange={handleChange}
                                                    placeholder="Ví dụ: 100"
                                                    required
                                                />
                                            </div>

                                        </div>

                                        {/* HÌNH ẢNH */}
                                        <div className="edit-form-group">
                                            <label htmlFor="event-image">
                                                Đường dẫn hình ảnh
                                            </label>

                                            <input
                                                id="event-image"
                                                type="url"
                                                name="image_url"
                                                value={formData.image_url}
                                                onChange={handleChange}
                                                maxLength={500}
                                                placeholder="https://..."
                                            />
                                        </div>

                                        {/* TRẠNG THÁI */}
                                        <div className="edit-form-group">
                                            <label htmlFor="event-status">
                                                Trạng thái
                                            </label>

                                            <select
                                                id="event-status"
                                                name="status"
                                                value={formData.status}
                                                onChange={handleChange}
                                                disabled={!!editingEvent}
                                            >
                                                <option value="draft">
                                                    Bản nháp
                                                </option>

                                                <option value="published">
                                                    Đã công bố
                                                </option>
                                            </select>

                                            {editingEvent && (
                                                <small className="event-form-hint">
                                                    Sử dụng các nút thao tác trong danh sách
                                                    để thay đổi trạng thái.
                                                </small>
                                            )}
                                        </div>

                                    </fieldset>

                                    {/* NÚT THAO TÁC */}
                                    <div className="edit-modal-actions">

                                        <button
                                            type="button"
                                            className="btn-cancel"
                                            disabled={saving}
                                            onClick={handleCloseModal}
                                        >
                                            Hủy
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => handleSubmit()}
                                            className="btn-save"
                                            disabled={saving}
                                        >
                                            <i className="bi bi-check-lg"></i>

                                            {saving
                                                ? "Đang lưu..."
                                                : editingEvent
                                                    ? "Lưu thay đổi"
                                                    : "Tạo sự kiện"}
                                        </button>

                                    </div>
                                </form>
                            </div>
                        </div>
                    )}

                    {/* MODAL XEM CHI TIẾT */}
                    {selectedEvent && (
                        <div className="edit-modal-overlay">

                            <div
                                className="edit-modal event-form-modal"
                                role="dialog"
                                aria-modal="true"
                                aria-labelledby="event-detail-title"
                            >

                                <div className="edit-modal-header">
                                    <h3 id="event-detail-title">
                                        <i className="bi bi-info-circle"></i>
                                        Chi tiết sự kiện
                                    </h3>

                                    <button
                                        type="button"
                                        className="modal-close"
                                        aria-label="Đóng"
                                        onClick={() =>
                                            setSelectedEvent(null)
                                        }
                                    >
                                        <i className="bi bi-x-lg"></i>
                                    </button>
                                </div>

                                <div className="event-detail-content">

                                    {selectedEvent.image_url && (
                                        <img
                                            className="event-detail-image"
                                            src={selectedEvent.image_url}
                                            alt={selectedEvent.title}
                                        />
                                    )}

                                    <h2>{selectedEvent.title}</h2>

                                    <div className="event-detail-grid">

                                        <div className="event-detail-item">
                                            <span>Mã sự kiện</span>
                                            <strong>
                                                #{selectedEvent.event_id}
                                            </strong>
                                        </div>

                                        <div className="event-detail-item">
                                            <span>Người tổ chức</span>
                                            <strong>
                                                {selectedEvent.organizer_name}
                                            </strong>
                                        </div>

                                        <div className="event-detail-item">
                                            <span>Địa điểm</span>
                                            <strong>
                                                {selectedEvent.location}
                                            </strong>
                                        </div>

                                        <div className="event-detail-item">
                                            <span>Trạng thái</span>
                                            <strong>
                                                {getEventStatus(selectedEvent).label}
                                            </strong>
                                        </div>

                                        <div className="event-detail-item">
                                            <span>Thời gian bắt đầu</span>
                                            <strong>
                                                {formatDate(selectedEvent.start_time)}
                                            </strong>
                                        </div>

                                        <div className="event-detail-item">
                                            <span>Thời gian kết thúc</span>
                                            <strong>
                                                {formatDate(selectedEvent.end_time)}
                                            </strong>
                                        </div>

                                        <div className="event-detail-item">
                                            <span>Hạn đăng ký</span>
                                            <strong>
                                                {formatDate(
                                                    selectedEvent.registration_deadline
                                                )}
                                            </strong>
                                        </div>

                                        <div className="event-detail-item">
                                            <span>Số lượng tối đa</span>
                                            <strong>
                                                {selectedEvent.max_participants}
                                            </strong>
                                        </div>

                                        <div className="event-detail-item">
                                            <span>Đã đăng ký</span>
                                            <strong>
                                                {selectedEvent.registered_count ?? 0}
                                            </strong>
                                        </div>

                                        <div className="event-detail-item">
                                            <span>Đã điểm danh</span>
                                            <strong>
                                                {selectedEvent.checkin_count ?? 0}
                                            </strong>
                                        </div>

                                        <div className="event-detail-item">
                                            <span>Điểm danh QR</span>
                                            <strong>
                                                {Number(selectedEvent.checkin_enabled) === 1
                                                    ? "Đang bật"
                                                    : "Đang tắt"}
                                            </strong>
                                        </div>

                                    </div>

                                    <div className="event-detail-description">
                                        <h4>Mô tả sự kiện</h4>
                                        <p>
                                            {selectedEvent.description ||
                                                "Chưa có mô tả."}
                                        </p>
                                    </div>

                                </div>

                                <div className="edit-modal-actions">
                                    <button
                                        className="btn-cancel"
                                        onClick={() =>
                                            setSelectedEvent(null)
                                        }
                                    >
                                        Đóng
                                    </button>
                                </div>

                            </div>
                        </div>
                    )}

            </div>
        </MainLayout>
    );
}

export default Events;