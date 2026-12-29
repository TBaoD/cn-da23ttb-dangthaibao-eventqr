const { pool } = require("../config/db");

// ==========================================
// THỐNG KÊ NGƯỜI DÙNG - ADMIN
// ==========================================

async function getUserSummary() {
    const [rows] = await pool.execute(
        `
        SELECT
            COUNT(u.user_id) AS total_users,

            COALESCE(SUM(
                u.status = 1
            ), 0) AS active_users,

            COALESCE(SUM(
                u.status = 0
            ), 0) AS inactive_users,

            COALESCE(SUM(
                r.role_name = 'admin'
            ), 0) AS total_admins,

            COALESCE(SUM(
                r.role_name = 'organizer'
            ), 0) AS total_organizers,

            COALESCE(SUM(
                r.role_name = 'user'
            ), 0) AS total_students

        FROM users u

        JOIN roles r
            ON u.role_id = r.role_id
        `
    );

    return rows[0];
}

// ==========================================
// THỐNG KÊ TỔNG QUAN SỰ KIỆN
// ==========================================

async function getEventSummary(
    organizerId = null
) {
    let sql = `
        SELECT
            COUNT(e.event_id) AS total_events,

            COALESCE(SUM(
                e.status = 'draft'
            ), 0) AS total_draft,

            COALESCE(SUM(
                e.status = 'published'
            ), 0) AS total_published,

            COALESCE(SUM(
                e.status = 'published'
                AND e.start_time > NOW()
            ), 0) AS total_upcoming,

            COALESCE(SUM(
                e.status = 'published'
                AND e.start_time <= NOW()
                AND e.end_time > NOW()
            ), 0) AS total_running,

            COALESCE(SUM(
                e.status = 'completed'
                OR (
                    e.status = 'published'
                    AND e.end_time <= NOW()
                )
            ), 0) AS total_ended,

            COALESCE(SUM(
                e.status = 'completed'
            ), 0) AS total_completed,

            COALESCE(SUM(
                e.status = 'cancelled'
            ), 0) AS total_cancelled

        FROM events e

        WHERE 1 = 1
    `;

    const params = [];

    if (organizerId !== null) {
        sql += " AND e.organizer_id = ?";
        params.push(organizerId);
    }

    const [rows] = await pool.execute(
        sql,
        params
    );

    return rows[0];
}

// ==========================================
// THỐNG KÊ ĐĂNG KÝ VÀ ĐIỂM DANH
// ==========================================

async function getParticipationSummary(
    organizerId = null
) {
    let sql = `
        SELECT
            COUNT(r.registration_id)
                AS total_registered,

            COUNT(DISTINCT r.user_id)
                AS total_participants,

            COUNT(c.checkin_id)
                AS total_checked_in,

            COUNT(r.registration_id)
                - COUNT(c.checkin_id)
                AS total_not_checked_in,

            COUNT(DISTINCT CASE
                WHEN c.checkin_id IS NOT NULL
                THEN r.user_id
            END) AS total_attended_users,

            COALESCE(SUM(
                c.checkin_method = 'qr'
            ), 0) AS total_qr,

            COALESCE(SUM(
                c.checkin_method = 'manual'
            ), 0) AS total_manual

        FROM registrations r

        JOIN events e
            ON r.event_id = e.event_id

        LEFT JOIN checkins c
            ON r.registration_id = c.registration_id

        WHERE r.status = 'registered'
    `;

    const params = [];

    if (organizerId !== null) {
        sql += " AND e.organizer_id = ?";
        params.push(organizerId);
    }

    const [rows] = await pool.execute(
        sql,
        params
    );

    return rows[0];
}

// ==========================================
// THỐNG KÊ ĐĂNG KÝ ĐÃ HỦY
// ==========================================

async function getCancelledRegistrations(
    organizerId = null
) {
    let sql = `
        SELECT
            COUNT(r.registration_id)
                AS total_cancelled_registrations

        FROM registrations r

        JOIN events e
            ON r.event_id = e.event_id

        WHERE r.status = 'cancelled'
    `;

    const params = [];

    if (organizerId !== null) {
        sql += " AND e.organizer_id = ?";
        params.push(organizerId);
    }

    const [rows] = await pool.execute(
        sql,
        params
    );

    return rows[0];
}

