const { pool } = require("../config/db");

// ==========================================
// TẠO THÔNG BÁO CHO MỘT NGƯỜI DÙNG
// ==========================================

async function createNotification(
    data,
    connection = pool
) {
    const {
        user_id,
        event_id,
        title,
        content
    } = data;

    const [result] = await connection.execute(
        `
        INSERT INTO notifications (
            user_id,
            event_id,
            title,
            content,
            is_read,
            created_at
        )
        VALUES (?, ?, ?, ?, 0, NOW())
        `,
        [
            user_id,
            event_id ?? null,
            title,
            content
        ]
    );

    return result.insertId;
}

// ==========================================
// GỬI THÔNG BÁO CHO NGƯỜI ĐÃ ĐĂNG KÝ
// ==========================================

async function createEventNotifications(
    eventId,
    title,
    content,
    connection = pool
) {
    const [result] = await connection.execute(
        `
        INSERT INTO notifications (
            user_id,
            event_id,
            title,
            content,
            is_read,
            created_at
        )
        SELECT
            r.user_id,
            r.event_id,
            ?,
            ?,
            0,
            NOW()
        FROM registrations r
        WHERE r.event_id = ?
          AND r.status = 'registered'
        `,
        [
            title,
            content,
            eventId
        ]
    );

    return result.affectedRows;
}

// ==========================================
// LẤY DANH SÁCH THÔNG BÁO CÁ NHÂN
// ==========================================

async function getMyNotifications(
    userId,
    filters = {}
) {
    let sql = `
        SELECT
            n.notification_id,
            n.user_id,
            n.event_id,
            n.title,
            n.content,
            n.is_read,
            n.created_at,
            e.title AS event_title
        FROM notifications n
        LEFT JOIN events e
            ON n.event_id = e.event_id
        WHERE n.user_id = ?
    `;

    const params = [userId];

    if (
        filters.is_read === "0" ||
        filters.is_read === "1"
    ) {
        sql += " AND n.is_read = ?";

        params.push(Number(filters.is_read));
    }

    sql += `
        ORDER BY
            n.created_at DESC,
            n.notification_id DESC
        LIMIT ? OFFSET ?
    `;

    params.push(
        filters.limit ?? 20,
        filters.offset ?? 0
    );

    const [rows] = await pool.execute(
        sql,
        params
    );

    return rows;
}

// ==========================================
// ĐẾM TỔNG THÔNG BÁO
// ==========================================

async function countNotifications(
    userId,
    isRead
) {
    let sql = `
        SELECT COUNT(*) AS total
        FROM notifications
        WHERE user_id = ?
    `;

    const params = [userId];

    if (isRead === "0" || isRead === "1") {
        sql += " AND is_read = ?";
        params.push(Number(isRead));
    }

    const [rows] = await pool.execute(
        sql,
        params
    );

    return Number(rows[0].total);
}

// ==========================================
// ĐẾM THÔNG BÁO CHƯA ĐỌC
// ==========================================

async function countUnreadNotifications(userId) {
    return await countNotifications(
        userId,
        "0"
    );
}

// ==========================================
// XEM CHI TIẾT THÔNG BÁO
// ==========================================

async function findById(
    notificationId,
    userId
) {
    const [rows] = await pool.execute(
        `
        SELECT
            n.notification_id,
            n.user_id,
            n.event_id,
            n.title,
            n.content,
            n.is_read,
            n.created_at,
            e.title AS event_title
        FROM notifications n
        LEFT JOIN events e
            ON n.event_id = e.event_id
        WHERE n.notification_id = ?
          AND n.user_id = ?
        LIMIT 1
        `,
        [
            notificationId,
            userId
        ]
    );

    return rows[0] || null;
}

// ==========================================
// ĐÁNH DẤU MỘT THÔNG BÁO ĐÃ ĐỌC
// ==========================================

async function markAsRead(
    notificationId,
    userId
) {
    const [result] = await pool.execute(
        `
        UPDATE notifications
        SET is_read = 1
        WHERE notification_id = ?
          AND user_id = ?
          AND is_read = 0
        `,
        [
            notificationId,
            userId
        ]
    );

    return result.affectedRows;
}

// ==========================================
// ĐÁNH DẤU TẤT CẢ ĐÃ ĐỌC
// ==========================================

async function markAllAsRead(userId) {
    const [result] = await pool.execute(
        `
        UPDATE notifications
        SET is_read = 1
        WHERE user_id = ?
          AND is_read = 0
        `,
        [userId]
    );

    return result.affectedRows;
}

// ==========================================
// XÓA MỘT THÔNG BÁO
// ==========================================

async function deleteNotification(
    notificationId,
    userId
) {
    const [result] = await pool.execute(
        `
        DELETE FROM notifications
        WHERE notification_id = ?
          AND user_id = ?
        `,
        [
            notificationId,
            userId
        ]
    );

    return result.affectedRows > 0;
}

// ==========================================
// XÓA CÁC THÔNG BÁO ĐÃ ĐỌC
// ==========================================

async function deleteReadNotifications(userId) {
    const [result] = await pool.execute(
        `
        DELETE FROM notifications
        WHERE user_id = ?
          AND is_read = 1
        `,
        [userId]
    );

    return result.affectedRows;
}

// ==========================================
// EXPORT
// ==========================================

module.exports = {
    createNotification,
    createEventNotifications,
    getMyNotifications,
    countNotifications,
    countUnreadNotifications,
    findById,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    deleteReadNotifications
};