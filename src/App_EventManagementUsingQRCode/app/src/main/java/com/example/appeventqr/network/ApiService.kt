package com.example.appeventqr.network

import com.example.appeventqr.models.*

import retrofit2.Call
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST
import retrofit2.http.PATCH
import retrofit2.http.Path
import retrofit2.http.Query

interface ApiService {

    // =====================================
    // TÀI KHOẢN
    // =====================================

    // Đăng nhập
    @POST("auth/login")
    fun login(
        @Body request: LoginRequest
    ): Call<LoginResponse>

    // Đăng ký tài khoản
    @POST("auth/register")
    fun register(
        @Body request: RegisterRequest
    ): Call<BasicResponse>

    // Thông tin tài khoản
    @GET("auth/me")
    fun getMe(): Call<UserResponse>

    // =====================================
    // SỰ KIỆN
    // =====================================

    // Danh sách sự kiện công khai
    @GET("events/public")
    fun getPublicEvents(
        @Query("search")
        search: String? = null
    ): Call<EventListResponse>

    // Chi tiết sự kiện
    @GET("events/public/{id}")
    fun getPublicEventById(
        @Path("id")
        eventId: Int
    ): Call<EventDetailResponse>

    // =====================================
    // ĐĂNG KÝ SỰ KIỆN
    // =====================================

    // Đăng ký tham gia sự kiện
    @POST("registrations")
    fun registerEvent(
        @Body request: RegistrationRequest
    ): Call<BasicResponse>

    // Kiểm tra trạng thái đăng ký
    @GET("registrations/me/{eventId}")
    fun getRegistrationStatus(
        @Path("eventId")
        eventId: Int
    ): Call<RegistrationStatusResponse>

    // Danh sách sự kiện đã đăng ký
    @GET("registrations/me")
    fun getMyRegistrations():
            Call<RegistrationListResponse>

    // Hủy đăng ký sự kiện
    @PATCH("registrations/{id}/cancel")
    fun cancelRegistration(
        @Path("id")
        registrationId: Int
    ): Call<BasicResponse>

    // Danh sách sự kiện đã tham gia
    @GET("registrations/me/attended")
    fun getMyAttendedEvents():
            Call<RegistrationListResponse>

    // =====================================
    // ĐIỂM DANH QR CODE
    // =====================================

    // Điểm danh bằng mã QR
    @POST("checkins/scan")
    fun scanCheckin(
        @Body request: CheckinRequest
    ): Call<BasicResponse>

    // Lấy lịch sử điểm danh
    @GET("checkins/me")
    fun getMyCheckins():
            Call<CheckinListResponse>
}