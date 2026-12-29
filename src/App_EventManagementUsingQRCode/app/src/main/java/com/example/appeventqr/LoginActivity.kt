package com.example.appeventqr

import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.util.Patterns
import android.widget.Button
import android.widget.CheckBox
import android.widget.EditText
import android.widget.TextView
import android.widget.Toast

import com.example.appeventqr.models.LoginRequest
import com.example.appeventqr.models.LoginResponse
import com.example.appeventqr.network.RetrofitClient
import com.example.appeventqr.utils.SessionManager

import retrofit2.Call
import retrofit2.Callback
import retrofit2.Response

import org.json.JSONObject

class LoginActivity : Activity() {

    private lateinit var edtEmail: EditText
    private lateinit var edtPassword: EditText
    private lateinit var chkRemember: CheckBox
    private lateinit var btnLogin: Button

    private lateinit var sessionManager: SessionManager

    private var loginCall: Call<LoginResponse>? = null

    override fun onCreate(savedInstanceState: Bundle?) {

        super.onCreate(savedInstanceState)

        setContentView(R.layout.activity_login)

        sessionManager = SessionManager(this)

        // Ánh xạ giao diện

        edtEmail = findViewById(R.id.edtEmail)

        edtPassword = findViewById(R.id.edtPassword)

        chkRemember = findViewById(R.id.chkRemember)

        btnLogin = findViewById(R.id.btnLogin)

        val txtRegister =
            findViewById<TextView>(R.id.txtRegister)

        val txtForgot =
            findViewById<TextView>(R.id.txtForgotPassword)

        // Lấy email đã ghi nhớ

        loadRememberedEmail()

        // Xử lý đăng nhập

        btnLogin.setOnClickListener {

            login()
        }

        // Chuyển sang trang đăng ký

        txtRegister.setOnClickListener {

            val intent = Intent(
                this,
                RegisterActivity::class.java
            )

            startActivity(intent)
        }

        // Quên mật khẩu

        txtForgot.setOnClickListener {

            Toast.makeText(
                this,
                "Chức năng quên mật khẩu chưa được triển khai",
                Toast.LENGTH_SHORT
            ).show()
        }
    }

    // =========================================
    // LẤY EMAIL ĐÃ GHI NHỚ
    // =========================================

    private fun loadRememberedEmail() {

        val prefs = getSharedPreferences(
            "EventQRPrefs",
            MODE_PRIVATE
        )

        chkRemember.isChecked =
            prefs.getBoolean("remember", false)

        if (chkRemember.isChecked) {

            edtEmail.setText(
                prefs.getString("rememberedEmail", "")
            )
        }
    }

    // =========================================
    // LƯU EMAIL ĐĂNG NHẬP
    // =========================================

    private fun saveRememberedEmail(email: String) {

        val prefs = getSharedPreferences(
            "EventQRPrefs",
            MODE_PRIVATE
        )

        prefs.edit()

            .putBoolean(
                "remember",
                chkRemember.isChecked
            )

            .putString(
                "rememberedEmail",
                if (chkRemember.isChecked) email else ""
            )

            .apply()
    }

    // =========================================
    // XỬ LÝ ĐĂNG NHẬP
    // =========================================

