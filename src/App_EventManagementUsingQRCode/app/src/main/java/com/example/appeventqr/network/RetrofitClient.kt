package com.example.appeventqr.network

import android.content.Context
import android.util.Log
import okhttp3.OkHttpClient
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import java.util.concurrent.TimeUnit

object RetrofitClient {

    // Địa chỉ Backend cho Android Emulator
    private const val BASE_URL =
        "http://192.168.101.13:5000/api/"
//192.168.101.13
//10.47.28.88

    @Volatile
    private var apiService: ApiService? = null

    // Khởi tạo API Service
    fun getApiService(context: Context): ApiService {

        return apiService ?: synchronized(this) {

            apiService ?: createApiService(
                context.applicationContext
            ).also {
                apiService = it
            }
        }
    }

    // Cấu hình kết nối
    private fun createApiService(
        context: Context
    ): ApiService {

        val okHttpClient = OkHttpClient.Builder()

            .addInterceptor(
                AuthInterceptor(context)
            )

            // Theo dõi yêu cầu gửi đến Backend
            .addInterceptor { chain ->

                val request = chain.request()

                Log.d(
                    "EventQR_API",
                    "REQUEST: ${request.method} ${request.url}"
                )

                try {

                    val response = chain.proceed(request)

                    Log.d(
                        "EventQR_API",
                        "RESPONSE: ${response.code}"
                    )

                    response

                } catch (e: Exception) {

                    Log.e(
                        "EventQR_API",
                        "Lỗi kết nối: ${e.message}",
                        e
                    )

                    throw e
                }
            }

            .connectTimeout(15, TimeUnit.SECONDS)

            .readTimeout(15, TimeUnit.SECONDS)

            .writeTimeout(15, TimeUnit.SECONDS)

            .callTimeout(30, TimeUnit.SECONDS)

            .build()

        val retrofit = Retrofit.Builder()

            .baseUrl(BASE_URL)

            .client(okHttpClient)

            .addConverterFactory(
                GsonConverterFactory.create()
            )

            .build()

        return retrofit.create(
            ApiService::class.java
        )
    }
}