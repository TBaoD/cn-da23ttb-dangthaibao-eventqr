const { pool } = require("../config/db");

// ==========================================
// CÂU TRUY VẤN DÙNG CHUNG
// ==========================================

const eventSelect = `
    SELECT
        e.event_id,
        e.organizer_id,
        u.full_name AS organizer_name,
        e.title,
        e.description,
        e.location,
        e.start_time,
        e.end_time,
        e.registration_deadline,
        e.max_participants,
        e.image_url,
        e.status,
        e.checkin_enabled,
        e.created_at,
        e.updated_at,

        (
            SELECT COUNT(*)
            FROM registrations r
            WHERE r.event_id = e.event_id
            AND r.status = 'registered'
        ) AS registered_count,

        (
            SELECT COUNT(*)
            FROM checkins c
            INNER JOIN registrations r
                ON c.registration_id = r.registration_id
            WHERE r.event_id = e.event_id
        ) AS checkin_count

    FROM events e

    INNER JOIN users u
        ON e.organizer_id = u.user_id
`;

// ==========================================
// LẤY DANH SÁCH SỰ KIỆN
// ==========================================

async function getAllEvents(filters = {}) {

    let sql = eventSelect + " WHERE 1 = 1";

    const params = [];

    // Tìm kiếm
    if (filters.search) {

        const keyword = `%${filters.search}%`;

        sql += `
            AND (
                e.title LIKE ?
                OR e.location LIKE ?
                OR u.full_name LIKE ?
            )
        `;

        params.push(
            keyword,
            keyword,
            keyword
        );
    }

    // Lọc trạng thái
    if (filters.status) {

        sql += " AND e.status = ?";

        params.push(filters.status);
    }

    // Lọc theo người tổ chức
    if (filters.organizer_id !== undefined) {

        sql += " AND e.organizer_id = ?";

        params.push(filters.organizer_id);
    }

    sql += " ORDER BY e.created_at DESC, e.event_id DESC";

    const [rows] = await pool.execute(
        sql,
        params
    );

    return rows;
}

// ==========================================
// LẤY CHI TIẾT SỰ KIỆN
// ==========================================

async function findById(eventId) {

    const sql = eventSelect + `
        WHERE e.event_id = ?
        LIMIT 1
    `;

    const [rows] = await pool.execute(
        sql,
        [eventId]
    );

    return rows[0] || null;
}

// ==========================================
// TẠO SỰ KIỆN
// ==========================================

