package com.example.appeventqr

import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.content.res.ColorStateList
import android.graphics.Color
import android.os.Bundle
import android.view.View
import android.widget.Button
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast

import com.example.appeventqr.models.User
import com.example.appeventqr.models.UserResponse
import com.example.appeventqr.network.RetrofitClient
import com.example.appeventqr.utils.SessionManager

import retrofit2.Call
import retrofit2.Callback
import retrofit2.Response

class ProfileActivity : Activity() {

    // =====================================
    // KHAI BÁO
    // =====================================

    private lateinit var sessionManager: SessionManager

    private lateinit var txtProfileName: TextView
    private lateinit var txtProfileEmail: TextView
    private lateinit var txtProfileRole: TextView

    private lateinit var txtFullName: TextView
    private lateinit var txtEmail: TextView
    private lateinit var txtPhone: TextView
    private lateinit var txtAccountStatus: TextView

    private lateinit var progressProfile: ProgressBar
    private lateinit var txtProfileMessage: TextView
    private lateinit var btnRetryProfile: Button

    private lateinit var btnEditProfile: Button
    private lateinit var btnChangePassword: Button

    private var userCall: Call<UserResponse>? = null

    // =====================================
    // KHỞI TẠO ACTIVITY
    // =====================================

    override fun onCreate(savedInstanceState: Bundle?) {

        super.onCreate(savedInstanceState)

        setContentView(R.layout.activity_profile)

        sessionManager = SessionManager(this)

        // Kiểm tra đăng nhập

        if (!sessionManager.isLoggedIn()) {

            openLogin()

            return
        }

        bindViews()

        displaySavedInformation()

        setupButtons()

        setupNavigation()
    }

    // =====================================
    // ÁNH XẠ GIAO DIỆN
    // =====================================

    private fun bindViews() {

        txtProfileName =
            findViewById(R.id.txtProfileName)

        txtProfileEmail =
            findViewById(R.id.txtProfileEmail)

        txtProfileRole =
            findViewById(R.id.txtProfileRole)

        txtFullName =
            findViewById(R.id.txtFullName)

        txtEmail =
            findViewById(R.id.txtEmail)

        txtPhone =
            findViewById(R.id.txtPhone)

        txtAccountStatus =
            findViewById(R.id.txtAccountStatus)

        progressProfile =
            findViewById(R.id.progressProfile)

        txtProfileMessage =
            findViewById(R.id.txtProfileMessage)

        btnRetryProfile =
            findViewById(R.id.btnRetryProfile)

        btnEditProfile =
            findViewById(R.id.btnEditProfile)

        btnChangePassword =
            findViewById(R.id.btnChangePassword)
    }

    // =====================================
    // TỰ ĐỘNG CẬP NHẬT THÔNG TIN
    // =====================================

    override fun onResume() {

        super.onResume()

        if (
            ::sessionManager.isInitialized &&
            ::txtProfileName.isInitialized &&
            !isFinishing
        ) {

            if (sessionManager.isLoggedIn()) {

                loadUserInformation()

            } else {

                openLogin()
            }
        }
    }

    // =====================================
    // HIỂN THỊ THÔNG TIN ĐÃ LƯU
    // =====================================

    private fun displaySavedInformation() {

        val fullName =
            sessionManager.getFullName()

        val email =
            sessionManager.getEmail()

        val phone =
            sessionManager.getPhone()

        txtProfileName.text =

            fullName.ifBlank {
                "Người tham gia"
            }

        txtProfileEmail.text = email

        txtFullName.text =

            fullName.ifBlank {
                "Chưa cập nhật"
            }

        txtEmail.text =

            email.ifBlank {
                "Chưa cập nhật"
            }

        txtPhone.text =

            phone.ifBlank {
                "Chưa cập nhật"
            }

        txtProfileRole.text = "Người tham gia"

        txtAccountStatus.text = "Chưa xác minh"

        txtAccountStatus.setTextColor(
            Color.parseColor("#64748B")
        )
    }

    // =====================================
    // LẤY THÔNG TIN TỪ BACKEND
    // =====================================

