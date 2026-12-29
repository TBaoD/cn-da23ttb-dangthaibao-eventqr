function authorize(...allowedRoles) {

    return (req, res, next) => {

        if (!req.user) {

            return res.status(401).json({
                success: false,
                message: "Bạn chưa đăng nhập"
            });
        }

        // Chuẩn hóa tên vai trò để tránh lỗi khác biệt chữ hoa/chữ thường
        // giữa dữ liệu MySQL và danh sách quyền của API.
        const currentRole = String(req.user.role_name || "")
            .trim()
            .toLowerCase();

        const normalizedAllowedRoles = allowedRoles.map(role =>
            String(role).trim().toLowerCase()
        );

        if (!normalizedAllowedRoles.includes(currentRole)) {

            return res.status(403).json({
                success: false,
                message: "Bạn không có quyền thực hiện chức năng này"
            });
        }

        next();
    };
}

module.exports = {
    authorize
};