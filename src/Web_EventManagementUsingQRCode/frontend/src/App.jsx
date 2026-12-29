import {
    BrowserRouter,
    Navigate,
    Route,
    Routes
} from "react-router-dom";

// Các trang xác thực
import Login from "./pages/auth/Login.jsx";
import Register from "./pages/auth/Register.jsx";
// Các trang quản trị
import Dashboard from "./pages/admin/Dashboard.jsx";
import Events from "./pages/admin/Events.jsx";
import Users from "./pages/admin/Users.jsx";
import Statistics from "./pages/admin/Statistics.jsx";
import Checkin from "./pages/admin/Checkin.jsx";
import Profile from "./pages/profile/Profile.jsx";
// Component bảo vệ đường dẫn
import ProtectedRoute from "./components/ProtectedRoute.jsx";

// ==========================================
// KIỂM TRA PHIÊN ĐĂNG NHẬP ĐÃ LƯU
// ==========================================

function getSavedRole() {

    const token = localStorage.getItem("token");

    const role = localStorage.getItem("userRole");

    if (
        token &&
        (role === "admin" || role === "organizer")
    ) {
        return role;
    }

    return null;
}

// ==========================================
// ĐIỀU HƯỚNG TRANG CHỦ
// ==========================================

function HomeRedirect() {

    const role = getSavedRole();

    return (
        <Navigate
            to={role ? `/${role}/dashboard` : "/login"}
            replace
        />
    );
}

// ==========================================
// TRANG DÀNH CHO KHÁCH
// ==========================================

function GuestOnly({ children }) {

    const role = getSavedRole();

    if (role) {
        return (
            <Navigate
                to={`/${role}/dashboard`}
                replace
            />
        );
    }

    return children;
}

// ==========================================
// ROUTER CHÍNH
// ==========================================

export default function App() {

    return (

        <BrowserRouter>

            <Routes>

                {/* TRANG CHỦ */}
                <Route
                    path="/"
                    element={<HomeRedirect />}
                />

                {/* ĐĂNG NHẬP */}
                <Route
                    path="/login"
                    element={
                        <GuestOnly>
                            <Login />
                        </GuestOnly>
                    }
                />

                {/* ĐĂNG KÝ */}
                <Route
                    path="/register"
                    element={
                        <GuestOnly>
                            <Register />
                        </GuestOnly>
                    }
                />

                {/* DASHBOARD MẶC ĐỊNH */}
                <Route
                    path="/dashboard"
                    element={<HomeRedirect />}
                />

                {/* =================================
                    CÁC ROUTE DÀNH CHO ADMIN
                ================================= */}

                <Route
                    path="/admin"
                    element={
                        <ProtectedRoute
                            allowedRoles={["admin"]}
                        />
                    }
                >

                    <Route
                        index
                        element={
                            <Navigate
                                to="dashboard"
                                replace
                            />
                        }
                    />

                    <Route
                        path="dashboard"
                        element={<Dashboard />}
                    />

                    <Route
                        path="events"
                        element={<Events />}
                    />

                    <Route
                        path="checkin"
                        element={<Checkin />}
                    />

                    <Route
                        path="statistics"
                        element={<Statistics />}
                    />

                    <Route
                        path="users"
                        element={<Users />}
                    />

                </Route>

                {/* =================================
                    CÁC ROUTE DÀNH CHO ORGANIZER
                ================================= */}

                <Route
                    path="/organizer"
                    element={
                        <ProtectedRoute
                            allowedRoles={["organizer"]}
                        />
                    }
                >

                    <Route
                        index
                        element={
                            <Navigate
                                to="dashboard"
                                replace
                            />
                        }
                    />

                    <Route
                        path="dashboard"
                        element={<Dashboard />}
                    />

                    <Route
                        path="events"
                        element={<Events />}
                    />

                    <Route
                        path="checkin"
                        element={<Checkin />}
                    />

                    <Route
                        path="statistics"
                        element={<Statistics />}
                    />

                </Route>
                {/* HỒ SƠ CÁ NHÂN */}
                <Route
                    path="/profile"
                    element={
                        <ProtectedRoute
                            allowedRoles={["admin", "organizer"]}
                        >
                            <Profile />
                        </ProtectedRoute>
                    }
                />
                {/* ĐƯỜNG DẪN KHÔNG TỒN TẠI */}
                <Route
                    path="*"
                    element={<HomeRedirect />}
                />

            </Routes>

        </BrowserRouter>
    );
}