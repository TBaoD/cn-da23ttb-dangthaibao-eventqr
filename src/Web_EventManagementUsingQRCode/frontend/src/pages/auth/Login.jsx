import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Logo from "../../components/Logo.jsx";
import AuthLayout from "../../layouts/AuthLayout.jsx";
import AuthIntro from "../../components/AuthIntro.jsx";
import {
    login,
    logout
} from "../../services/authService.js";

import "../../styles/Login.css";

export default function Login() {

    const navigate = useNavigate();

    // Khai báo các state
    const [email, setEmail] = useState(
        localStorage.getItem("rememberEmail") || ""
    );

    const [password, setPassword] = useState("");

    const [remember, setRemember] = useState(
        Boolean(localStorage.getItem("rememberEmail"))
    );

    const [error, setError] = useState("");

    const [loading, setLoading] = useState(false);

    // ==========================================
    // XỬ LÝ ĐĂNG NHẬP
    // ==========================================

    async function handleSubmit(e) {

        e.preventDefault();

        if (loading) return;

        setError("");
        setLoading(true);

        try {

            // Xóa thông tin phiên đăng nhập cũ
            logout();

            // Gọi API đăng nhập Backend
            const result = await login(
                email.trim().toLowerCase(),
                password
            );

            const user = result.user;

            // Kiểm tra dữ liệu Backend trả về
            if (!result.token || !user) {

                throw new Error(
                    "Dữ liệu đăng nhập không hợp lệ."
                );
            }

            // Kiểm tra quyền truy cập Web quản trị
            if (
                user.role !== "admin" &&
                user.role !== "organizer"
            ) {

                setError(
                    "Tài khoản này không có quyền truy cập trang quản trị. Vui lòng sử dụng ứng dụng EventQR."
                );

                return;
            }

            // Lưu JWT Token
            localStorage.setItem(
                "token",
                result.token
            );

            // Lưu thông tin tài khoản
            localStorage.setItem(
                "userRole",
                user.role
            );

            localStorage.setItem(
                "userId",
                String(user.user_id)
            );

            localStorage.setItem(
                "userName",
                user.full_name
            );

            localStorage.setItem(
                "userEmail",
                user.email
            );

            localStorage.setItem(
                "user",
                JSON.stringify(user)
            );

            // Ghi nhớ email đăng nhập
            if (remember) {

                localStorage.setItem(
                    "rememberEmail",
                    user.email
                );

            } else {

                localStorage.removeItem(
                    "rememberEmail"
                );
            }

            // Điều hướng theo vai trò
            navigate(
                `/${user.role}/dashboard`,
                { replace: true }
            );

        } catch (error) {

            setError(
                error.message ||
                "Đăng nhập thất bại."
            );

        } finally {

            setLoading(false);
        }
    }

    // ==========================================
    // GIAO DIỆN ĐĂNG NHẬP
    // ==========================================

    return (

        <AuthLayout>
            <div className="login-main">

                <AuthIntro />

                <div className="login-box">

                    <div className="logo logo-main">
                        <Logo size={60} />
                    </div>

                    <h2>Đăng Nhập</h2>

                    <form onSubmit={handleSubmit}>

                        {/* Email */}

                        <div className="form-group">

                            <label htmlFor="login-email">
                                Email:
                            </label>

                            <input
                                id="login-email"
                                type="email"
                                required
                                value={email}
                                onChange={e =>
                                    setEmail(e.target.value)
                                }
                                placeholder="abc@gmail.com"
                                autoComplete="email"
                                disabled={loading}
                            />

                        </div>

                        {/* Mật khẩu */}

                        <div className="form-group">

                            <label htmlFor="login-password">
                                Mật Khẩu:
                            </label>

                            <input
                                id="login-password"
                                type="password"
                                required
                                value={password}
                                onChange={e =>
                                    setPassword(e.target.value)
                                }
                                autoComplete="current-password"
                                disabled={loading}
                            />

                        </div>

                        {/* Thông báo lỗi */}

                        {error && (

                            <p
                                role="alert"
                                style={{ color: "#b91c1c" }}
                            >
                                {error}
                            </p>

                        )}

                        {/* Ghi nhớ đăng nhập */}

                        <div className="login-options">

                            <label className="remember">

                                <input
                                    type="checkbox"
                                    checked={remember}
                                    onChange={e =>
                                        setRemember(
                                            e.target.checked
                                        )
                                    }
                                    disabled={loading}
                                />

                                {" "}Ghi Nhớ Đăng Nhập

                            </label>

                        </div>

                        {/* Nút đăng nhập */}

                        <button
                            type="submit"
                            className="btn-login"
                            disabled={loading}
                        >

                            {loading
                                ? "Đang đăng nhập..."
                                : "Đăng Nhập"}

                        </button>

                    </form>

                    <p className="register-text">

                        Không có tài khoản?{" "}

                        <Link to="/register">
                            Đăng Ký
                        </Link>

                    </p>

                </div>

            </div>

        </AuthLayout>
    );
}