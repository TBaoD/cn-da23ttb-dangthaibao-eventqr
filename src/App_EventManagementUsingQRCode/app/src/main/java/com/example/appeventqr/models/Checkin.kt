package com.example.appeventqr.models

import com.google.gson.annotations.SerializedName

// Yêu cầu điểm danh QR
data class CheckinRequest(
    val payload: String
)

// Thông tin điểm danh
data class Checkin(

    @SerializedName("checkin_id")
    val checkinId: Int,

    @SerializedName("registration_id")
    val registrationId: Int,

    @SerializedName("event_id")
    val eventId: Int,

    val title: String?,

    val description: String?,

    val location: String?,

    @SerializedName("start_time")
    val startTime: String?,

    @SerializedName("end_time")
    val endTime: String?,

    @SerializedName("event_status")
    val eventStatus: String?,

    @SerializedName("checkin_method")
    val checkinMethod: String?,

    @SerializedName("checked_in_at")
    val checkedInAt: String?
)

// Danh sách lịch sử điểm danh
data class CheckinListResponse(
    val success: Boolean,
    val message: String?,
    val total: Int?,
    val data: List<Checkin>?
)