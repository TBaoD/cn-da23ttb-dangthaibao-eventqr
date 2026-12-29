const { pool } = require("../config/db");

// ==========================================
// KHÓA DÒNG SỰ KIỆN
// ==========================================

async function findEventForUpdate(connection, eventId) {
    const [rows] = await connection.execute(
        `
        SELECT
            event_id,
            organizer_id,
            title,
            start_time,
            end_time,
            registration_deadline,
            max_participants,
            status,

            (start_time > NOW()) AS not_started,

            (
                registration_deadline IS NULL
                OR registration_deadline >= NOW()
            ) AS registration_open

        FROM events
        WHERE event_id = ?
        FOR UPDATE
        `,
        [eventId]
    );

    return rows[0] || null;
}

// ==========================================
// TÌM ĐĂNG KÝ THEO EVENT VÀ USER
// ==========================================

async function findByEventAndUser(
    eventId,
    userId,
    connection = pool
) {
    const [rows] = await connection.execute(
        `
        SELECT *
        FROM registrations
        WHERE event_id = ?
          AND user_id = ?
        LIMIT 1
        `,
        [eventId, userId]
    );

    return rows[0] || null;
}

// ==========================================
// TÌM ĐĂNG KÝ THEO ID
// ==========================================

async function findById(
    registrationId,
    connection = pool
) {
    const [rows] = await connection.execute(
        `
        SELECT
            r.registration_id,
            r.event_id,
            r.user_id,
            r.status,
            r.registered_at,
            r.cancelled_at,

            e.title,
            e.location,
            e.start_time,
            e.end_time,
            e.status AS event_status,

            c.checkin_id,
            c.checked_in_at

        FROM registrations r

        JOIN events e
            ON r.event_id = e.event_id

        LEFT JOIN checkins c
            ON r.registration_id = c.registration_id

        WHERE r.registration_id = ?
        LIMIT 1
        `,
        [registrationId]
    );

    return rows[0] || null;
}

// ==========================================
// ĐẾM SỐ NGƯỜI ĐÃ ĐĂNG KÝ
// ==========================================

async function countRegistered(connection, eventId) {
    const [rows] = await connection.execute(
        `
        SELECT COUNT(*) AS total
        FROM registrations
        WHERE event_id = ?
          AND status = 'registered'
        `,
        [eventId]
    );

    return Number(rows[0].total);
}

// ==========================================
// TẠO ĐĂNG KÝ
// ==========================================

async function createRegistration(
    connection,
    eventId,
    userId
) {
    const [result] = await connection.execute(
        `
        INSERT INTO registrations (
            event_id,
            user_id,
            status,
            registered_at,
            cancelled_at
        )
        VALUES (?, ?, 'registered', NOW(), NULL)
        `,
        [eventId, userId]
    );

    return result.insertId;
}

// ==========================================
// ĐĂNG KÝ LẠI
// ==========================================

async function reactivateRegistration(
    connection,
    registrationId
) {
    const [result] = await connection.execute(
        `
        UPDATE registrations
        SET
            status = 'registered',
            registered_at = NOW(),
            cancelled_at = NULL
        WHERE registration_id = ?
          AND status = 'cancelled'
        `,
        [registrationId]
    );

    return result.affectedRows > 0;
}

// ==========================================
// HỦY ĐĂNG KÝ
// ==========================================

async function cancelRegistration(
    connection,
    registrationId,
    userId
) {
    const [result] = await connection.execute(
        `
        UPDATE registrations
        SET
            status = 'cancelled',
            cancelled_at = NOW()
        WHERE registration_id = ?
          AND user_id = ?
          AND status = 'registered'
        `,
        [registrationId, userId]
    );

    return result.affectedRows > 0;
}

// ==========================================
// KIỂM TRA ĐIỂM DANH
// ==========================================

async function hasCheckin(
    connection,
    registrationId
) {
    const [rows] = await connection.execute(
        `
        SELECT checkin_id
        FROM checkins
        WHERE registration_id = ?
        LIMIT 1
        `,
        [registrationId]
    );

    return rows.length > 0;
}

// ==========================================
// SỰ KIỆN ĐÃ ĐĂNG KÝ - ANDROID
// ==========================================