async function createEvent(event) {

    const sql = `
        INSERT INTO events (
            organizer_id,
            title,
            description,
            location,
            start_time,
            end_time,
            registration_deadline,
            max_participants,
            image_url,
            status
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const [result] = await pool.execute(sql, [
        event.organizer_id,
        event.title,
        event.description ?? null,
        event.location,
        event.start_time,
        event.end_time,
        event.registration_deadline ?? null,
        event.max_participants,
        event.image_url ?? null,
        event.status || "draft"
    ]);

    return result.insertId;
}

// ==========================================
// CẬP NHẬT SỰ KIỆN
// ==========================================

async function updateEvent(eventId, event) {

    const sql = `
        UPDATE events
        SET
            title = ?,
            description = ?,
            location = ?,
            start_time = ?,
            end_time = ?,
            registration_deadline = ?,
            max_participants = ?,
            image_url = ?
        WHERE event_id = ?
        AND organizer_id = ?
        AND status IN ('draft', 'published')
    `;

    const [result] = await pool.execute(sql, [
        event.title,
        event.description ?? null,
        event.location,
        event.start_time,
        event.end_time,
        event.registration_deadline ?? null,
        event.max_participants,
        event.image_url ?? null,
        eventId,
        event.organizer_id
    ]);

    return result.affectedRows > 0;
}

// ==========================================
// CẬP NHẬT TRẠNG THÁI
// ==========================================

async function updateStatus(
    eventId,
    status,
    currentStatus,
    organizerId
) {

    const sql = `
        UPDATE events
        SET
            status = ?,

            checkin_enabled =
                CASE
                    WHEN ? IN ('cancelled', 'completed')
                    THEN 0
                    ELSE checkin_enabled
                END,

            checkin_token_hash =
                CASE
                    WHEN ? IN ('cancelled', 'completed')
                    THEN NULL
                    ELSE checkin_token_hash
                END,

            checkin_token_expires_at =
                CASE
                    WHEN ? IN ('cancelled', 'completed')
                    THEN NULL
                    ELSE checkin_token_expires_at
                END

        WHERE event_id = ?
        AND status = ?
        AND organizer_id = ?
    `;

    const [result] = await pool.execute(sql, [
        status,
        status,
        status,
        status,
        eventId,
        currentStatus,
        organizerId
    ]);

    return result.affectedRows > 0;
}

// ==========================================
// ĐẾM TỔNG SỐ BẢN GHI ĐĂNG KÝ
// ==========================================

async function countRegistrations(eventId) {

    const sql = `
        SELECT COUNT(*) AS total
        FROM registrations
        WHERE event_id = ?
    `;

    const [rows] = await pool.execute(
        sql,
        [eventId]
    );

    return Number(rows[0].total);
}

// ==========================================
// ĐẾM SỐ NGƯỜI ĐANG ĐĂNG KÝ
// ==========================================

async function countActiveRegistrations(eventId) {

    const sql = `
        SELECT COUNT(*) AS total
        FROM registrations
        WHERE event_id = ?
        AND status = 'registered'
    `;

    const [rows] = await pool.execute(
        sql,
        [eventId]
    );

    return Number(rows[0].total);
}

// ==========================================
// XÓA SỰ KIỆN
// ==========================================

async function deleteEvent(eventId, organizerId) {

    const sql = `
        DELETE FROM events
        WHERE event_id = ?
        AND organizer_id = ?
        AND status = 'draft'
    `;

    const [result] = await pool.execute(
        sql,
        [eventId, organizerId]
    );

    return result.affectedRows > 0;
}

// ==========================================
// KHÓA SỰ KIỆN TRONG TRANSACTION
// ==========================================

async function findEventForUpdate(
    connection,
    eventId
) {

    const [rows] = await connection.execute(
        `
        SELECT *
        FROM events
        WHERE event_id = ?
        FOR UPDATE
        `,
        [eventId]
    );

    return rows[0] || null;
}
// ==========================================
// CẬP NHẬT SỰ KIỆN TRONG TRANSACTION
// ==========================================

async function updateEventInTransaction(
    connection,
    eventId,
    data
) {

    const [result] = await connection.execute(
        `
        UPDATE events
        SET
            title = ?,
            description = ?,
            location = ?,
            start_time = ?,
            end_time = ?,
            registration_deadline = ?,
            max_participants = ?,
            image_url = ?,
            updated_at = NOW()
        WHERE event_id = ?
        AND status IN ('draft', 'published')
        `,
        [
            data.title,
            data.description ?? null,
            data.location,
            data.start_time,
            data.end_time,
            data.registration_deadline ?? null,
            data.max_participants,
            data.image_url ?? null,
            eventId
        ]
    );

    return result.affectedRows > 0;
}
// ==========================================
// CẬP NHẬT TRẠNG THÁI SỰ KIỆN
// ==========================================

async function updateStatusInTransaction(
    connection,
    eventId,
    status
) {

    const [result] = await connection.execute(
        `
        UPDATE events
        SET
            status = ?,

            checkin_enabled = CASE
                WHEN ? IN ('cancelled', 'completed')
                THEN 0
                ELSE checkin_enabled
            END,

            checkin_token_hash = CASE
                WHEN ? IN ('cancelled', 'completed')
                THEN NULL
                ELSE checkin_token_hash
            END,

            checkin_token_expires_at = CASE
                WHEN ? IN ('cancelled', 'completed')
                THEN NULL
                ELSE checkin_token_expires_at
            END,

            updated_at = NOW()

        WHERE event_id = ?
        `,
        [
            status,
            status,
            status,
            status,
            eventId
        ]
    );

    return result.affectedRows > 0;
}
// ==========================================
// ĐẾM SỐ LƯỢNG ĐĂNG KÝ TRONG TRANSACTION
// ==========================================

async function countActiveRegistrationsInTransaction(
    connection,
    eventId
) {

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
// EXPORT
// ==========================================

module.exports = {
    getAllEvents,
    findById,
    createEvent,
    updateEvent,
    updateStatus,
    countRegistrations,
    countActiveRegistrations,
    deleteEvent,
    findEventForUpdate,
    updateEventInTransaction,
    updateStatusInTransaction,
    countActiveRegistrationsInTransaction
};