package com.example.appeventqr.utils

import android.content.Context
import com.example.appeventqr.models.User

class SessionManager(context: Context) {

    private val preferences =
        context.applicationContext.getSharedPreferences(
            "EventQRSession",
            Context.MODE_PRIVATE
        )

    companion object {

        private const val KEY_TOKEN = "token"

        private const val KEY_USER_ID = "user_id"

        private const val KEY_FULL_NAME = "full_name"

        private const val KEY_EMAIL = "email"

        private const val KEY_PHONE = "phone"

        private const val KEY_ROLE = "role"

        private const val KEY_AVATAR = "avatar_url"
    }

    // Lưu phiên đăng nhập
    fun saveSession(token: String, user: User) {

        preferences.edit()

            .putString(KEY_TOKEN, token)

            .putInt(KEY_USER_ID, user.userId)

            .putString(KEY_FULL_NAME, user.fullName)

            .putString(KEY_EMAIL, user.email)

            .putString(KEY_PHONE, user.phone)

            .putString(KEY_ROLE, user.role)

            .putString(KEY_AVATAR, user.avatarUrl)

            .apply()
    }

    // Lấy JWT Token
    fun getToken(): String? {

        return preferences.getString(
            KEY_TOKEN,
            null
        )
    }

    // Lấy ID người dùng
    fun getUserId(): Int {

        return preferences.getInt(
            KEY_USER_ID,
            -1
        )
    }

    // Lấy họ và tên
    fun getFullName(): String {

        return preferences.getString(
            KEY_FULL_NAME,
            ""
        ) ?: ""
    }

    // Lấy email
    fun getEmail(): String {

        return preferences.getString(
            KEY_EMAIL,
            ""
        ) ?: ""
    }

    // Lấy số điện thoại
    fun getPhone(): String {

        return preferences.getString(
            KEY_PHONE,
            ""
        ) ?: ""
    }

    // Lấy vai trò
    fun getRole(): String {

        return preferences.getString(
            KEY_ROLE,
            ""
        ) ?: ""
    }

    // Lấy ảnh đại diện
    fun getAvatar(): String? {

        return preferences.getString(
            KEY_AVATAR,
            null
        )
    }

    // Kiểm tra phiên đăng nhập
    fun isLoggedIn(): Boolean {

        return !getToken().isNullOrBlank()
    }

    // Đăng xuất
    fun clearSession() {

        preferences.edit()
            .clear()
            .apply()
    }
}