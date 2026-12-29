package com.example.appeventqr.network

import android.content.Context
import com.example.appeventqr.utils.SessionManager
import okhttp3.Interceptor
import okhttp3.Response

class AuthInterceptor(
    context: Context
) : Interceptor {

    private val sessionManager =
        SessionManager(context.applicationContext)

    override fun intercept(
        chain: Interceptor.Chain
    ): Response {

        val originalRequest = chain.request()

        val requestBuilder =
            originalRequest.newBuilder()

        requestBuilder.header(
            "Accept",
            "application/json"
        )

        val path = originalRequest.url.encodedPath

        val isPublicAuth =
            path.endsWith("/auth/login") ||
                    path.endsWith("/auth/register")

        val token = sessionManager.getToken()

        if (!isPublicAuth && !token.isNullOrBlank()) {

            requestBuilder.header(
                "Authorization",
                "Bearer $token"
            )
        }

        val request = requestBuilder.build()

        return chain.proceed(request)
    }
}