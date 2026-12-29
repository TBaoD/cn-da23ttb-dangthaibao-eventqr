package com.example.appeventqr

import android.app.Activity
import android.content.Intent
import android.content.res.ColorStateList
import android.graphics.Color
import android.os.Bundle
import android.widget.Button
import android.widget.TextView
import android.widget.Toast

import com.example.appeventqr.models.Event
import com.example.appeventqr.models.EventListResponse
import com.example.appeventqr.models.UserResponse
import com.example.appeventqr.network.RetrofitClient
import com.example.appeventqr.utils.DateTimeUtils
import com.example.appeventqr.utils.SessionManager

import retrofit2.Call
import retrofit2.Callback
import retrofit2.Response

class HomeActivity : Activity() {

    private lateinit var sessionManager: SessionManager

    private lateinit var tvGreeting: TextView

    private lateinit var tvFeaturedEvent: TextView

    private lateinit var btnFeaturedEvent: Button

    private var featuredEvent: Event? = null

    private var userCall: Call<UserResponse>? = null

    private var eventsCall: Call<EventListResponse>? = null

    override fun onCreate(savedInstanceState: Bundle?) {

        super.onCreate(savedInstanceState)

        setContentView(R.layout.activity_home)

        sessionManager = SessionManager(this)

        // Kiểm tra phiên đăng nhập

        if (!sessionManager.isLoggedIn()) {

            openLogin()

            return
        }

        // Ánh xạ giao diện

        tvGreeting = findViewById(R.id.tvGreeting)

        tvFeaturedEvent =
            findViewById(R.id.tvFeaturedEvent)

        btnFeaturedEvent =
            findViewById(R.id.btnFeaturedEvent)

        // Hiển thị tên người dùng

        showGreeting()

        // Thiết lập các nút chức năng

        setupButtons()

        // Thiết lập Navbar

        setupNavigation()
    }

    override fun onResume() {

        super.onResume()

        if (
            ::sessionManager.isInitialized &&
            !isFinishing &&
            sessionManager.isLoggedIn()
        ) {

            loadUserInformation()
        }
    }

    // =========================================
    // HIỂN THỊ LỜI CHÀO
    // =========================================

    private fun showGreeting() {

        val fullName =
            sessionManager.getFullName()

        tvGreeting.text =
            if (fullName.isNotBlank()) {

                "Xin chào, $fullName!"

            } else {

                "Xin chào!"
            }
    }

    // =========================================
    // LẤY THÔNG TIN NGƯỜI DÙNG
    // =========================================

    private fun loadUserInformation() {

        userCall?.cancel()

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
                        isFinishing ||
                        isDestroyed
                    ) return

                    // Token hết hạn hoặc không có quyền

                    if (
                        response.code() == 401 ||
                        response.code() == 403
                    ) {

                        logout()

                        return
                    }

                    if (!response.isSuccessful) {

                        showMessage(
                            "Không thể cập nhật thông tin tài khoản"
                        )

                        return
                    }

                    val result = response.body()

                    val user = result?.data

                    if (
                        result?.success != true ||
                        user == null
                    ) {

                        showMessage(
                            "Không thể lấy thông tin người dùng"
                        )

                        return
                    }

                    // Kiểm tra quyền người tham gia

                    if (
                        user.role != "user" ||
                        user.status == 0
                    ) {

                        logout()

                        return
                    }

                    val token =
                        sessionManager.getToken()

                    if (token.isNullOrBlank()) {

                        logout()

                        return
                    }

                    // Cập nhật thông tin tài khoản

                    sessionManager.saveSession(
                        token,
                        user
                    )

                    showGreeting()

                    // Lấy sự kiện từ Backend