    private fun loadUserInformation() {

        userCall?.cancel()

        setLoading(true)

        txtProfileMessage.visibility = View.GONE

        btnRetryProfile.visibility = View.GONE

        val api =
            RetrofitClient.getApiService(this)

        userCall = api.getMe()

        userCall?.enqueue(

            object : Callback<UserResponse> {

                override fun onResponse(

                    call: Call<UserResponse>,

                    response: Response<UserResponse>

                ) {

                    if (
                        call.isCanceled ||
                        call !== userCall ||
                        isFinishing ||
                        isDestroyed
                    ) return

                    setLoading(false)

                    // Phiên đăng nhập không hợp lệ

                    if (
                        response.code() == 401 ||
                        response.code() == 403
                    ) {

                        logoutExpiredSession()

                        return
                    }

                    if (!response.isSuccessful) {

                        showLoadError(
                            "Không thể tải thông tin tài khoản"
                        )

                        return
                    }

                    val result = response.body()

                    val user = result?.data

                    if (
                        result?.success != true ||
                        user == null
                    ) {

                        showLoadError(

                            result?.message
                                ?: "Không tìm thấy thông tin"
                        )

                        return
                    }

                    // Kiểm tra quyền tài khoản

                    if (
                        user.role != "user" ||
                        user.status == 0
                    ) {

                        logoutExpiredSession()

                        return
                    }

                    val token =
                        sessionManager.getToken()

                    if (token.isNullOrBlank()) {

                        logoutExpiredSession()

                        return
                    }

                    // Cập nhật thông tin đã lưu

                    sessionManager.saveSession(

                        token,

                        user
                    )

                    displayUserInformation(user)
                }

                override fun onFailure(

                    call: Call<UserResponse>,

                    t: Throwable

                ) {

                    if (
                        call.isCanceled ||
                        call !== userCall ||
                        isFinishing ||
                        isDestroyed
                    ) return

                    setLoading(false)

                    showLoadError(

                        "Không thể kết nối đến máy chủ. " +
                                "Vui lòng thử lại."
                    )
                }
            }
        )
    }

    // =====================================
    // HIỂN THỊ THÔNG TIN NGƯỜI DÙNG
    // =====================================

    private fun displayUserInformation(user: User) {

        txtProfileName.text = user.fullName

        txtProfileEmail.text = user.email

        txtFullName.text = user.fullName

        txtEmail.text = user.email

        txtPhone.text =

            user.phone
                ?.takeIf { it.isNotBlank() }
                ?: "Chưa cập nhật"

        txtProfileRole.text =

            when (user.role) {

                "admin" -> "Quản trị viên"

                "organizer" -> "Người tổ chức"

                "user" -> "Người tham gia"

                else -> "Chưa xác định"
            }

        when (user.status) {

            1 -> {

                txtAccountStatus.text =
                    "Đang hoạt động"

                txtAccountStatus.setTextColor(
                    Color.parseColor("#16A34A")
                )
            }

            0 -> {

                txtAccountStatus.text =
                    "Đã bị khóa"

                txtAccountStatus.setTextColor(
                    Color.parseColor("#DC2626")
                )
            }

            else -> {

                txtAccountStatus.text =
                    "Chưa xác định"

                txtAccountStatus.setTextColor(
                    Color.parseColor("#64748B")
                )
            }
        }

        txtProfileMessage.visibility = View.GONE

        btnRetryProfile.visibility = View.GONE
    }

    // =====================================
    // THIẾT LẬP CÁC NÚT
    // =====================================

    private fun setupButtons() {

        // Chỉnh sửa thông tin

        btnEditProfile.setOnClickListener {

            showMessage(
                "Chức năng chỉnh sửa thông tin đang phát triển"
            )
        }

        // Đổi mật khẩu

        btnChangePassword.setOnClickListener {

            showMessage(
                "Chức năng đổi mật khẩu đang phát triển"
            )
        }

        // Sự kiện đã đăng ký

        findViewById<Button>(
            R.id.btnProfileRegistered
        ).setOnClickListener {

            startActivity(

                Intent(

                    this,

                    RegisteredEventsActivity::class.java
                )
            )
        }

        // Sự kiện đã tham gia

        findViewById<Button>(
            R.id.btnProfileAttended
        ).setOnClickListener {

            startActivity(

                Intent(

                    this,

                    AttendedEventsActivity::class.java
                )
            )
        }

        // Tải lại thông tin

        btnRetryProfile.setOnClickListener {

            loadUserInformation()
        }

        // Đăng xuất

        findViewById<Button>(
            R.id.btnLogout
        ).setOnClickListener {

            confirmLogout()
        }
    }