async function getMyRegistrations(
    userId,
    filters = {}
) {
    let sql = `
        SELECT
            r.registration_id,
            r.event_id,
            r.user_id,
            r.status AS registration_status,
            r.registered_at,
            r.cancelled_at,

            e.title,
            e.description,
            e.location,
            e.start_time,
            e.end_time,
            e.registration_deadline,
            e.max_participants,
            e.image_url,
            e.status AS event_status,
            e.checkin_enabled,

            u.full_name AS organizer_name,

            c.checkin_id,
            c.checked_in_at,
            c.checkin_method

        FROM registrations r

        JOIN events e
            ON r.event_id = e.event_id

        JOIN users u
            ON e.organizer_id = u.user_id

        LEFT JOIN checkins c
            ON r.registration_id = c.registration_id

        WHERE r.user_id = ?
    `;

    const params = [userId];

    if (filters.status) {
        sql += " AND r.status = ?";
        params.push(filters.status);
    }

    if (filters.search) {
        const keyword = `%${filters.search}%`;

        sql += `
            AND (
                e.title LIKE ?
                OR e.location LIKE ?
            )
        `;

        params.push(keyword, keyword);
    }

    if (filters.checked_in === "1") {
        sql += " AND c.checkin_id IS NOT NULL";
    } else if (filters.checked_in === "0") {
        sql += " AND c.checkin_id IS NULL";
    }

    sql += " ORDER BY r.registered_at DESC";

    const [rows] = await pool.execute(sql, params);

    return rows;
}

// ==========================================
// SỰ KIỆN ĐÃ THAM GIA - ANDROID
// ==========================================

async function getMyAttendedEvents(userId) {
    const [rows] = await pool.execute(
        `
        SELECT
            r.registration_id,
            r.event_id,

            e.title,
            e.description,
            e.location,
            e.start_time,
            e.end_time,
            e.image_url,
            e.status AS event_status,

            u.full_name AS organizer_name,

            c.checkin_id,
            c.checked_in_at,
            c.checkin_method,

            rv.review_id,
            rv.rating,
            rv.comment

        FROM registrations r

        JOIN events e
            ON r.event_id = e.event_id

        JOIN users u
            ON e.organizer_id = u.user_id

        JOIN checkins c
            ON r.registration_id = c.registration_id

        LEFT JOIN reviews rv
            ON c.checkin_id = rv.checkin_id

        WHERE r.user_id = ?
          AND r.status = 'registered'

        ORDER BY c.checked_in_at DESC
        `,
        [userId]
    );

    return rows;
}

// ==========================================
// DANH SÁCH NGƯỜI ĐĂNG KÝ - WEB
// ==========================================

async function getEventRegistrations(
    eventId,
    filters = {}
) {
    let sql = `
        SELECT
            r.registration_id,
            r.event_id,
            r.user_id,
            r.status AS registration_status,
            r.registered_at,
            r.cancelled_at,

            u.full_name,
            u.email,
            u.phone,
            u.avatar_url,

            c.checkin_id,
            c.checked_in_at,
            c.checkin_method,

            CASE
                WHEN c.checkin_id IS NOT NULL THEN 1
                ELSE 0
            END AS is_checked_in

        FROM registrations r

        JOIN users u
            ON r.user_id = u.user_id

        LEFT JOIN checkins c
            ON r.registration_id = c.registration_id

        WHERE r.event_id = ?
    `;

    const params = [eventId];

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

    if (filters.status) {
        sql += " AND r.status = ?";
        params.push(filters.status);
    }

    if (filters.checked_in === "1") {
        sql += " AND c.checkin_id IS NOT NULL";
    } else if (filters.checked_in === "0") {
        sql += " AND c.checkin_id IS NULL";
    }

    sql += " ORDER BY r.registered_at DESC";

    const [rows] = await pool.execute(sql, params);

    return rows;
}

// ==========================================
// TÌM SỰ KIỆN THEO ID
// ==========================================

async function findEventById(eventId) {
    const [rows] = await pool.execute(
        `
        SELECT
            event_id,
            organizer_id,
            title,
            status,
            max_participants

        FROM events
        WHERE event_id = ?
        LIMIT 1
        `,
        [eventId]
    );

    return rows[0] || null;
}

// ==========================================
// EXPORT
// ==========================================

module.exports = {
    findEventForUpdate,
    findByEventAndUser,
    findById,
    countRegistered,
    createRegistration,
    reactivateRegistration,
    cancelRegistration,
    hasCheckin,
    getMyRegistrations,
    getMyAttendedEvents,
    getEventRegistrations,
    findEventById
};