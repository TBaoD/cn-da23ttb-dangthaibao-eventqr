const { pool } = require("../config/db");

// ==========================================
// 1. TÌM NGƯỜI DÙNG THEO EMAIL
// ==========================================

async function findByEmail(email) {

    const [rows] = await pool.query(
        `SELECT
            u.user_id,
            u.full_name,
            u.email,
            u.password_hash,
            u.phone,
            u.avatar_url,
            u.status,
            u.role_id,
            r.role_name
        FROM users u
        JOIN roles r ON u.role_id = r.role_id
        WHERE u.email = ?
        LIMIT 1`,
        [email]
    );

    return rows[0] || null;
}

// ==========================================
// 2. TÌM NGƯỜI DÙNG THEO ID
// ==========================================

async function findById(userId) {

    const [rows] = await pool.query(
        `SELECT
            u.user_id,
            u.full_name,
            u.email,
            u.phone,
            u.avatar_url,
            u.status,
            u.role_id,
            r.role_name,
            u.created_at,
            u.updated_at
        FROM users u
        JOIN roles r ON u.role_id = r.role_id
        WHERE u.user_id = ?
        LIMIT 1`,
        [userId]
    );

    return rows[0] || null;
}

// ==========================================
// 3. TÌM VAI TRÒ THEO TÊN
// ==========================================

async function findRoleByName(roleName) {

    const [rows] = await pool.query(
        `SELECT
            role_id,
            role_name
        FROM roles
        WHERE role_name = ?
        LIMIT 1`,
        [roleName]
    );

    return rows[0] || null;
}

// ==========================================
// 4. ĐĂNG KÝ TÀI KHOẢN
// ==========================================

async function createUser(user) {

    const [result] = await pool.query(
        `INSERT INTO users (
            role_id,
            full_name,
            email,
            password_hash,
            phone,
            status
        ) VALUES (?, ?, ?, ?, ?, 1)`,
        [
            user.role_id,
            user.full_name,
            user.email,
            user.password_hash,
            user.phone ?? null
        ]
    );

    return result.insertId;
}

// ==========================================
// 5. ĐỔI MẬT KHẨU CÁ NHÂN
// ==========================================

async function updatePassword(
    userId,
    passwordHash,
    oldPasswordHash
) {

    const [result] = await pool.query(
        `UPDATE users
        SET password_hash = ?
        WHERE user_id = ?
        AND password_hash = ?
        AND status = 1`,
        [
            passwordHash,
            userId,
            oldPasswordHash
        ]
    );

    return result.affectedRows > 0;
}

// ==========================================
// 6. LẤY DANH SÁCH NGƯỜI DÙNG
// ==========================================

async function getAllUsers(filters = {}) {

    let sql = `
        SELECT
            u.user_id,
            u.full_name,
            u.email,
            u.phone,
            u.avatar_url,
            u.status,
            u.role_id,
            r.role_name,
            u.created_at,
            u.updated_at
        FROM users u
        JOIN roles r ON u.role_id = r.role_id
        WHERE 1 = 1
    `;

    const params = [];

    // Tìm kiếm theo tên, email, số điện thoại
    if (filters.search) {

        const keyword = `%${filters.search}%`;

        sql += `
            AND (
                u.full_name LIKE ?
                OR u.email LIKE ?
                OR u.phone LIKE ?
            )
        `;

        params.push(keyword, keyword, keyword);
    }

    // Lọc theo vai trò
    if (filters.role) {

        sql += " AND r.role_name = ?";

        params.push(filters.role);
    }

    // Lọc theo trạng thái
    if (
        filters.status !== undefined &&
        filters.status !== ""
    ) {

        sql += " AND u.status = ?";

        params.push(Number(filters.status));
    }

    sql += " ORDER BY u.user_id DESC";

    const [rows] = await pool.query(sql, params);

    return rows;
}

// ==========================================
// 7. TÌM VAI TRÒ THEO ID
// ==========================================

async function findRoleById(roleId) {

    const [rows] = await pool.query(
        `SELECT
            role_id,
            role_name
        FROM roles
        WHERE role_id = ?
        LIMIT 1`,
        [roleId]
    );

    return rows[0] || null;
}

// ==========================================
// 8. THÊM NGƯỜI DÙNG BỞI ADMIN
// ==========================================

async function createUserByAdmin(user) {

    const [result] = await pool.query(
        `INSERT INTO users (
            role_id,
            full_name,
            email,
            password_hash,
            phone,
            status
        ) VALUES (?, ?, ?, ?, ?, ?)`,
        [
            user.role_id,
            user.full_name,
            user.email,
            user.password_hash,
            user.phone ?? null,
            user.status
        ]
    );

    return result.insertId;
}

// ==========================================
// 9. CẬP NHẬT THÔNG TIN NGƯỜI DÙNG
// ==========================================

async function updateUser(userId, user) {

    const [result] = await pool.query(
        `UPDATE users
        SET full_name = ?,
            email = ?,
            phone = ?
        WHERE user_id = ?`,
        [
            user.full_name,
            user.email,
            user.phone ?? null,
            userId
        ]
    );

    return result.affectedRows > 0;
}

// ==========================================
// CẬP NHẬT HỒ SƠ CÁ NHÂN (không cập nhật email/vai trò/trạng thái)
// ==========================================

async function updateOwnProfile(userId, profile) {

    const [result] = await pool.query(
        `UPDATE users
        SET full_name = ?,
            phone = ?
        WHERE user_id = ? AND status = 1`,
        [
            profile.full_name,
            profile.phone ?? null,
            userId
        ]
    );

    return result.affectedRows > 0;
}

// ==========================================
// 10. CẬP NHẬT TRẠNG THÁI TÀI KHOẢN
// ==========================================

async function updateStatus(userId, status) {

    const [result] = await pool.query(
        `UPDATE users
        SET status = ?
        WHERE user_id = ?`,
        [
            status,
            userId
        ]
    );

    return result.affectedRows > 0;
}

// ==========================================
// 11. CẬP NHẬT VAI TRÒ
// ==========================================

async function updateRole(userId, roleId) {

    const [result] = await pool.query(
        `UPDATE users
        SET role_id = ?
        WHERE user_id = ?`,
        [
            roleId,
            userId
        ]
    );

    return result.affectedRows > 0;
}

// ==========================================
// 12. ADMIN ĐẶT LẠI MẬT KHẨU
// ==========================================

async function resetPassword(userId, passwordHash) {

    const [result] = await pool.query(
        `UPDATE users
        SET password_hash = ?
        WHERE user_id = ?`,
        [
            passwordHash,
            userId
        ]
    );

    return result.affectedRows > 0;
}

// ==========================================
// 13. XÓA NGƯỜI DÙNG
// ==========================================

async function deleteUser(userId) {

    const [result] = await pool.query(
        `DELETE FROM users
        WHERE user_id = ?`,
        [userId]
    );

    return result.affectedRows > 0;
}

// ==========================================
// EXPORT CÁC HÀM
// ==========================================

module.exports = {

    // Các hàm xác thực
    findByEmail,
    findById,
    findRoleByName,
    createUser,
    updatePassword,

    // Các hàm quản lý người dùng
    getAllUsers,
    findRoleById,
    createUserByAdmin,
    updateUser,
    updateOwnProfile,
    updateStatus,
    updateRole,
    resetPassword,
    deleteUser
};