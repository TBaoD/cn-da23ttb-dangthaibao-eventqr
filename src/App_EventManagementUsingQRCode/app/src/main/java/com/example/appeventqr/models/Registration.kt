package com.example.appeventqr.models

import com.google.gson.annotations.SerializedName

// Yêu cầu đăng ký sự kiện
data class RegistrationRequest(

    @SerializedName("event_id")
    val eventId: Int
)

// Thông tin trạng thái đăng ký
data class RegistrationStatus(

    @SerializedName("event_id")
    val eventId: Int,

    @SerializedName("is_registered")
    val isRegistered: Boolean,

    @SerializedName("registration_id")
    val registrationId: Int?,

    @SerializedName("registration_status")
    val registrationStatus: String?,

    @SerializedName("registered_at")
    val registeredAt: String?,

    @SerializedName("cancelled_at")
    val cancelledAt: String?,

    @SerializedName("is_checked_in")
    val isCheckedIn: Boolean
)

// Kết quả kiểm tra đăng ký
data class RegistrationStatusResponse(

    val success: Boolean,

    val message: String?,

    val data: RegistrationStatus?
)

// Thông tin sự kiện đã đăng ký
data class Registration(

    @SerializedName("registration_id")
    val registrationId: Int,

    @SerializedName("event_id")
    val eventId: Int,

    @SerializedName("user_id")
    val userId: Int?,

    @SerializedName("registration_status")
    val registrationStatus: String?,

    @SerializedName("registered_at")
    val registeredAt: String?,

    @SerializedName("cancelled_at")
    val cancelledAt: String?,

    val title: String,

    val description: String?,

    val location: String,

    @SerializedName("start_time")
    val startTime: String,

    @SerializedName("end_time")
    val endTime: String,

    @SerializedName("registration_deadline")
    val registrationDeadline: String?,

    @SerializedName("max_participants")
    val maxParticipants: Int?,

    @SerializedName("image_url")
    val imageUrl: String?,

    @SerializedName("event_status")
    val eventStatus: String,

    @SerializedName("organizer_name")
    val organizerName: String?,

    @SerializedName("checkin_enabled")
    val checkinEnabled: Int?,

    @SerializedName("checkin_id")
    val checkinId: Int?,

    @SerializedName("checked_in_at")
    val checkedInAt: String?,

    @SerializedName("checkin_method")
    val checkinMethod: String?
)

// Kết quả danh sách sự kiện đã đăng ký
data class RegistrationListResponse(

    val success: Boolean,

    val message: String?,

    val total: Int?,

    val data: List<Registration>?
)