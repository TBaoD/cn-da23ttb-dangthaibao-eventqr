const { pool } = require("../config/db");

// ==========================================
// LẤY THÔNG TIN SỰ KIỆN
// ==========================================

async function findEventById(
    eventId,
    connection = pool
) {
    const [rows] = await connection.execute(
        `
        SELECT
            event_id,
            organizer_id,
            title,
            location,
            start_time,
            end_time,
            status,
            max_participants,
            checkin_enabled,
            checkin_token_expires_at,

            (
                NOW() >= start_time
                AND NOW() < end_time
            ) AS is_running,

            (
                checkin_token_expires_at IS NOT NULL
                AND checkin_token_expires_at > NOW()
            ) AS qr_valid

        FROM events
        WHERE event_id = ?
        LIMIT 1
        `,
        [eventId]
    );

    return rows[0] || null;
}

// ==========================================
// KHÓA DÒNG SỰ KIỆN TRONG TRANSACTION
// ==========================================

async function findEventForUpdate(
    connection,
    eventId
) {
    const [rows] = await connection.execute(
        `
        SELECT
            event_id,
            organizer_id,
            title,
            start_time,
            end_time,
            status,
            checkin_enabled,
            checkin_token_hash,
            checkin_token_expires_at,

            (
                NOW() >= start_time
                AND NOW() < end_time
            ) AS is_running,

            (
                checkin_token_expires_at IS NOT NULL
                AND checkin_token_expires_at > NOW()
            ) AS qr_valid

        FROM events
        WHERE event_id = ?
        FOR UPDATE
        `,
        [eventId]
    );

    return rows[0] || null;
}

// ==========================================
// MỞ ĐIỂM DANH VÀ TẠO TOKEN QR
// ==========================================

async function updateQRToken(
    connection,
    eventId,
    tokenHash
) {
    const [result] = await connection.execute(
        `
        UPDATE events

        SET
            checkin_enabled = 1,
            checkin_token_hash = ?,

            checkin_token_expires_at = LEAST(
                DATE_ADD(NOW(), INTERVAL 5 MINUTE),
                end_time
            )

        WHERE event_id = ?
          AND status = 'published'
          AND NOW() >= start_time
          AND NOW() < end_time
        `,
        [tokenHash, eventId]
    );

    return result.affectedRows > 0;
}

// ==========================================
// ĐÓNG ĐIỂM DANH
// ==========================================

async function closeCheckin(
    connection,
    eventId
) {
    const [result] = await connection.execute(
        `
        UPDATE events

        SET
            checkin_enabled = 0,
            checkin_token_hash = NULL,
            checkin_token_expires_at = NULL

        WHERE event_id = ?
        `,
        [eventId]
    );

    return result.affectedRows > 0;
}

// ==========================================
// TÌM ĐĂNG KÝ THEO EVENT VÀ USER
// ==========================================