    private fun login() {

        val email = edtEmail.text.toString().trim()

        val password = edtPassword.text.toString()

        // Kiểm tra email

        if (email.isEmpty()) {

            edtEmail.error = "Vui lòng nhập email"

            edtEmail.requestFocus()

            return
        }

        if (!Patterns.EMAIL_ADDRESS.matcher(email).matches()) {

            edtEmail.error = "Email không hợp lệ"

            edtEmail.requestFocus()

            return
        }

        // Kiểm tra mật khẩu

        if (password.isEmpty()) {

            edtPassword.error = "Vui lòng nhập mật khẩu"

            edtPassword.requestFocus()

            return
        }

        // Hiển thị trạng thái đang đăng nhập

        setLoading(true)

        // Tạo dữ liệu gửi đến Backend

        val request = LoginRequest(
            email = email,
            password = password
        )

        val api = RetrofitClient.getApiService(this)

        loginCall = api.login(request)

        loginCall?.enqueue(
            object : Callback<LoginResponse> {

                override fun onResponse(
                    call: Call<LoginResponse>,
                    response: Response<LoginResponse>
                ) {

                    if (isFinishing || isDestroyed) return

                    setLoading(false)

                    if (!response.isSuccessful) {

                        showMessage(
                            getErrorMessage(response)
                        )

                        return
                    }

                    val result = response.body()

                    val user = result?.user

                    val token = result?.token

                    // Kiểm tra dữ liệu Backend trả về

                    if (
                        result?.success != true ||
                        user == null ||
                        token.isNullOrBlank()
                    ) {

                        showMessage(
                            result?.message
                                ?: "Đăng nhập thất bại"
                        )

                        return
                    }

                    // Android chỉ dành cho người tham gia

                    if (user.role != "user") {

                        showMessage(
                            "Tài khoản quản trị hoặc tổ chức " +
                                    "vui lòng đăng nhập trên Web Admin"
                        )

                        return
                    }

                    // Kiểm tra trạng thái tài khoản

                    if (user.status == 0) {

                        showMessage(
                            "Tài khoản đã bị khóa"
                        )

                        return
                    }

                    // Lưu JWT và thông tin người dùng

                    sessionManager.saveSession(
                        token,
                        user
                    )

                    // Ghi nhớ email nếu được chọn

                    saveRememberedEmail(email)

                    // Thông báo thành công

                    showMessage(
                        "Đăng nhập thành công"
                    )

                    // Chuyển sang trang chủ

                    openHome()
                }

                override fun onFailure(
                    call: Call<LoginResponse>,
                    t: Throwable
                ) {

                    if (
                        call.isCanceled ||
                        isFinishing ||
                        isDestroyed
                    ) return

                    setLoading(false)

                    showMessage(
                        "Không thể kết nối đến máy chủ. " +
                                "Vui lòng kiểm tra Backend và kết nối mạng."
                    )
                }
            }
        )
    }

    // =========================================
    // ĐỌC THÔNG BÁO LỖI TỪ BACKEND
    // =========================================

    private fun getErrorMessage(
        response: Response<LoginResponse>
    ): String {

        return try {

            val errorBody =
                response.errorBody()?.string()

            if (!errorBody.isNullOrBlank()) {

                JSONObject(errorBody).optString(
                    "message",
                    "Đăng nhập thất bại"
                )

            } else {

                "Đăng nhập thất bại"
            }

        } catch (e: Exception) {

            "Đăng nhập thất bại"
        }
    }

    // =========================================
    // TRẠNG THÁI ĐANG XỬ LÝ
    // =========================================

    private fun setLoading(loading: Boolean) {

        btnLogin.isEnabled = !loading

        edtEmail.isEnabled = !loading

        edtPassword.isEnabled = !loading

        chkRemember.isEnabled = !loading

        btnLogin.text = if (loading) {

            "Đang đăng nhập..."

        } else {

            "Đăng nhập"
        }
    }

    // =========================================
    // HIỂN THỊ THÔNG BÁO
    // =========================================

    private fun showMessage(message: String) {

        Toast.makeText(
            this,
            message,
            Toast.LENGTH_SHORT
        ).show()
    }

    // =========================================
    // CHUYỂN SANG TRANG CHỦ
    // =========================================

    private fun openHome() {

        val intent = Intent(
            this,
            HomeActivity::class.java
        )

        intent.flags =
            Intent.FLAG_ACTIVITY_NEW_TASK or
                    Intent.FLAG_ACTIVITY_CLEAR_TASK

        startActivity(intent)

        finish()
    }

    override fun onDestroy() {

        loginCall?.cancel()

        super.onDestroy()
    }
}