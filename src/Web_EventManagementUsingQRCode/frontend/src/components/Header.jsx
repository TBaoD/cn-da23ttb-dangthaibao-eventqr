import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Logo from "./Logo.jsx";
import "../styles/Layout.css";

function getInitials(name = "") {
    return name
        .trim()
        .split(/\s+/)
        .slice(-2)
        .map((part) => part.charAt(0).toUpperCase())
        .join("") || "U";
}

function Header({ onLogout, guest = false }) {
    const [menuOpen, setMenuOpen] = useState(false);
    const menuRef = useRef(null);

    const role = localStorage.getItem("userRole");

    const savedUser = (() => {
        try {
            return JSON.parse(localStorage.getItem("user") || "null");
        } catch {
            return null;
        }
    })();

    const userName =
        localStorage.getItem("userName") ||
        savedUser?.full_name ||
        (role === "organizer" ? "Ban tổ chức" : "Quản trị viên");

    const avatarUrl = savedUser?.avatar_url || "";

    const roleLabel =
        role === "organizer" ? "Người tổ chức" : "Quản trị viên";

    const dashboardPath =
        role === "organizer"
            ? "/organizer/dashboard"
            : "/admin/dashboard";

    useEffect(() => {
        function handleOutsideClick(event) {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                setMenuOpen(false);
            }
        }

        function handleEscape(event) {
            if (event.key === "Escape") setMenuOpen(false);
        }

        document.addEventListener("mousedown", handleOutsideClick);
        document.addEventListener("keydown", handleEscape);

        return () => {
            document.removeEventListener("mousedown", handleOutsideClick);
            document.removeEventListener("keydown", handleEscape);
        };
    }, []);

    return (
        <header className="header">
            <Link
                to={guest ? "/login" : dashboardPath}
                className="eq-header-home"
            >
                <div className="eq-header-brand">
                    <Logo size={44} />
                    <span>Hệ thống quản lý sự kiện</span>
                </div>
            </Link>

            {!guest && (
                <div className="eq-header-actions">
                    <div className="eq-profile-menu" ref={menuRef}>
                        <button
                            type="button"
                            className="eq-profile-trigger"
                            onClick={() => setMenuOpen((open) => !open)}
                            aria-expanded={menuOpen}
                            aria-haspopup="menu"
                            aria-label="Mở menu tài khoản"
                        >
                            {avatarUrl ? (
                                <img
                                    className="eq-profile-avatar"
                                    src={avatarUrl}
                                    alt="Ảnh đại diện"
                                />
                            ) : (
                                <span className="eq-profile-avatar eq-profile-avatar-fallback">
                                    {getInitials(userName)}
                                </span>
                            )}

                            <span className="eq-profile-user-text">
                                <strong>{userName}</strong>
                                <small>{roleLabel}</small>
                            </span>

                            <i className={`bi ${menuOpen ? "bi-chevron-up" : "bi-chevron-down"}`} />
                        </button>

                        {menuOpen && (
                            <div className="eq-profile-dropdown" role="menu">
                                <div className="eq-profile-dropdown-heading">
                                    <strong>{userName}</strong>
                                    <small>
                                        {localStorage.getItem("userEmail") ||
                                            savedUser?.email || ""}
                                    </small>
                                </div>

                                <Link
                                    to="/profile"
                                    className="eq-profile-dropdown-item"
                                    role="menuitem"
                                    onClick={() => setMenuOpen(false)}
                                >
                                    <i className="bi bi-person-vcard" />
                                    <span>Hồ sơ cá nhân</span>
                                </Link>

                                <button
                                    type="button"
                                    className="eq-profile-dropdown-item eq-profile-logout"
                                    role="menuitem"
                                    onClick={() => {
                                        setMenuOpen(false);
                                        onLogout?.();
                                    }}
                                >
                                    <i className="bi bi-box-arrow-right" />
                                    <span>Đăng xuất</span>
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </header>
    );
}

export default Header;