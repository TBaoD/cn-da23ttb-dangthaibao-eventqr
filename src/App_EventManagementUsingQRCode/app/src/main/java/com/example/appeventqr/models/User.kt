package com.example.appeventqr.models

import com.google.gson.annotations.SerializedName

data class User(

    @SerializedName("user_id")
    val userId: Int,

    @SerializedName("full_name")
    val fullName: String,

    val email: String,

    val phone: String?,

    @SerializedName("avatar_url")
    val avatarUrl: String?,

    @SerializedName("role_id")
    val roleId: Int,

    @SerializedName(
        value = "role",
        alternate = ["role_name"]
    )
    val role: String?,

    val status: Int?
)