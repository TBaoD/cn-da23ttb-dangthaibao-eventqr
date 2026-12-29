import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";

import {
    getMe,
    logout
} from "../services/authService.js";

export default function ProtectedRoute({
    allowedRoles = [],
    children
}) {
    const location = useLocation();

    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState(null);

    useEffect(() => {
        let active = true;

        async function checkAuth() {
            const token = localStorage.getItem("token");

            if (!token) {
                if (active) setLoading(false);
                return;
            }

            try {
                const result = await getMe();

                if (!active) return;

                const currentUser = result.data || result.user;
                
                if (
                    !currentUser ||
                    currentUser.status !== 1 ||
                    !["admin", "organizer"].includes(
                        currentUser.role_name
                    )
                ) {
                    throw new Error("Tài khoản không hợp lệ");
                }

                localStorage.setItem("userRole", currentUser.role_name);
                localStorage.setItem("userId", String(currentUser.user_id));
                localStorage.setItem("userName", currentUser.full_name);
                localStorage.setItem("userEmail", currentUser.email);
                localStorage.setItem("user", JSON.stringify({
                    ...currentUser,
                    role: currentUser.role_name
                }));

                setUser(currentUser);

            } catch (error) {
                if (active) {
                    logout();
                    setUser(null);
                }
            } finally {
                if (active) setLoading(false);
            }
        }

        checkAuth();

        return () => {
            active = false;
        };
    }, []);

    if (loading) {
        return (
            <div style={{ padding: "40px", textAlign: "center" }}>
                Đang xác thực tài khoản...
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (
        allowedRoles.length > 0 &&
        !allowedRoles.includes(user.role_name)
    ) {
        return (
            <Navigate
                to={`/${user.role_name}/dashboard`}
                replace
            />
        );
    }

    return children || <Outlet />;
}