// ==========================================
// DANH SÁCH THỐNG KÊ THEO SỰ KIỆN
// ==========================================

async function getEventStatistics(
    organizerId = null,
    filters = {}
) {
    let sql = `
        SELECT
            e.event_id,
            e.title,
            e.location,
            e.organizer_id,
            e.start_time,
            e.end_time,
            e.status,
            e.max_participants,

            u.full_name AS organizer_name,

            COUNT(r.registration_id)
                AS total_registered,

            COUNT(c.checkin_id)
                AS total_checked_in,

            COUNT(r.registration_id)
                - COUNT(c.checkin_id)
                AS total_not_checked_in,

            COALESCE(SUM(
                c.checkin_method = 'qr'
            ), 0) AS total_qr,

            COALESCE(SUM(
                c.checkin_method = 'manual'
            ), 0) AS total_manual,

            CASE
                WHEN COUNT(r.registration_id) = 0
                THEN 0

                ELSE ROUND(
                    COUNT(c.checkin_id)
                    * 100.0
                    / COUNT(r.registration_id),
                    2
                )
            END AS checkin_rate,

            COUNT(rv.review_id)
                AS total_reviews,

            COALESCE(
                ROUND(AVG(rv.rating), 2),
                0
            ) AS average_rating

        FROM events e

        JOIN users u
            ON e.organizer_id = u.user_id

        LEFT JOIN registrations r
            ON e.event_id = r.event_id
            AND r.status = 'registered'

        LEFT JOIN checkins c
            ON r.registration_id = c.registration_id

        LEFT JOIN reviews rv
            ON c.checkin_id = rv.checkin_id

        WHERE 1 = 1
    `;

    const params = [];

    // Giới hạn sự kiện của Organizer
    if (organizerId !== null) {
        sql += " AND e.organizer_id = ?";
        params.push(organizerId);
    }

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

    // Lọc thời gian bắt đầu
    if (filters.from_date) {
        sql += " AND e.start_time >= ?";
        params.push(filters.from_date);
    }

    if (filters.to_date) {
        sql += `
            AND e.start_time <
                DATE_ADD(?, INTERVAL 1 DAY)
        `;

        params.push(filters.to_date);
    }

    // Lọc theo ID sự kiện
    if (filters.event_id) {
        sql += " AND e.event_id = ?";
        params.push(filters.event_id);
    }

    sql += `
        GROUP BY
            e.event_id,
            e.title,
            e.location,
            e.organizer_id,
            e.start_time,
            e.end_time,
            e.status,
            e.max_participants,
            u.full_name

        ORDER BY e.start_time DESC
    `;

    const [rows] = await pool.execute(
        sql,
        params
    );

    return rows;
}

// ==========================================
// THỐNG KÊ CHI TIẾT MỘT SỰ KIỆN
// ==========================================

async function getEventStatisticsById(
    eventId,
    organizerId = null
) {
    const rows = await getEventStatistics(
        organizerId,
        {
            event_id: eventId
        }
    );

    return rows[0] || null;
}

// ==========================================
// THỐNG KÊ SỰ KIỆN THEO THÁNG
// ==========================================

async function getMonthlyEvents(
    year,
    organizerId = null
) {
    let sql = `
        SELECT
            MONTH(e.created_at) AS month,
            COUNT(e.event_id) AS total_events

        FROM events e

        WHERE e.created_at >= ?
          AND e.created_at < ?
    `;

    const params = [
        year + "-01-01",
        (year + 1) + "-01-01"
    ];

    if (organizerId !== null) {
        sql += " AND e.organizer_id = ?";
        params.push(organizerId);
    }

    sql += `
        GROUP BY MONTH(e.created_at)
        ORDER BY month ASC
    `;

    const [rows] = await pool.execute(
        sql,
        params
    );

    return rows;
}

// ==========================================
// THỐNG KÊ ĐĂNG KÝ THEO THÁNG
// ==========================================

