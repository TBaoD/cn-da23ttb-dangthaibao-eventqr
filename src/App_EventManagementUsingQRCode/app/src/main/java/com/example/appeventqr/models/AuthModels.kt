package com.example.appeventqr.models

import com.google.gson.annotations.SerializedName

// Yêu cầu đăng nhập
data class LoginRequest(
    val email: String,
    val password: String
)

// Kết quả đăng nhập
data class LoginResponse(
    val success: Boolean,
    val message: String?,
    val token: String?,
    val user: User?
)

// Yêu cầu đăng ký
data class RegisterRequest(

    @SerializedName("full_name")
    val fullName: String,

    val email: String,

    val phone: String?,

    val password: String
)

// Kết quả API cơ bản
data class BasicResponse(
    val success: Boolean,
    val message: String?
)

// Thông tin người dùng
data class UserResponse(
    val success: Boolean,
    val message: String?,
    val data: User?
)

// Yêu cầu đổi mật khẩu
data class ChangePasswordRequest(

    @SerializedName("old_password")
    val oldPassword: String,

    @SerializedName("new_password")
    val newPassword: String
)