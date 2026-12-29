import { useEffect, useState } from "react";
import MainLayout from "../../layouts/MainLayout.jsx";
import { getMe, updateProfile } from "../../services/authService.js";
import "../../styles/Profile.css";

function formatDate(value) {
    if (!value) return "Chưa có thông tin";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Chưa có thông tin";
    return date.toLocaleDateString("vi-VN");
}

function getRoleLabel(role) {
    if (role === "admin") return "Quản trị viên";
    if (role === "organizer") return "Người tổ chức";
    return role || "Chưa xác định";
}

export default function Profile() {
    const role = localStorage.getItem("userRole") || "admin";
    const [profile, setProfile] = useState(null);
    const [form, setForm] = useState({ full_name: "", phone: "" });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    useEffect(() => {
        let active = true;

        async function loadProfile() {
            try {
                setLoading(true);
                const result = await getMe();
                const current = result?.data;
                if (!current) throw new Error("Không lấy được thông tin tài khoản.");
                if (!active) return;

                setProfile(current);
                setForm({
                    full_name: current.full_name || "",
                    phone: current.phone || ""
                });
                localStorage.setItem("userName", current.full_name || "");
                localStorage.setItem("userEmail", current.email || "");
                localStorage.setItem("user", JSON.stringify({
                    ...current,
                    role: current.role_name || role
                }));
            } catch (err) {
                if (active) setError(err.message || "Không thể tải hồ sơ cá nhân.");
            } finally {
                if (active) setLoading(false);
            }
        }

        loadProfile();
        return () => { active = false; };
    }, [role]);

    function handleChange(event) {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
        setError("");
        setSuccess("");
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");
        setSuccess("");

        const fullName = form.full_name.trim();
        const phone = form.phone.trim();

        if (!fullName) {
            setError("Vui lòng nhập họ và tên.");
            return;
        }
        if (fullName.length > 100) {
            setError("Họ và tên không được vượt quá 100 ký tự.");
            return;
        }
        if (phone && !/^[0-9+\s-]{9,20}$/.test(phone)) {
            setError("Số điện thoại phải có 9–20 ký tự và chỉ gồm số, dấu +, khoảng trắng hoặc dấu gạch ngang.");
            return;
        }

        try {
            setSaving(true);
            const result = await updateProfile({ full_name: fullName, phone });
            const updated = result?.data || { ...profile, full_name: fullName, phone };
            setProfile((current) => ({ ...current, ...updated }));
            setForm({ full_name: updated.full_name || fullName, phone: updated.phone || phone });
            localStorage.setItem("userName", updated.full_name || fullName);
            localStorage.setItem("user", JSON.stringify({
                ...profile,
                ...updated,
                role: profile?.role_name || role
            }));
            setSuccess(result?.message || "Cập nhật hồ sơ thành công.");
        } catch (err) {
            setError(err.message || "Không thể cập nhật hồ sơ. Vui lòng thử lại.");
        } finally {
            setSaving(false);
        }
    }

    return (
        <MainLayout role={role}>
            <div className="profile-page">
                <div className="profile-page-heading">
                    <div>
                        <p className="profile-eyebrow">TÀI KHOẢN</p>
                        <h1>Hồ sơ cá nhân</h1>
                        <p>Quản lý và cập nhật thông tin tài khoản của bạn.</p>
                    </div>
                    <div className="profile-heading-icon"><i className="bi bi-person-gear" /></div>
                </div>

                {loading ? (
                    <div className="profile-state">Đang tải thông tin hồ sơ...</div>
                ) : error && !profile ? (
                    <div className="profile-alert profile-alert-error">{error}</div>
                ) : (
                    <div className="profile-grid">
                        <section className="profile-card profile-summary-card">
                            <div className="profile-avatar-large">
                                {profile?.avatar_url ? (
                                    <img src={profile.avatar_url} alt="Ảnh đại diện" />
                                ) : (
                                    <i className="bi bi-person-fill" />
                                )}
                            </div>
                            <h2>{profile?.full_name || "Người dùng"}</h2>
                            <p>{profile?.email}</p>
                            <span className="profile-role-badge">{getRoleLabel(profile?.role_name || role)}</span>
                            <div className="profile-summary-divider" />
                            <div className="profile-meta-row">
                                <span>Mã tài khoản</span>
                                <strong>#{profile?.user_id ?? "—"}</strong>
                            </div>
                            <div className="profile-meta-row">
                                <span>Ngày tham gia</span>
                                <strong>{formatDate(profile?.created_at)}</strong>
                            </div>
                            <div className="profile-meta-row">
                                <span>Trạng thái</span>
                                <strong className={Number(profile?.status) === 1 ? "profile-status-active" : "profile-status-inactive"}>
                                    {Number(profile?.status) === 1 ? "Đang hoạt động" : "Không hoạt động"}
                                </strong>
                            </div>
                         {/*<p className="profile-avatar-note">Ảnh đại diện sẽ được bổ sung chức năng thay đổi ở bước tiếp theo.</p> */}
                        </section>

                        <section className="profile-card profile-form-card">
                            <div className="profile-card-heading">
                                <div className="profile-section-icon"><i className="bi bi-person-lines-fill" /></div>
                                <div>
                                    <h2>Thông tin cá nhân</h2>
                                    <p>Cập nhật họ tên và số điện thoại liên hệ.</p>
                                </div>
                            </div>

                            {error && <div className="profile-alert profile-alert-error">{error}</div>}
                            {success && <div className="profile-alert profile-alert-success">{success}</div>}

                            <form onSubmit={handleSubmit} className="profile-form">
                                <div className="profile-field">
                                    <label htmlFor="profile-full-name">Họ và tên <span>*</span></label>
                                    <input
                                        id="profile-full-name"
                                        name="full_name"
                                        type="text"
                                        value={form.full_name}
                                        onChange={handleChange}
                                        maxLength={100}
                                        placeholder="Nhập họ và tên"
                                        required
                                    />
                                </div>

                                <div className="profile-field">
                                    <label htmlFor="profile-email">Email đăng nhập</label>
                                    <input id="profile-email" type="email" value={profile?.email || ""} disabled />
                                    <small>Email được sử dụng làm tài khoản đăng nhập và hiện chưa hỗ trợ thay đổi.</small>
                                </div>

                                <div className="profile-field">
                                    <label htmlFor="profile-phone">Số điện thoại</label>
                                    <input
                                        id="profile-phone"
                                        name="phone"
                                        type="tel"
                                        value={form.phone}
                                        onChange={handleChange}
                                        maxLength={20}
                                        placeholder="Ví dụ: 0912345678"
                                    />
                                </div>

                                <div className="profile-field">
                                    <label htmlFor="profile-role">Vai trò</label>
                                    <input id="profile-role" type="text" value={getRoleLabel(profile?.role_name || role)} disabled />
                                </div>

                                <div className="profile-form-actions">
                                    <button type="button" className="profile-reset-btn" onClick={() => {
                                        setForm({ full_name: profile?.full_name || "", phone: profile?.phone || "" });
                                        setError("");
                                        setSuccess("");
                                    }} disabled={saving}>
                                        Hoàn tác
                                    </button>
                                    <button type="submit" className="profile-save-btn" disabled={saving}>
                                        <i className={`bi ${saving ? "bi-arrow-repeat" : "bi-check2-circle"}`} />
                                        {saving ? "Đang lưu..." : "Lưu thay đổi"}
                                    </button>
                                </div>
                            </form>
                        </section>
                    </div>
                )}
            </div>
        </MainLayout>
    );
}
