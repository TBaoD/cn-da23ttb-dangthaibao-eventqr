import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import MainLayout from "../../layouts/MainLayout.jsx";

import {
    getAllUsers,
    createUser,
    updateUser,
    updateStatus,
    updateRole,
    resetPassword,
    deleteUser
} from "../../services/userService.js";

import { getAllRoles } from "../../services/roleService.js";
import { logout } from "../../services/authService.js";

import "../../styles/Dashboard.css";
import "../../styles/Users.css";

// ==========================================
// FORM MẶC ĐỊNH
// ==========================================

const emptyForm = {
    full_name: "",
    email: "",
    phone: "",
    password: "",
    role_id: "",
    status: 1
};

// ==========================================
// HIỂN THỊ TÊN VAI TRÒ
// ==========================================

function getRoleLabel(role) {

    switch (role) {
        case "admin":
            return "Admin";

        case "organizer":
            return "Organizer";

        case "user":
            return "Participant";

        default:
            return role;
    }
}

function Users() {

    const navigate = useNavigate();
    const role = localStorage.getItem("userRole") || "admin";

    const currentUserId = Number(
        localStorage.getItem("userId")
    );

    // ==========================================
    // STATE
    // ==========================================

    const [users, setUsers] = useState([]);
    const [roles, setRoles] = useState([]);

    const [totalUsers, setTotalUsers] = useState(0);

    const [formData, setFormData] = useState({
        ...emptyForm
    });

    const [editingUser, setEditingUser] = useState(null);
    const [showModal, setShowModal] = useState(false);

    const [keyword, setKeyword] = useState("");
    const [roleFilter, setRoleFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState("");

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [formError, setFormError] = useState("");

    const [reloadKey, setReloadKey] = useState(0);

    // ==========================================
    // LẤY DANH SÁCH VAI TRÒ
    // ==========================================

    useEffect(() => {

        let active = true;

        async function loadRoles() {

            try {

                const result = await getAllRoles();

                if (active) {
                    setRoles(result.data || []);
                }

            } catch (error) {

                if (active) {
                    setError(error.message);
                }
            }
        }

        loadRoles();

        return () => {
            active = false;
        };

    }, []);

    // ==========================================
    // LẤY TỔNG SỐ NGƯỜI DÙNG
    // ==========================================

    useEffect(() => {

        let active = true;

        async function loadTotalUsers() {

            try {

                const result = await getAllUsers();

                if (active) {
                    setTotalUsers(result.total);
                }

            } catch (error) {

                if (active) {
                    setError(error.message);
                }
            }
        }

        loadTotalUsers();

        return () => {
            active = false;
        };

    }, [reloadKey]);

    // ==========================================
    // LẤY DANH SÁCH, TÌM KIẾM VÀ LỌC
    // ==========================================

    useEffect(() => {

        let active = true;

        setLoading(true);
        setError("");

        const timer = setTimeout(async () => {

            try {

                const result = await getAllUsers({
                    search: keyword.trim(),
                    role: roleFilter,
                    status: statusFilter
                });

                if (active) {
                    setUsers(result.data || []);
                }

            } catch (error) {

                if (active) {
                    setUsers([]);
                    setError(error.message);
                }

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

    }, [
        keyword,
        roleFilter,
        statusFilter,
        reloadKey
    ]);

    // ==========================================
    // TẢI LẠI DỮ LIỆU
    // ==========================================

    function refreshUsers() {

        setReloadKey((previous) => previous + 1);
    }

    // ==========================================
    // ĐĂNG XUẤT
    // ==========================================

    function handleLogout() {

        logout();

        navigate("/login", {
            replace: true
        });
    }

    // ==========================================
    // THAY ĐỔI DỮ LIỆU FORM
    // ==========================================

    function handleChange(e) {

        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));

        setFormError("");
    }

    // ==========================================
    // MỞ FORM THÊM NGƯỜI DÙNG
    // ==========================================

    function handleAdd() {

        const defaultRole = roles.find(
            (role) => role.role_name === "user"
        );

        setEditingUser(null);

        setFormData({
            ...emptyForm,
            role_id: defaultRole?.role_id || ""
        });

        setFormError("");
        setNotice("");
        setShowModal(true);
    }

    // ==========================================
    // MỞ FORM CHỈNH SỬA
    // ==========================================

    function handleEdit(user) {

        setEditingUser(user);

        setFormData({
            full_name: user.full_name,
            email: user.email,
            phone: user.phone || "",
            password: "",
            role_id: user.role_id,
            status: user.status
        });

        setFormError("");
        setNotice("");
        setShowModal(true);
    }

    // ==========================================
    // ĐÓNG MODAL
    // ==========================================

    function handleCloseModal() {

        if (saving) {
            return;
        }

        setShowModal(false);
        setEditingUser(null);
        setFormData({ ...emptyForm });
        setFormError("");
    }

    // ==========================================
    // THÊM HOẶC CẬP NHẬT NGƯỜI DÙNG
    // ==========================================

    async function handleSubmit(e) {

        e.preventDefault();

        setFormError("");
        setError("");
        setNotice("");

        const fullName = formData.full_name.trim();
        const email = formData.email.trim().toLowerCase();
        const phone = formData.phone.trim();

        const roleId = Number(formData.role_id);
        const status = Number(formData.status);

        const password = formData.password;

        // Kiểm tra họ tên
        if (!fullName || fullName.length > 100) {

            setFormError("Họ tên không hợp lệ.");
            return;
        }

        // Kiểm tra email
        if (
            email.length > 150 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        ) {

            setFormError("Email không hợp lệ.");
            return;
        }

        // Kiểm tra số điện thoại
        if (
            phone &&
            !/^[0-9+\s-]{9,20}$/.test(phone)
        ) {

            setFormError("Số điện thoại không hợp lệ.");
            return;
        }

        // Kiểm tra vai trò
        if (
            !roles.some(
                (role) => Number(role.role_id) === roleId
            )
        ) {

            setFormError("Vui lòng chọn vai trò.");
            return;
        }

        // Kiểm tra mật khẩu
        if (
            (!editingUser || password !== "") &&
            (
                password.length < 8 ||
                new TextEncoder().encode(password).length > 72
            )
        ) {

            setFormError(
                "Mật khẩu phải có ít nhất 8 ký tự và không quá 72 byte."
            );

            return;
        }

        // Không cho Admin tự khóa hoặc hạ quyền
        if (
            editingUser &&
            Number(editingUser.user_id) === currentUserId
        ) {

            if (
                status === 0 ||
                roleId !== Number(editingUser.role_id) ||
                password !== ""
            ) {

                setFormError(
                    "Bạn không thể tự khóa, hạ quyền hoặc đặt lại mật khẩu tại đây."
                );

                return;
            }
        }

        setSaving(true);

        // Theo dõi những thao tác đã thành công
        const completedActions = [];

        try {

            if (editingUser) {

                const userId = editingUser.user_id;

                // 1. Cập nhật thông tin cơ bản
                await updateUser(userId, {
                    full_name: fullName,
                    email,
                    phone
                });

                completedActions.push("Thông tin cá nhân");

                // 2. Cập nhật vai trò nếu có thay đổi
                if (
                    roleId !== Number(editingUser.role_id)
                ) {

                    await updateRole(userId, roleId);

                    completedActions.push("Vai trò");
                }

                // 3. Cập nhật trạng thái nếu có thay đổi
                if (
                    status !== Number(editingUser.status)
                ) {

                    await updateStatus(userId, status);

                    completedActions.push("Trạng thái");
                }

                // 4. Đặt lại mật khẩu nếu được nhập
                if (password !== "") {

                    await resetPassword(userId, password);

                    completedActions.push("Mật khẩu");
                }

                setNotice(
                    "Cập nhật người dùng thành công!"
                );

            } else {

                // Thêm người dùng mới
                await createUser({
                    full_name: fullName,
                    email,
                    phone,
                    password,
                    role_id: roleId,
                    status
                });

                setNotice(
                    "Thêm người dùng thành công!"
                );
            }

            setShowModal(false);
            setEditingUser(null);
            setFormData({ ...emptyForm });

            refreshUsers();

        } catch (error) {

            if (completedActions.length > 0) {

                // Một số API đã thành công trước khi lỗi
                setError(
                    `Đã cập nhật: ${completedActions.join(", ")}. ` +
                    `Các thao tác còn lại gặp lỗi: ${error.message}`
                );

                setShowModal(false);
                setEditingUser(null);
                setFormData({ ...emptyForm });

                refreshUsers();

            } else {

                setFormError(error.message);
            }

        } finally {

            setSaving(false);
        }
    }

    // ==========================================
    // XÓA NGƯỜI DÙNG
    // ==========================================

    async function handleDelete(user) {

        if (saving) {
            return;
        }

        if (Number(user.user_id) === currentUserId) {

            setError(
                "Bạn không thể tự xóa tài khoản của mình."
            );

            return;
        }

        const confirmed = window.confirm(
            `Bạn có chắc chắn muốn xóa người dùng "${user.full_name}" không?`
        );

        if (!confirmed) {
            return;
        }

        setSaving(true);
        setError("");
        setNotice("");

        try {

            await deleteUser(user.user_id);

            setNotice("Xóa người dùng thành công!");

            refreshUsers();

        } catch (error) {

            setError(error.message);

        } finally {

            setSaving(false);
        }
    }

    // ==========================================
    // KIỂM TRA ĐANG SỬA TÀI KHOẢN CỦA MÌNH
    // ==========================================

    const isEditingSelf =
        editingUser &&
        Number(editingUser.user_id) === currentUserId;

    // ==========================================
    // GIAO DIỆN
    // ==========================================
    
return (
        <MainLayout role={role} onLogout={handleLogout}>
            <main className="us-content">

                {/* TIÊU ĐỀ TRANG */}

                <div className="us-page-heading">

                    <div>

                        <h1>Quản lý người dùng</h1>

                        <p>
                            Quản lý tài khoản, phân quyền và
                            trạng thái người dùng trên hệ thống EventQR.
                        </p>

                    </div>

                </div>

            {/* TOOLBAR */}

                <div className="users-toolbar">

                    <h2>
                        <i className="bi bi-people"></i>
                            Người dùng
                    </h2>

                        <div className="users-actions">

                            {/* TÌM KIẾM */}

                            <div className="users-search">

                                <i className="bi bi-search"></i>

                                <input
                                    type="text"
                                    placeholder="Tìm tên, email, số điện thoại..."
                                    value={keyword}
                                    onChange={(e) =>
                                        setKeyword(e.target.value)
                                    }
                                />

                            </div>

                            {/* LỌC VAI TRÒ */}

                            <select
                                className="users-filter"
                                value={roleFilter}
                                onChange={(e) =>
                                    setRoleFilter(e.target.value)
                                }
                            >

                                <option value="">
                                    Tất cả vai trò
                                </option>

                                {roles.map((role) => (

                                    <option
                                        key={role.role_id}
                                        value={role.role_name}
                                    >
                                        {getRoleLabel(role.role_name)}
                                    </option>

                                ))}

                            </select>

                            {/* LỌC TRẠNG THÁI */}

                            <select
                                className="users-filter"
                                value={statusFilter}
                                onChange={(e) =>
                                    setStatusFilter(e.target.value)
                                }
                            >

                                <option value="">
                                    Tất cả trạng thái
                                </option>

                                <option value="1">
                                    Hoạt động
                                </option>

                                <option value="0">
                                    Đã khóa
                                </option>

                            </select>

                            {/* THÊM NGƯỜI DÙNG */}

                            <button
                                className="btn-add-user"
                                onClick={handleAdd}
                                disabled={
                                    saving || roles.length === 0
                                }
                            >

                                <i className="bi bi-person-plus"></i>

                                Thêm người dùng

                            </button>

                        </div>

                    </div>

                    {/* THÔNG BÁO LỖI */}

                    {error && (

                        <div
                            className="users-message users-error"
                            role="alert"
                        >

                            <i className="bi bi-exclamation-circle"></i>

                            {error}

                            <button
                                type="button"
                                onClick={() => setError("")}
                                aria-label="Đóng thông báo"
                            >
                                <i className="bi bi-x-lg"></i>
                            </button>

                        </div>

                    )}

                    {/* THÔNG BÁO THÀNH CÔNG */}

                    {notice && (

                        <div
                            className="users-message users-success"
                            role="status"
                        >

                            <i className="bi bi-check-circle"></i>

                            {notice}

                            <button
                                type="button"
                                onClick={() => setNotice("")}
                                aria-label="Đóng thông báo"
                            >
                                <i className="bi bi-x-lg"></i>
                            </button>

                        </div>

                    )}

                    {/* TỔNG SỐ NGƯỜI DÙNG */}

                    <div className="users-summary">

                        <div>

                            <i className="bi bi-people-fill"></i>

                            Tổng số người dùng:

                            <strong>{totalUsers}</strong>

                        </div>

                        <span>

                            {loading
                                ? "Đang tải dữ liệu..."
                                : `Đang hiển thị ${users.length} người dùng`
                            }

                        </span>

                    </div>

                    {/* DANH SÁCH NGƯỜI DÙNG */}

                    <div className="users-table-container">

                        <table className="users-table">

                            <thead>

                                <tr>
                                    <th>Họ và tên</th>
                                    <th>Email</th>
                                    <th>Số điện thoại</th>
                                    <th>Vai trò</th>
                                    <th>Trạng thái</th>
                                    <th>Thao tác</th>
                                </tr>

                            </thead>

                            <tbody>

                                {loading ? (

                                    <tr>

                                        <td
                                            colSpan="6"
                                            className="users-empty"
                                        >

                                            <i className="bi bi-arrow-repeat"></i>

                                            <p>Đang tải dữ liệu...</p>

                                        </td>

                                    </tr>

                                ) : users.length > 0 ? (

                                    users.map((user) => (

                                        <tr key={user.user_id}>

                                            {/* HỌ TÊN */}

                                            <td className="user-name">

                                                <div className="user-avatar">

                                                    <i className="bi bi-person-fill"></i>

                                                </div>

                                                {user.full_name}

                                            </td>

                                            {/* EMAIL */}

                                            <td>{user.email}</td>

                                            {/* SỐ ĐIỆN THOẠI */}

                                            <td>

                                                {user.phone || "Chưa cập nhật"}

                                            </td>

                                            {/* VAI TRÒ */}

                                            <td>

                                                <span
                                                    className={`user-role ${
                                                        user.role_name === "user"
                                                            ? "participant"
                                                            : user.role_name
                                                    }`}
                                                >

                                                    {getRoleLabel(user.role_name)}

                                                </span>

                                            </td>

                                            {/* TRẠNG THÁI */}

                                            <td>

                                                <span
                                                    className={`user-status ${
                                                        Number(user.status) === 1
                                                            ? "enabled"
                                                            : "disabled"
                                                    }`}
                                                >

                                                    {Number(user.status) === 1
                                                        ? "Hoạt động"
                                                        : "Đã khóa"
                                                    }

                                                </span>

                                            </td>

                                            {/* THAO TÁC */}

                                            <td className="user-actions">

                                                <button
                                                    className="user-edit"
                                                    onClick={() =>
                                                        handleEdit(user)
                                                    }
                                                    disabled={saving}
                                                    title="Sửa người dùng"
                                                >

                                                    <i className="bi bi-pencil-square"></i>

                                                    Sửa

                                                </button>

                                                <button
                                                    className="user-delete"
                                                    onClick={() =>
                                                        handleDelete(user)
                                                    }
                                                    disabled={
                                                        saving ||
                                                        Number(user.user_id) === currentUserId
                                                    }
                                                    title="Xóa người dùng"
                                                >

                                                    <i className="bi bi-trash"></i>

                                                    Xóa

                                                </button>

                                            </td>

                                        </tr>

                                    ))

                                ) : (

                                    <tr>

                                        <td
                                            colSpan="6"
                                            className="users-empty"
                                        >

                                            <i className="bi bi-person-x"></i>

                                            <p>
                                                {error
                                                    ? "Không thể tải danh sách người dùng"
                                                    : "Không tìm thấy người dùng"
                                                }
                                            </p>

                                        </td>

                                    </tr>

                                )}

                            </tbody>

                        </table>

                    </div>

                    {/* MODAL THÊM / CHỈNH SỬA */}

                    {showModal && (

                        <div className="user-modal-overlay">

                            <div
                                className="user-modal"
                                role="dialog"
                                aria-modal="true"
                                aria-labelledby="user-modal-title"
                            >

                                {/* MODAL HEADER */}

                                <div className="user-modal-header">

                                    <h3 id="user-modal-title">

                                        <i
                                            className={`bi ${
                                                editingUser
                                                    ? "bi-pencil-square"
                                                    : "bi-person-plus"
                                            }`}
                                        ></i>

                                        {editingUser
                                            ? "Chỉnh sửa người dùng"
                                            : "Thêm người dùng"
                                        }

                                    </h3>

                                    <button
                                        type="button"
                                        className="user-modal-close"
                                        onClick={handleCloseModal}
                                        disabled={saving}
                                        aria-label="Đóng"
                                    >

                                        <i className="bi bi-x-lg"></i>

                                    </button>

                                </div>

                                {/* FORM */}

                                <form onSubmit={handleSubmit}>

                                    {/* LỖI FORM */}

                                    {formError && (

                                        <div
                                            className="users-message users-error"
                                            role="alert"
                                        >

                                            <i className="bi bi-exclamation-circle"></i>

                                            {formError}

                                        </div>

                                    )}

                                    {/* HỌ VÀ TÊN */}

                                    <div className="user-form-group">

                                        <label htmlFor="full_name">
                                            Họ và tên
                                        </label>

                                        <input
                                            id="full_name"
                                            type="text"
                                            name="full_name"
                                            placeholder="Nhập họ và tên"
                                            value={formData.full_name}
                                            onChange={handleChange}
                                            maxLength={100}
                                            disabled={saving}
                                            required
                                        />

                                    </div>

                                    {/* EMAIL */}

                                    <div className="user-form-group">

                                        <label htmlFor="email">
                                            Email
                                        </label>

                                        <input
                                            id="email"
                                            type="email"
                                            name="email"
                                            placeholder="Nhập email"
                                            value={formData.email}
                                            onChange={handleChange}
                                            maxLength={150}
                                            disabled={saving}
                                            required
                                        />

                                    </div>

                                    {/* SỐ ĐIỆN THOẠI */}

                                    <div className="user-form-group">

                                        <label htmlFor="phone">
                                            Số điện thoại
                                        </label>

                                        <input
                                            id="phone"
                                            type="tel"
                                            name="phone"
                                            placeholder="Nhập số điện thoại"
                                            value={formData.phone}
                                            onChange={handleChange}
                                            maxLength={20}
                                            disabled={saving}
                                        />

                                    </div>

                                    {/* MẬT KHẨU */}

                                    {!isEditingSelf && (

                                        <div className="user-form-group">

                                            <label htmlFor="password">

                                                {editingUser
                                                    ? "Mật khẩu mới"
                                                    : "Mật khẩu"
                                                }

                                            </label>

                                            <input
                                                id="password"
                                                type="password"
                                                name="password"
                                                placeholder={
                                                    editingUser
                                                        ? "Để trống nếu không thay đổi"
                                                        : "Nhập mật khẩu"
                                                }
                                                value={formData.password}
                                                onChange={handleChange}
                                                autoComplete="new-password"
                                                minLength={8}
                                                disabled={saving}
                                                required={!editingUser}
                                            />

                                            <small className="user-form-hint">

                                                Mật khẩu phải có ít nhất 8 ký tự.

                                            </small>

                                        </div>

                                    )}

                                    {/* VAI TRÒ VÀ TRẠNG THÁI */}

                                    <div className="user-form-row">

                                        {/* VAI TRÒ */}

                                        <div className="user-form-group">

                                            <label htmlFor="role_id">
                                                Vai trò
                                            </label>

                                            <select
                                                id="role_id"
                                                name="role_id"
                                                value={formData.role_id}
                                                onChange={handleChange}
                                                disabled={
                                                    saving || isEditingSelf
                                                }
                                                required
                                            >

                                                <option value="">
                                                    Chọn vai trò
                                                </option>

                                                {roles.map((role) => (

                                                    <option
                                                        key={role.role_id}
                                                        value={role.role_id}
                                                    >

                                                        {getRoleLabel(role.role_name)}

                                                    </option>

                                                ))}

                                            </select>

                                        </div>

                                        {/* TRẠNG THÁI */}

                                        <div className="user-form-group">

                                            <label htmlFor="status">
                                                Trạng thái
                                            </label>

                                            <select
                                                id="status"
                                                name="status"
                                                value={formData.status}
                                                onChange={handleChange}
                                                disabled={
                                                    saving || isEditingSelf
                                                }
                                            >

                                                <option value="1">
                                                    Hoạt động
                                                </option>

                                                <option value="0">
                                                    Đã khóa
                                                </option>

                                            </select>

                                        </div>

                                    </div>

                                    {/* NÚT THAO TÁC */}

                                    <div className="user-modal-actions">

                                        <button
                                            type="button"
                                            className="user-btn-cancel"
                                            onClick={handleCloseModal}
                                            disabled={saving}
                                        >

                                            Hủy

                                        </button>

                                        <button
                                            type="submit"
                                            className="user-btn-save"
                                            disabled={saving}
                                        >

                                            <i className="bi bi-check-lg"></i>

                                            {saving
                                                ? "Đang lưu..."
                                                : editingUser
                                                    ? "Lưu thay đổi"
                                                    : "Thêm người dùng"
                                            }

                                        </button>

                                    </div>

                                </form>

                            </div>

                        </div>

                    )}

                            </main>
        </MainLayout>
    );
}
export default Users;