async function findRegistrationByUser(
    connection,
    eventId,
    userId
) {
    const [rows] = await connection.execute(
        `
        SELECT
            registration_id,
            event_id,
            user_id,
            status,
            registered_at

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

async function findRegistrationById(
    registrationId,
    connection = pool
) {
    const [rows] = await connection.execute(
        `
        SELECT
            registration_id,
            event_id,
            user_id,
            status,
            registered_at

        FROM registrations

        WHERE registration_id = ?

        LIMIT 1
        `,
        [registrationId]
    );

    return rows[0] || null;
}

// ==========================================
// KIỂM TRA ĐÃ ĐIỂM DANH CHƯA
// ==========================================

async function findCheckinByRegistration(
    connection,
    registrationId
) {
    const [rows] = await connection.execute(
        `
        SELECT
            checkin_id,
            registration_id,
            checked_by,
            checkin_method,
            checked_in_at,
            note

        FROM checkins

        WHERE registration_id = ?

        LIMIT 1
        `,
        [registrationId]
    );

    return rows[0] || null;
}

// ==========================================
// ĐIỂM DANH BẰNG QR - ANDROID
// ==========================================

async function createQRCheckin(
    connection,
    registrationId
) {
    const [result] = await connection.execute(
        `
        INSERT INTO checkins (
            registration_id,
            checked_by,
            checkin_method,
            checked_in_at,
            note
        )

        VALUES (
            ?,
            NULL,
            'qr',
            NOW(),
            NULL
        )
        `,
        [registrationId]
    );

    return result.insertId;
}

// ==========================================
// ĐIỂM DANH THỦ CÔNG - WEB
// ==========================================

async function createManualCheckin(
    connection,
    registrationId,
    checkedBy,
    note
) {
    const [result] = await connection.execute(
        `
        INSERT INTO checkins (
            registration_id,
            checked_by,
            checkin_method,
            checked_in_at,
            note
        )

        VALUES (
            ?,
            ?,
            'manual',
            NOW(),
            ?
        )
        `,
        [
            registrationId,
            checkedBy,
            note || null
        ]
    );

    return result.insertId;
}

// ==========================================
// LẤY CHI TIẾT ĐIỂM DANH
// ==========================================

async function findCheckinById(
    checkinId,
    connection = pool
) {
    const [rows] = await connection.execute(
        `
        SELECT
            c.checkin_id,
            c.registration_id,
            c.checked_by,
            c.checkin_method,
            c.checked_in_at,
            c.note,

            r.user_id,
            r.event_id,

            u.full_name,
            u.email,

            e.title AS event_title,
            e.location,

            manager.full_name AS checked_by_name

        FROM checkins c

        JOIN registrations r
            ON c.registration_id = r.registration_id

        JOIN users u
            ON r.user_id = u.user_id

        JOIN events e
            ON r.event_id = e.event_id

        LEFT JOIN users manager
            ON c.checked_by = manager.user_id

        WHERE c.checkin_id = ?

        LIMIT 1
        `,
        [checkinId]
    );

    return rows[0] || null;
}

// ==========================================
// DANH SÁCH NGƯỜI THAM GIA
// ==========================================

async function getEventParticipants(
    eventId,
    filters = {}
) {
    let sql = `
        SELECT
            r.registration_id,
            r.event_id,
            r.user_id,
            r.registered_at,

            u.full_name,
            u.email,
            u.phone,
            u.avatar_url,

            c.checkin_id,
            c.checked_in_at,
            c.checkin_method,
            c.note,

            manager.full_name AS checked_by_name,

            CASE
                WHEN c.checkin_id IS NOT NULL THEN 1
                ELSE 0
            END AS is_checked_in

        FROM registrations r

        JOIN users u
            ON r.user_id = u.user_id

        LEFT JOIN checkins c
            ON r.registration_id = c.registration_id

        LEFT JOIN users manager
            ON c.checked_by = manager.user_id

        WHERE r.event_id = ?
          AND r.status = 'registered'
    `;

    const params = [eventId];

    // Tìm kiếm người tham gia
    if (filters.search) {
        const keyword = `%${filters.search}%`;

        sql += `
            AND (
                u.full_name LIKE ?
                OR u.email LIKE ?
                OR u.phone LIKE ?
            )
        `;

        params.push(
            keyword,
            keyword,
            keyword
        );
    }

    // Lọc trạng thái điểm danh
    if (filters.checked_in === "1") {
        sql += " AND c.checkin_id IS NOT NULL";

    } else if (filters.checked_in === "0") {
        sql += " AND c.checkin_id IS NULL";
    }

    // Sắp xếp người chưa điểm danh lên trước
    sql += `
        ORDER BY
            is_checked_in ASC,
            u.full_name ASC
    `;

    const [rows] = await pool.execute(
        sql,
        params
    );

    return rows;
}

// ==========================================
// THỐNG KÊ ĐIỂM DANH
// ==========================================

async function getCheckinSummary(eventId) {
    const [rows] = await pool.execute(
        `
        SELECT
            COUNT(r.registration_id)
                AS total_registered,

            COUNT(c.checkin_id)
                AS total_checked_in,

            COUNT(r.registration_id)
                - COUNT(c.checkin_id)
                AS total_not_checked_in,

            COALESCE(
                SUM(c.checkin_method = 'qr'),
                0
            ) AS total_qr,

            COALESCE(
                SUM(c.checkin_method = 'manual'),
                0
            ) AS total_manual

        FROM registrations r

        LEFT JOIN checkins c
            ON r.registration_id = c.registration_id

        WHERE r.event_id = ?
          AND r.status = 'registered'
        `,
        [eventId]
    );

    return rows[0];
}

// ==========================================
// LỊCH SỬ ĐIỂM DANH - ANDROID
// ==========================================

async function getMyCheckins(userId) {
    const [rows] = await pool.execute(
        `
        SELECT
            c.checkin_id,
            c.registration_id,
            c.checkin_method,
            c.checked_in_at,

            e.event_id,
            e.title,
            e.description,
            e.location,
            e.start_time,
            e.end_time,
            e.image_url,
            e.status AS event_status

        FROM checkins c

        JOIN registrations r
            ON c.registration_id = r.registration_id

        JOIN events e
            ON r.event_id = e.event_id

        WHERE r.user_id = ?
          AND r.status = 'registered'

        ORDER BY c.checked_in_at DESC
        `,
        [userId]
    );

    return rows;
}

// ==========================================
// EXPORT
// ==========================================

module.exports = {
    findEventById,
    findEventForUpdate,
    updateQRToken,
    closeCheckin,
    findRegistrationByUser,
    findRegistrationById,
    findCheckinByRegistration,
    createQRCheckin,
    createManualCheckin,
    findCheckinById,
    getEventParticipants,
    getCheckinSummary,
    getMyCheckins
};