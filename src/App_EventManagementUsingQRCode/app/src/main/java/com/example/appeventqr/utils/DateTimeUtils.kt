package com.example.appeventqr.utils

import java.time.Instant
import java.time.LocalDateTime
import java.time.OffsetDateTime
import java.time.ZoneId
import java.time.format.DateTimeFormatter

object DateTimeUtils {

    private val zone =
        ZoneId.of("Asia/Ho_Chi_Minh")

    private val displayFormat =
        DateTimeFormatter.ofPattern(
            "dd/MM/yyyy - HH:mm"
        )

    // Chuyển thời gian API thành Instant
    fun parseDateTime(value: String?): Instant? {

        if (value.isNullOrBlank()) return null

        val normalized =
            value.trim().replace(" ", "T")

        return try {

            OffsetDateTime.parse(normalized)
                .toInstant()

        } catch (e: Exception) {

            try {

                LocalDateTime.parse(normalized)
                    .atZone(zone)
                    .toInstant()

            } catch (e: Exception) {

                null
            }
        }
    }

    // Định dạng thời gian hiển thị
    fun formatDateTime(value: String?): String {

        val instant =
            parseDateTime(value)

        return instant
            ?.atZone(zone)
            ?.format(displayFormat)
            ?: "Chưa xác định"
    }

    // Kiểm tra sự kiện đang diễn ra
    fun isRunning(
        startTime: String?,
        endTime: String?
    ): Boolean {

        val start =
            parseDateTime(startTime)
                ?: return false

        val end =
            parseDateTime(endTime)
                ?: return false

        val now = Instant.now()

        return !now.isBefore(start) &&
                now.isBefore(end)
    }

    // Xác định trạng thái sự kiện
    fun getEventStatus(
        status: String,
        startTime: String?,
        endTime: String?
    ): String {

        if (status == "cancelled") {

            return "Đã hủy"
        }

        if (status == "completed") {

            return "Đã kết thúc"
        }

        if (status == "draft") {

            return "Bản nháp"
        }

        val start = parseDateTime(startTime)
            ?: return "Chưa xác định"

        val end = parseDateTime(endTime)
            ?: return "Chưa xác định"

        val now = Instant.now()

        return when {

            now.isBefore(start) ->
                "Sắp diễn ra"

            !now.isBefore(end) ->
                "Đã kết thúc"

            else ->
                "Đang diễn ra"
        }
    }
}