package com.example.appeventqr

import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.os.Bundle
import android.util.Patterns
import android.widget.Button
import android.widget.CheckBox
import android.widget.EditText
import android.widget.TextView
import android.widget.Toast

import com.example.appeventqr.models.BasicResponse
import com.example.appeventqr.models.RegisterRequest
import com.example.appeventqr.network.RetrofitClient

import retrofit2.Call
import retrofit2.Callback
import retrofit2.Response

import org.json.JSONObject

class RegisterActivity : Activity() {

    private lateinit var edtFullName: EditText
    private lateinit var edtEmail: EditText
    private lateinit var edtPhone: EditText
    private lateinit var edtPassword: EditText
    private lateinit var edtConfirmPassword: EditText

    private lateinit var chkTerms: CheckBox
    private lateinit var btnRegister: Button
    private lateinit var txtGoLogin: TextView

    private var registerCall: Call<BasicResponse>? = null

    override fun onCreate(savedInstanceState: Bundle?) {

        super.onCreate(savedInstanceState)

        setContentView(R.layout.activity_register)

        // Ánh xạ giao diện

        edtFullName = findViewById(R.id.edtFullName)

        edtEmail = findViewById(R.id.edtEmail)

        edtPhone = findViewById(R.id.edtPhone)

        edtPassword = findViewById(R.id.edtPassword)

        edtConfirmPassword =
            findViewById(R.id.edtConfirmPassword)

        chkTerms = findViewById(R.id.chkTerms)

        btnRegister = findViewById(R.id.btnRegister)

        txtGoLogin = findViewById(R.id.txtGoLogin)

        // Xử lý nút đăng ký

        btnRegister.setOnClickListener {

            register()
        }

        // Quay về đăng nhập

        txtGoLogin.setOnClickListener {

            openLogin()
        }
    }

    // =========================================
    // XỬ LÝ ĐĂNG KÝ
    // =========================================

    private fun register() {

        val fullName =
            edtFullName.text.toString().trim()

        val email =
            edtEmail.text.toString().trim()

        val phone =
            edtPhone.text.toString().trim()

        val password =
            edtPassword.text.toString()

        val confirmPassword =
            edtConfirmPassword.text.toString()

        // Kiểm tra họ tên

        if (fullName.isEmpty()) {

            edtFullName.error =
                "Vui lòng nhập họ và tên"

            edtFullName.requestFocus()

            return
        }

        if (fullName.length > 100) {

            edtFullName.error =
                "Họ tên không được vượt quá 100 ký tự"

            edtFullName.requestFocus()

            return
        }

        // Kiểm tra email

        if (
            email.isEmpty() ||
            email.length > 150 ||
            !Patterns.EMAIL_ADDRESS.matcher(email).matches()
        ) {

            edtEmail.error =
                "Email không hợp lệ"

            edtEmail.requestFocus()

            return
        }

        // Kiểm tra số điện thoại

        if (!phone.matches(Regex("^0[0-9]{9}$"))) {

            edtPhone.error =
                "Số điện thoại phải có 10 chữ số, bắt đầu bằng 0"

            edtPhone.requestFocus()

            return
        }

        // Kiểm tra mật khẩu

        if (password.length < 8) {

            edtPassword.error =
                "Mật khẩu phải có ít nhất 8 ký tự"

            edtPassword.requestFocus()

            return
        }

        if (password.toByteArray(Charsets.UTF_8).size > 72) {

            edtPassword.error =
                "Mật khẩu không được vượt quá 72 byte"

            edtPassword.requestFocus()

            return
        }

        // Kiểm tra xác nhận mật khẩu

        if (password != confirmPassword) {

            edtConfirmPassword.error =
                "Mật khẩu xác nhận không khớp"

            edtConfirmPassword.requestFocus()

            return
        }

        // Kiểm tra điều khoản

        if (!chkTerms.isChecked) {

            showMessage(
                "Vui lòng đồng ý với điều khoản sử dụng"
            )

            return
        }

        // Hiển thị trạng thái đang xử lý

        setLoading(true)

        // Tạo dữ liệu gửi đến Backend

        val request = RegisterRequest(

            fullName = fullName,

            email = email,

            phone = phone,

            password = password
        )

        // Khởi tạo REST API

        val api = RetrofitClient.getApiService(this)

        registerCall = api.register(request)

        // Gửi yêu cầu đăng ký

        registerCall?.enqueue(

            object : Callback<BasicResponse> {

                override fun onResponse(

                    call: Call<BasicResponse>,

                    response: Response<BasicResponse>

                ) {

                    if (isFinishing || isDestroyed) return

                    setLoading(false)

                    // Kiểm tra lỗi từ Backend

                    if (!response.isSuccessful) {

                        showMessage(
                            getErrorMessage(response)
                        )

                        return
                    }

                    val result = response.body()

                    // Kiểm tra kết quả đăng ký

                    if (result?.success == true) {

                        showSuccessDialog()

                    } else {

                        showMessage(

                            result?.message
                                ?: "Đăng ký thất bại"
                        )
                    }
                }

                override fun onFailure(

                    call: Call<BasicResponse>,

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
                                "Vui lòng kiểm tra kết nối mạng."
                    )
                }
            }
        )
    }

    // =========================================
    // THÔNG BÁO ĐĂNG KÝ THÀNH CÔNG
    // =========================================

    private fun showSuccessDialog() {

        btnRegister.isEnabled = false

        AlertDialog.Builder(this)

            .setTitle("Đăng ký thành công")

            .setMessage(
                "Tài khoản của bạn đã được tạo. " +
                        "Vui lòng đăng nhập để sử dụng EventQR."
            )

            .setCancelable(false)

            .setPositiveButton("Đăng nhập") { _, _ ->

                openLogin()
            }

            .show()
    }

    // =========================================
    // ĐỌC THÔNG BÁO LỖI TỪ BACKEND
    // =========================================

    private fun getErrorMessage(

        response: Response<BasicResponse>

    ): String {

        return try {

            val errorBody =
                response.errorBody()?.string()

            if (!errorBody.isNullOrBlank()) {

                JSONObject(errorBody).optString(

                    "message",

                    "Đăng ký thất bại"
                )

            } else {

                "Đăng ký thất bại"
            }

        } catch (e: Exception) {

            "Đăng ký thất bại"
        }
    }

    // =========================================
    // TRẠNG THÁI ĐANG XỬ LÝ
    // =========================================

    private fun setLoading(loading: Boolean) {

        edtFullName.isEnabled = !loading

        edtEmail.isEnabled = !loading

        edtPhone.isEnabled = !loading

        edtPassword.isEnabled = !loading

        edtConfirmPassword.isEnabled = !loading

        chkTerms.isEnabled = !loading

        btnRegister.isEnabled = !loading

        txtGoLogin.isEnabled = !loading

        btnRegister.text = if (loading) {

            "Đang đăng ký..."

        } else {

            "Đăng ký"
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
    // CHUYỂN SANG TRANG ĐĂNG NHẬP
    // =========================================

    private fun openLogin() {

        val intent = Intent(

            this,

            LoginActivity::class.java
        )

        intent.flags =
            Intent.FLAG_ACTIVITY_CLEAR_TOP or
                    Intent.FLAG_ACTIVITY_SINGLE_TOP

        startActivity(intent)

        finish()
    }

    // =========================================
    // HỦY YÊU CẦU KHI ĐÓNG ACTIVITY
    // =========================================

    override fun onDestroy() {

        registerCall?.cancel()

        super.onDestroy()
    }
}