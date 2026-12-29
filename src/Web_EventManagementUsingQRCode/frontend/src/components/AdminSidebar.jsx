import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";

export default function AdminSidebar({ role: roleProp }) {
    const [collapsed, setCollapsed] = useState(() =>
        localStorage.getItem("sidebarCollapsed") === "true"
    );
    const navigate = useNavigate();
    const role = roleProp || localStorage.getItem("userRole") || "admin";

    const menuItems = [
        { path: `/${role}/dashboard`, icon: "bi-grid-1x2", name: "Tổng quan" },
        { path: `/${role}/events`, icon: "bi-calendar-event", name: "Sự kiện" },
        { path: `/${role}/checkin`, icon: "bi-qr-code-scan", name: "Điểm danh" },
        { path: `/${role}/statistics`, icon: "bi-bar-chart-line", name: "Thống kê" },
        ...(role === "admin" ? [{ path: "/admin/users", icon: "bi-people", name: "Người dùng" }] : [])
    ];

    return (
        <aside className={`admin-sidebar ${collapsed ? "collapsed" : ""}`}>
            <div className="eq-sidebar-top">
                <button type="button" className="sidebar-toggle-btn" onClick={() => {
                    const next = !collapsed;
                    setCollapsed(next);
                    localStorage.setItem("sidebarCollapsed", String(next));
                }} title={collapsed ? "Mở rộng thanh điều hướng" : "Thu gọn thanh điều hướng"} aria-label={collapsed ? "Mở rộng thanh điều hướng" : "Thu gọn thanh điều hướng"}>
                    <i className={`bi ${collapsed ? "bi-chevron-double-right" : "bi-chevron-double-left"}`}></i>
                </button>
            </div>

            {!collapsed && <div className="sidebar-title">QUẢN LÝ HỆ THỐNG</div>}

            <nav className="sidebar-menu">
                {menuItems.map(item => (
                    <NavLink key={item.path} to={item.path} title={collapsed ? item.name : ""}
                        className={({ isActive }) => isActive ? "sidebar-link active" : "sidebar-link"}>
                        <i className={`bi ${item.icon}`}></i>
                        {!collapsed && <span>{item.name}</span>}
                    </NavLink>
                ))}
            </nav>
        </aside>
    );
}