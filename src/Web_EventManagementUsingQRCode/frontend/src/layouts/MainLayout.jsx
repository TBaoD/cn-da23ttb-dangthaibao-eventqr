import { useNavigate } from "react-router-dom";
import Header from "../components/Header.jsx";
import Footer from "../components/Footer.jsx";
import AdminSidebar from "../components/AdminSidebar.jsx";
import { logout } from "../services/authService.js";
import "../styles/Layout.css";

function MainLayout({ children, role = "admin" }) {
    const navigate = useNavigate();

    function handleLogout() {
        logout();
        navigate("/login", { replace: true });
    }

    return (
        <div className="page-layout">
            <Header onLogout={handleLogout} />

            <div className="main-layout-content">
                <AdminSidebar role={role} />

                <div className="main-layout-right">
                    <main className="page-content">
                        {children}
                    </main>
                    <Footer />
                </div>
            </div>
        </div>
    );
}

export default MainLayout;