async function getMonthlyRegistrations(
    year,
    organizerId = null
) {
    let sql = `
        SELECT
            MONTH(r.registered_at) AS month,

            COUNT(r.registration_id)
                AS total_registrations

        FROM registrations r

        JOIN events e
            ON r.event_id = e.event_id

        WHERE r.registered_at >= ?
          AND r.registered_at < ?
          AND r.status = 'registered'
    `;

    const params = [
        year + "-01-01",
        (year + 1) + "-01-01"
    ];

    if (organizerId !== null) {
        sql += " AND e.organizer_id = ?";
        params.push(organizerId);
    }

    sql += `
        GROUP BY MONTH(r.registered_at)
        ORDER BY month ASC
    `;

    const [rows] = await pool.execute(
        sql,
        params
    );

    return rows;
}

// ==========================================
// THỐNG KÊ ĐIỂM DANH THEO THÁNG
// ==========================================

async function getMonthlyCheckins(
    year,
    organizerId = null
) {
    let sql = `
        SELECT
            MONTH(c.checked_in_at) AS month,

            COUNT(c.checkin_id)
                AS total_checkins,

            COALESCE(SUM(
                c.checkin_method = 'qr'
            ), 0) AS total_qr,

            COALESCE(SUM(
                c.checkin_method = 'manual'
            ), 0) AS total_manual

        FROM checkins c

        JOIN registrations r
            ON c.registration_id = r.registration_id

        JOIN events e
            ON r.event_id = e.event_id

        WHERE c.checked_in_at >= ?
          AND c.checked_in_at < ?
    `;

    const params = [
        year + "-01-01",
        (year + 1) + "-01-01"
    ];

    if (organizerId !== null) {
        sql += " AND e.organizer_id = ?";
        params.push(organizerId);
    }

    sql += `
        GROUP BY MONTH(c.checked_in_at)
        ORDER BY month ASC
    `;

    const [rows] = await pool.execute(
        sql,
        params
    );

    return rows;
}

// ==========================================
// SỰ KIỆN SẮP DIỄN RA
// ==========================================

async function getUpcomingEvents(
    organizerId = null
) {
    let sql = `
        SELECT
            e.event_id,
            e.title,
            e.location,
            e.start_time,
            e.end_time,
            e.max_participants,
            e.status,

            u.full_name AS organizer_name,

            (
                SELECT COUNT(*)
                FROM registrations r

                WHERE r.event_id = e.event_id
                  AND r.status = 'registered'
            ) AS total_registered

        FROM events e

        JOIN users u
            ON e.organizer_id = u.user_id

        WHERE e.status = 'published'
          AND e.start_time > NOW()
    `;

    const params = [];

    if (organizerId !== null) {
        sql += " AND e.organizer_id = ?";
        params.push(organizerId);
    }

    sql += `
        ORDER BY e.start_time ASC
        LIMIT 5
    `;

    const [rows] = await pool.execute(
        sql,
        params
    );

    return rows;
}

// ==========================================
// HOẠT ĐỘNG ĐIỂM DANH GẦN ĐÂY
// ==========================================

async function getRecentCheckins(
    organizerId = null
) {
    let sql = `
        SELECT
            c.checkin_id,
            c.checkin_method,
            c.checked_in_at,

            r.registration_id,
            r.user_id,
            r.event_id,

            u.full_name,
            u.email,

            e.title AS event_title

        FROM checkins c

        JOIN registrations r
            ON c.registration_id = r.registration_id

        JOIN users u
            ON r.user_id = u.user_id

        JOIN events e
            ON r.event_id = e.event_id

        WHERE 1 = 1
    `;

    const params = [];

    if (organizerId !== null) {
        sql += " AND e.organizer_id = ?";
        params.push(organizerId);
    }

    sql += `
        ORDER BY c.checked_in_at DESC
        LIMIT 10
    `;

    const [rows] = await pool.execute(
        sql,
        params
    );

    return rows;
}

// ==========================================
// EXPORT
// ==========================================

module.exports = {
    getUserSummary,
    getEventSummary,
    getParticipationSummary,
    getCancelledRegistrations,
    getEventStatistics,
    getEventStatisticsById,
    getMonthlyEvents,
    getMonthlyRegistrations,
    getMonthlyCheckins,
    getUpcomingEvents,
    getRecentCheckins
};