    // =====================================
    // THANH ĐIỀU HƯỚNG
    // =====================================

    private fun setupNavigation() {

        val navHome =
            findViewById<Button>(R.id.navHome)

        val navEvents =
            findViewById<Button>(R.id.navEvents)

        val navScanQR =
            findViewById<Button>(R.id.navScanQR)

        val navRegistered =
            findViewById<Button>(R.id.navRegistered)

        val navProfile =
            findViewById<Button>(R.id.navProfile)

        // Đánh dấu trang cá nhân

        navProfile.backgroundTintList =
            ColorStateList.valueOf(

                Color.parseColor("#EFF6FF")
            )

        navProfile.setTextColor(

            Color.parseColor("#2563EB")
        )

        navProfile.compoundDrawableTintList =
            ColorStateList.valueOf(

                Color.parseColor("#2563EB")
            )

        // Trang chủ

        navHome.setOnClickListener {

            openPage(HomeActivity::class.java)
        }

        // Danh sách sự kiện

        navEvents.setOnClickListener {

            openPage(EventsActivity::class.java)
        }

        // Quét QR

        navScanQR.setOnClickListener {

            openPage(ScanQRActivity::class.java)
        }

        // Sự kiện đã đăng ký

        navRegistered.setOnClickListener {

            openPage(
                RegisteredEventsActivity::class.java
            )
        }

        // Cá nhân

        navProfile.setOnClickListener {

            loadUserInformation()
        }
    }

    // =====================================
    // MỞ MÀN HÌNH
    // =====================================

    private fun openPage(activityClass: Class<*>) {

        val intent = Intent(

            this,

            activityClass
        )

        intent.flags =

            Intent.FLAG_ACTIVITY_CLEAR_TOP or

                    Intent.FLAG_ACTIVITY_SINGLE_TOP

        startActivity(intent)

        finish()
    }

    // =====================================
    // XÁC NHẬN ĐĂNG XUẤT
    // =====================================

    private fun confirmLogout() {

        AlertDialog.Builder(this)

            .setTitle("Đăng xuất")

            .setMessage(
                "Bạn có chắc chắn muốn đăng xuất không?"
            )

            .setNegativeButton("Hủy", null)

            .setPositiveButton("Đăng xuất") { _, _ ->

                userCall?.cancel()

                sessionManager.clearSession()

                showMessage(
                    "Đăng xuất thành công"
                )

                openLogin()
            }

            .show()
    }

    // =====================================
    // PHIÊN ĐĂNG NHẬP HẾT HẠN
    // =====================================

    private fun logoutExpiredSession() {

        userCall?.cancel()

        sessionManager.clearSession()

        showMessage(

            "Phiên đăng nhập không hợp lệ. " +
                    "Vui lòng đăng nhập lại."
        )

        openLogin()
    }

    // =====================================
    // QUAY VỀ ĐĂNG NHẬP
    // =====================================

    private fun openLogin() {

        val intent = Intent(

            this,

            LoginActivity::class.java
        )

        intent.flags =

            Intent.FLAG_ACTIVITY_NEW_TASK or

                    Intent.FLAG_ACTIVITY_CLEAR_TASK

        startActivity(intent)

        finish()
    }

    // =====================================
    // TRẠNG THÁI ĐANG TẢI
    // =====================================

    private fun setLoading(isLoading: Boolean) {

        progressProfile.visibility =

            if (isLoading) {

                View.VISIBLE

            } else {

                View.GONE
            }

        btnEditProfile.isEnabled = !isLoading

        btnChangePassword.isEnabled = !isLoading
    }

    // =====================================
    // HIỂN THỊ LỖI
    // =====================================

    private fun showLoadError(message: String) {

        txtProfileMessage.text = message

        txtProfileMessage.visibility = View.VISIBLE

        btnRetryProfile.visibility = View.VISIBLE

        txtAccountStatus.text = "Chưa xác minh"

        txtAccountStatus.setTextColor(
            Color.parseColor("#64748B")
        )
    }

    // =====================================
    // THÔNG BÁO
    // =====================================

    private fun showMessage(message: String) {

        Toast.makeText(

            this,

            message,

            Toast.LENGTH_SHORT

        ).show()
    }

    // =====================================
    // HỦY REQUEST
    // =====================================

    override fun onDestroy() {

        userCall?.cancel()

        super.onDestroy()
    }
}