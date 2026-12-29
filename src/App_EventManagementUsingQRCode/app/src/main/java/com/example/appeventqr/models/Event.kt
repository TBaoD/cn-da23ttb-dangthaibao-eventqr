
package com.example.appeventqr.models

import com.google.gson.annotations.SerializedName

data class Event(

    @SerializedName("event_id")
    val eventId: Int,

    @SerializedName("organizer_id")
    val organizerId: Int,

    @SerializedName("organizer_name")
    val organizerName: String?,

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
    val maxParticipants: Int,

    @SerializedName("registered_count")
    val registeredCount: Int,

    @SerializedName("checkin_count")
    val checkinCount: Int,

    @SerializedName("image_url")
    val imageUrl: String?,

    val status: String,

    @SerializedName("checkin_enabled")
    val checkinEnabled: Int
)

// Kết quả danh sách sự kiện
data class EventListResponse(

    val success: Boolean,

    val message: String?,

    val total: Int?,

    val data: List<Event>?
)

// Kết quả chi tiết sự kiện
data class EventDetailResponse(

    val success: Boolean,

    val message: String?,

    val data: Event?
)