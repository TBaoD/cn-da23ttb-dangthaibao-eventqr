const { pool } = require("../config/db");

// Lấy danh sách vai trò
async function getAllRoles() {

    const [rows] = await pool.query(`
        SELECT
            role_id,
            role_name,
            description
        FROM roles
        ORDER BY role_id ASC
    `);

    return rows;
}

module.exports = {
    getAllRoles
};