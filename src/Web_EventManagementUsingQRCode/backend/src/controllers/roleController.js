const RoleModel = require("../models/roleModel");

// Xử lý yêu cầu lấy danh sách vai trò
async function getAllRoles(req, res) {

    try {
        const roles = await RoleModel.getAllRoles();

        return res.status(200).json({
            success: true,
            message: "Lấy danh sách vai trò thành công",
            total: roles.length,
            data: roles
        });

    } catch (error) {

        console.error("Loi lay danh sach vai tro:", error.message);

        return res.status(500).json({
            success: false,
            message: "Không thể lấy danh sách vai trò"
        });
    }
}

module.exports = {
    getAllRoles
};