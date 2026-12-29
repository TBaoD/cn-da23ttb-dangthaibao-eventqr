import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import AuthLayout from "../../layouts/AuthLayout.jsx";
import { registerOrganizer } from "../../services/authService.js";
import "../../styles/Register.css";
import AuthIntro from "../../components/AuthIntro.jsx";
import Logo from "../../components/Logo.jsx";

function Register() {

    const [formData, setFormData] = useState({
        full_name: "",
        email: "",
        phone: "",
        password: "",
        confirmPassword: ""
    });

    const [notice, setNotice] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [registered, setRegistered] = useState(false);
    const navigate = useNavigate();
    // ==========================================
    // XỬ LÝ NHẬP DỮ LIỆU
    // ==========================================

    function handleChange(e) {
        const { name, value } = e.target;

        setFormData(prev => ({
            ...prev,
            [name]: value
        }));

        setError("");
    }

    // ==========================================
    // XỬ LÝ ĐĂNG KÝ
    // ==========================================

    async function handleSubmit(e) {

        e.preventDefault();

        if (loading || registered) return;

        setError("");
        setNotice("");

        // Kiểm tra họ tên
        if (!formData.full_name.trim()) {
            setError("Vui lòng nhập họ và tên.");
            return;
        }

        // Kiểm tra độ dài mật khẩu
        if (formData.password.length < 8) {
            setError("Mật khẩu phải có ít nhất 8 ký tự.");
            return;
        }

        // Kiểm tra xác nhận mật khẩu
        if (formData.password !== formData.confirmPassword) {
            setError("Mật khẩu xác nhận không khớp.");
            return;
        }

        setLoading(true);

        try {

            // Gửi dữ liệu đến Backend
            const result = await registerOrganizer({
                full_name: formData.full_name.trim(),
                email: formData.email.trim().toLowerCase(),
                phone: formData.phone.trim(),
                password: formData.password
            });

            setNotice(
                result.message || "Đăng ký Organizer thành công!"
            );

            setRegistered(true);

            // Chờ 1.5 giây rồi chuyển sang trang đăng nhập
            setTimeout(() => {
                navigate("/login", { replace: true });
            }, 1500);
            
            // Xóa dữ liệu trong form
            setFormData({
                full_name: "",
                email: "",
                phone: "",
                password: "",
                confirmPassword: ""
            });

        } catch (error) {

            setError(
                error.message || "Đăng ký tài khoản thất bại."
            );

        } finally {

            setLoading(false);
        }
    }

    // ==========================================
    // GIAO DIỆN ĐĂNG KÝ
    // ==========================================

    return (
        <AuthLayout>
            <div className="register-main">

                <AuthIntro />

                <div className="register-box">
                    <div className="logo logo-register">
                    <Logo size={60} />
                </div>

                    <h2>Đăng Ký Tài Khoản</h2>

                    <p className="register-description">
                        Tạo tài khoản để sử dụng hệ thống EventQR
                    </p>

                    <form onSubmit={handleSubmit}>

                        {/* HỌ VÀ TÊN */}
                        <div className="register-form-group">

                            <label htmlFor="register-name">
                                <i className="bi bi-person"></i>
                                Họ Và Tên:
                            </label>

                            <input
                                id="register-name"
                                name="full_name"
                                type="text"
                                placeholder="Nhập họ và tên"
                                value={formData.full_name}
                                onChange={handleChange}
                                maxLength={100}
                                autoComplete="name"
                                required
                                disabled={loading || registered}
                            />

                        </div>

                        {/* EMAIL */}
                        <div className="register-form-group">

                            <label htmlFor="register-email">
                                <i className="bi bi-envelope"></i>
                                Email:
                            </label>

                            <input
                                id="register-email"
                                name="email"
                                type="email"
                                placeholder="Nhập địa chỉ email"
                                value={formData.email}
                                onChange={handleChange}
                                maxLength={150}
                                autoComplete="email"
                                required
                                disabled={loading || registered}
                            />

                        </div>

                        {/* SỐ ĐIỆN THOẠI */}
                        <div className="register-form-group">

                            <label htmlFor="register-phone">
                                <i className="bi bi-telephone"></i>
                                Số Điện Thoại:
                            </label>

                            <input
                                id="register-phone"
                                name="phone"
                                type="tel"
                                placeholder="Nhập số điện thoại"
                                value={formData.phone}
                                onChange={handleChange}
                                maxLength={20}
                                autoComplete="tel"
                                required
                                disabled={loading || registered}
                            />

                        </div>

                        {/* MẬT KHẨU */}
                        <div className="register-form-group">

                            <label htmlFor="register-password">
                                <i className="bi bi-lock"></i>
                                Mật Khẩu:
                            </label>

                            <input
                                id="register-password"
                                name="password"
                                type="password"
                                placeholder="Tạo mật khẩu"
                                value={formData.password}
                                onChange={handleChange}
                                minLength={8}
                                autoComplete="new-password"
                                required
                                disabled={loading || registered}
                            />

                        </div>

                        {/* XÁC NHẬN MẬT KHẨU */}
                        <div className="register-form-group">

                            <label htmlFor="register-confirm-password">
                                <i className="bi bi-shield-lock"></i>
                                Xác Nhận Mật Khẩu:
                            </label>

                            <input
                                id="register-confirm-password"
                                name="confirmPassword"
                                type="password"
                                placeholder="Nhập lại mật khẩu"
                                value={formData.confirmPassword}
                                onChange={handleChange}
                                autoComplete="new-password"
                                required
                                disabled={loading || registered}
                            />

                        </div>

                        {/* THÔNG BÁO LỖI */}
                        {error && (
                            <p
                                role="alert"
                                style={{ color: "#b91c1c" }}
                            >
                                {error}
                            </p>
                        )}

                        {/* THÔNG BÁO THÀNH CÔNG */}
                        {notice && (
                            <div
                                role="status"
                                style={{ color: "#15803d" }}
                            >
                                <p>{notice}</p>

                                <p>
                                    Tài khoản đã được tạo với vai trò
                                    người tham gia sự kiện.
                                    Bạn có thể sử dụng tài khoản này
                                    trên ứng dụng EventQR khi ứng dụng
                                    được kết nối với hệ thống.
                                </p>
                            </div>
                        )}

                        {/* NÚT ĐĂNG KÝ */}
                        <button
                            type="submit"
                            className="btn-register"
                            disabled={loading || registered}
                        >

                            <i className="bi bi-person-plus"></i>

                            {loading
                                ? "ĐANG ĐĂNG KÝ..."
                                : registered
                                    ? "ĐĂNG KÝ THÀNH CÔNG"
                                    : "ĐĂNG KÝ"}

                        </button>

                    </form>

                    <p className="register-login-text">
                        Đã có tài khoản?
                        <Link to="/login"> Đăng Nhập</Link>
                    </p>

                </div>

            </div>

        </AuthLayout>
    );
}

export default Register;