                    loadFeaturedEvent()
                }

                override fun onFailure(

                    call: Call<UserResponse>,

                    t: Throwable

                ) {

                    if (
                        call.isCanceled ||
                        isFinishing ||
                        isDestroyed
                    ) return

                    tvFeaturedEvent.text =
                        "Không thể kết nối đến máy chủ"

                    btnFeaturedEvent.isEnabled = false

                    showMessage(
                        "Vui lòng kiểm tra kết nối mạng"
                    )
                }
            }
        )
    }

    // =========================================
    // LẤY SỰ KIỆN NỔI BẬT
    // =========================================

    private fun loadFeaturedEvent() {

        eventsCall?.cancel()

        featuredEvent = null

        tvFeaturedEvent.text =
            "Đang tải sự kiện..."

        btnFeaturedEvent.isEnabled = false

        val api =
            RetrofitClient.getApiService(this)

        eventsCall = api.getPublicEvents()

        eventsCall?.enqueue(

            object : Callback<EventListResponse> {

                override fun onResponse(

                    call: Call<EventListResponse>,

                    response: Response<EventListResponse>

                ) {

                    if (
                        call.isCanceled ||
                        isFinishing ||
                        isDestroyed
                    ) return

                    val result = response.body()

                    if (
                        !response.isSuccessful ||
                        result?.success != true
                    ) {

                        tvFeaturedEvent.text =
                            "Không thể tải sự kiện"

                        return
                    }

                    val events =
                        result.data.orEmpty()

                    val availableEvents =
                        events.filter { event ->

                            val status =
                                DateTimeUtils.getEventStatus(
                                    event.status,
                                    event.startTime,
                                    event.endTime
                                )

                            event.status == "published" &&
                                    (
                                            status == "Sắp diễn ra" ||
                                                    status == "Đang diễn ra"
                                            )
                        }

                    if (availableEvents.isEmpty()) {

                        tvFeaturedEvent.text =
                            "Hiện chưa có sự kiện"

                        return
                    }

                    // Ưu tiên sự kiện đang diễn ra,
                    // sau đó đến sự kiện sắp diễn ra

                    featuredEvent =
                        availableEvents.sortedWith(

                            compareBy<Event> {

                                if (
                                    DateTimeUtils.isRunning(
                                        it.startTime,
                                        it.endTime
                                    )
                                ) 0 else 1

                            }.thenBy {

                                DateTimeUtils.parseDateTime(
                                    it.startTime
                                )
                            }

                        ).firstOrNull()

                    displayFeaturedEvent()
                }

                override fun onFailure(

                    call: Call<EventListResponse>,

                    t: Throwable

                ) {

                    if (
                        call.isCanceled ||
                        isFinishing ||
                        isDestroyed
                    ) return

                    tvFeaturedEvent.text =
                        "Không thể tải dữ liệu sự kiện"

                    btnFeaturedEvent.isEnabled = false
                }
            }
        )
    }

    // =========================================
    // HIỂN THỊ SỰ KIỆN NỔI BẬT
    // =========================================

    private fun displayFeaturedEvent() {

        val event = featuredEvent ?: return

        val date =
            DateTimeUtils.formatDateTime(
                event.startTime
            )

        val status =
            DateTimeUtils.getEventStatus(
                event.status,
                event.startTime,
                event.endTime
            )

        tvFeaturedEvent.text =

            "${event.title}\n\n" +

                    "Thời gian: $date\n" +

                    "Địa điểm: ${event.location}\n" +

                    "Đăng ký: ${event.registeredCount}" +

                    "/${event.maxParticipants}\n" +

                    "Trạng thái: $status"

        btnFeaturedEvent.isEnabled = true
    }

    // =========================================
    // THIẾT LẬP CÁC NÚT CHỨC NĂNG
    // =========================================

    private fun setupButtons() {

        // Khám phá sự kiện

        findViewById<Button>(
            R.id.btnExploreEvents
        ).setOnClickListener {

            openEvents()
        }

        // Sự kiện đang diễn ra

        findViewById<Button>(
            R.id.btnRunningEvents
        ).setOnClickListener {

            openRunningEvents()
        }

        // Sự kiện đã đăng ký

        findViewById<Button>(
            R.id.btnRegistered
        ).setOnClickListener {

            openRegisteredEvents()
        }

        // Sự kiện đã tham gia

        findViewById<Button>(
            R.id.btnAttendedEvents
        ).setOnClickListener {

            openAttendedEvents()
        }

        // Quét mã QR

        findViewById<Button>(
            R.id.btnScanQR
        ).setOnClickListener {

            openScanQR()
        }

        // Thông báo
        // Tạm ẩn chức năng thông báo
        findViewById<Button>(
            R.id.btnNotifications
        ).setOnClickListener {

            openNotifications()
        }

        // Xem chi tiết sự kiện nổi bật

        btnFeaturedEvent.setOnClickListener {

            val event = featuredEvent

            if (event != null) {

                val intent = Intent(

                    this,

                    EventDetailActivity::class.java
                )

                intent.putExtra(
                    "event_id",
                    event.eventId
                )

                startActivity(intent)

            } else {

                openEvents()
            }
        }
    }

    // =========================================
    // THIẾT LẬP NAVIGATION BAR
    // =========================================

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

        // Đánh dấu trang chủ đang được chọn

        navHome.backgroundTintList =
            ColorStateList.valueOf(
                Color.parseColor("#EFF6FF")
            )

        navHome.setTextColor(
            Color.parseColor("#2563EB")
        )

        navHome.compoundDrawableTintList =
            ColorStateList.valueOf(
                Color.parseColor("#2563EB")
            )

        // Trang chủ

        navHome.setOnClickListener {

            loadUserInformation()
        }

        // Danh sách sự kiện

        navEvents.setOnClickListener {

            openEvents()
        }

        // Quét QR

        navScanQR.setOnClickListener {

            openScanQR()
        }

        // Sự kiện đã đăng ký

        navRegistered.setOnClickListener {

            openRegisteredEvents()
        }

        // Trang cá nhân

        navProfile.setOnClickListener {

            openProfile()
        }
    }

    // =========================================
    // ĐIỀU HƯỚNG
    // =========================================

    // Mở danh sách sự kiện

    private fun openEvents() {

        startActivity(
            Intent(
                this,
                EventsActivity::class.java
            )
        )
    }

    // Mở sự kiện đang diễn ra

    private fun openRunningEvents() {

        val intent = Intent(
            this,
            EventsActivity::class.java
        )

        intent.putExtra(
            "event_filter",
            "running"
        )

        startActivity(intent)
    }

    // Mở màn hình quét QR

    private fun openScanQR() {

        startActivity(
            Intent(
                this,
                ScanQRActivity::class.java
            )
        )
    }

    // Mở màn hình sự kiện đã đăng ký

    private fun openRegisteredEvents() {

        startActivity(
            Intent(
                this,
                RegisteredEventsActivity::class.java
            )
        )
    }

    // Mở màn hình sự kiện đã tham gia

    private fun openAttendedEvents() {

        startActivity(
            Intent(
                this,
                AttendedEventsActivity::class.java
            )
        )
    }

    // Mở màn hình thông báo

    private fun openNotifications() {

        showMessage(
            "Chức năng thông báo đang phát triển"
        )
    }

    // Mở màn hình cá nhân

    private fun openProfile() {

        startActivity(
            Intent(
                this,
                ProfileActivity::class.java
            )
        )
    }

    // =========================================
    // QUAY VỀ ĐĂNG NHẬP
    // =========================================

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

    // =========================================
    // XÓA PHIÊN ĐĂNG NHẬP
    // =========================================

    private fun logout() {

        sessionManager.clearSession()

        showMessage(
            "Phiên đăng nhập không hợp lệ. " +
                    "Vui lòng đăng nhập lại."
        )

        openLogin()
    }

    // =========================================
    // THÔNG BÁO
    // =========================================

    private fun showMessage(message: String) {

        Toast.makeText(
            this,
            message,
            Toast.LENGTH_SHORT
        ).show()
    }

    // =========================================
    // HỦY REQUEST KHI ĐÓNG ACTIVITY
    // =========================================

    override fun onDestroy() {

        userCall?.cancel()

        eventsCall?.cancel()

        super.onDestroy()
    }
}