import { NavLink } from "react-router-dom";
export default function Navbar() {
 const role = localStorage.getItem("userRole") === "admin" ? "admin" : "organizer";
 return <nav className="navbar">
 <NavLink to={`/${role}/dashboard`}>Trang chủ</NavLink>
 <NavLink to={`/${role}/events`}>Quản lý sự kiện</NavLink>
 <NavLink to={`/${role}/checkin`}>Điểm danh QR</NavLink>
 <NavLink to={`/${role}/statistics`}>Thống kê</NavLink>
 {role === "admin" && <NavLink to="/admin/users">Người dùng</NavLink>}
 </nav>;
}
