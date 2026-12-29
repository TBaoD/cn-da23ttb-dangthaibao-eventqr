package com.example.appeventqr

import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.content.res.ColorStateList
import android.graphics.Color
import android.os.Bundle
import android.widget.Button
import android.widget.TextView
import android.widget.Toast

import com.example.appeventqr.models.Event
import com.example.appeventqr.models.EventDetailResponse
import com.example.appeventqr.models.RegistrationRequest
import com.example.appeventqr.models.RegistrationStatus
import com.example.appeventqr.models.RegistrationStatusResponse
import com.example.appeventqr.models.BasicResponse

import com.example.appeventqr.network.RetrofitClient
import com.example.appeventqr.utils.DateTimeUtils
import com.example.appeventqr.utils.SessionManager

import retrofit2.Call
import retrofit2.Callback
import retrofit2.Response

import org.json.JSONObject
import java.time.Instant

class EventDetailActivity : Activity() {

    private lateinit var txtEventName: TextView
    private lateinit var txtEventStatus: TextView
    private lateinit var txtEventDate: TextView
    private lateinit var txtEventLocation: TextView
    private lateinit var txtEventOrganizer: TextView
    private lateinit var txtEventCapacity: TextView
    private lateinit var txtEventDescription: TextView

    private lateinit var btnBack: Button
    private lateinit var btnRegisterEvent: Button

    private lateinit var sessionManager: SessionManager

    private var eventId: Int = -1

    private var currentEvent: Event? = null

    private var registrationStatus: RegistrationStatus? = null

    private var eventCall: Call<EventDetailResponse>? = null

    private var statusCall: Call<RegistrationStatusResponse>? = null

    private var actionCall: Call<BasicResponse>? = null

    private var isProcessing = false

    override fun onCreate(savedInstanceState: Bundle?) {

        super.onCreate(savedInstanceState)

        setContentView(R.layout.activity_event_detail)

        sessionManager = SessionManager(this)

        // Kiểm tra phiên đăng nhập

        if (!sessionManager.isLoggedIn()) {

            openLogin()

            return
        }

        // Ánh xạ giao diện

        txtEventName =
            findViewById(R.id.txtEventName)

        txtEventStatus =
            findViewById(R.id.txtEventStatus)

        txtEventDate =
            findViewById(R.id.txtEventDate)

        txtEventLocation =
            findViewById(R.id.txtEventLocation)

        txtEventOrganizer =
            findViewById(R.id.txtEventOrganizer)

        txtEventCapacity =
            findViewById(R.id.txtEventCapacity)

        txtEventDescription =
            findViewById(R.id.txtEventDescription)

        btnBack =
            findViewById(R.id.btnBack)

        btnRegisterEvent =
            findViewById(R.id.btnRegisterEvent)

        // Nhận ID từ EventsActivity

        eventId = intent.getIntExtra(
            "event_id",
            -1
        )

        if (eventId <= 0) {

            showMessage("Không tìm thấy sự kiện")

            finish()

            return
        }

        // Quay lại danh sách sự kiện

        btnBack.setOnClickListener {

            finish()
        }

        // Xử lý nút đăng ký hoặc hủy đăng ký

        btnRegisterEvent.setOnClickListener {

            handleRegistration()
        }

        // Hiển thị trạng thái ban đầu

        txtEventName.text =
            "Đang tải sự kiện..."

        txtEventStatus.text = ""

        txtEventDate.text = ""

        txtEventLocation.text = ""

        txtEventOrganizer.text = ""

        txtEventCapacity.text = ""

        txtEventDescription.text = ""

        btnRegisterEvent.isEnabled = false

        btnRegisterEvent.text =
            "Đang tải dữ liệu..."

        // Lấy thông tin chi tiết

        loadEventDetails()
    }

    // =========================================
    // LẤY CHI TIẾT SỰ KIỆN
    // =========================================

    private fun loadEventDetails() {

        eventCall?.cancel()

        statusCall?.cancel()

        currentEvent = null

        registrationStatus = null

        setActionButton(
            "Đang tải dữ liệu...",
            false,
            "#64748B"
        )

        val api =
            RetrofitClient.getApiService(this)

        eventCall =
            api.getPublicEventById(eventId)

        eventCall?.enqueue(

            object : Callback<EventDetailResponse> {

                override fun onResponse(

                    call: Call<EventDetailResponse>,

                    response: Response<EventDetailResponse>

                ) {

                    if (
                        call.isCanceled ||
                        isFinishing ||
                        isDestroyed
                    ) return

                    if (checkUnauthorized(response.code())) {

                        return
                    }

                    if (!response.isSuccessful) {

                        showLoadError(
                            getErrorMessage(
                                response,
                                "Không thể tải chi tiết sự kiện"
                            )
                        )

                        return
                    }

                    val result = response.body()

                    val event = result?.data

                    if (
                        result?.success != true ||
                        event == null
                    ) {

                        showLoadError(
                            result?.message
                                ?: "Không tìm thấy sự kiện"
                        )

                        return
                    }

                    currentEvent = event

                    // Hiển thị thông tin

                    displayEvent(event)

                    // Kiểm tra trạng thái đăng ký

                    loadRegistrationStatus()
                }

                override fun onFailure(

                    call: Call<EventDetailResponse>,

                    t: Throwable

                ) {

                    if (
                        call.isCanceled ||
                        isFinishing ||
                        isDestroyed
                    ) return

                    showLoadError(
                        "Không thể kết nối đến máy chủ"
                    )
                }
            }
        )
    }

    // =========================================
    // HIỂN THỊ THÔNG TIN SỰ KIỆN
    // =========================================

    private fun displayEvent(event: Event) {

        txtEventName.text = event.title

        val status =
            DateTimeUtils.getEventStatus(

                event.status,

                event.startTime,

                event.endTime
            )

        txtEventStatus.text = status

        val statusColor = when (status) {

            "Sắp diễn ra" -> "#2563EB"

            "Đang diễn ra" -> "#16A34A"

            "Đã kết thúc" -> "#64748B"

            "Đã hủy" -> "#DC2626"

            else -> "#64748B"
        }

        txtEventStatus.setTextColor(
            Color.parseColor(statusColor)
        )

        // Thời gian bắt đầu

        val startTime =
            DateTimeUtils.formatDateTime(
                event.startTime
            )

        // Thời gian kết thúc

        val endTime =
            DateTimeUtils.formatDateTime(
                event.endTime
            )

        // Hạn đăng ký

        val deadline =
            if (event.registrationDeadline.isNullOrBlank()) {

                startTime

            } else {

                DateTimeUtils.formatDateTime(
                    event.registrationDeadline
                )
            }

        txtEventDate.text =

            "Bắt đầu: $startTime\n\n" +

                    "Kết thúc: $endTime\n\n" +

                    "Hạn đăng ký: $deadline"

        // Địa điểm

        txtEventLocation.text =
            "Địa điểm: ${event.location}"

        // Người tổ chức

        txtEventOrganizer.text =

            "Đơn vị tổ chức: " +

                    (event.organizerName ?: "Chưa xác định")

        // Số lượng đăng ký

        val remaining =

            (event.maxParticipants -
                    event.registeredCount)
                .coerceAtLeast(0)

        txtEventCapacity.text =

            "Số lượng đăng ký: " +

                    "${event.registeredCount}/" +

                    "${event.maxParticipants}\n\n" +

                    "Số chỗ còn lại: $remaining"

        // Nội dung sự kiện

        txtEventDescription.text =

            event.description
                ?.takeIf { it.isNotBlank() }
                ?: "Chưa có nội dung giới thiệu."
    }

    // =========================================
    // KIỂM TRA TRẠNG THÁI ĐĂNG KÝ
    // =========================================

    private fun loadRegistrationStatus() {

        statusCall?.cancel()

        registrationStatus = null

        setActionButton(

            "Đang kiểm tra đăng ký...",

            false,

            "#64748B"
        )

        val api =
            RetrofitClient.getApiService(this)

        statusCall =
            api.getRegistrationStatus(eventId)

        statusCall?.enqueue(

            object : Callback<RegistrationStatusResponse> {

                override fun onResponse(

                    call: Call<RegistrationStatusResponse>,

                    response: Response<RegistrationStatusResponse>

                ) {

                    if (
                        call.isCanceled ||
                        isFinishing ||
                        isDestroyed
                    ) return

                    if (checkUnauthorized(response.code())) {

                        return
                    }

                    if (!response.isSuccessful) {

                        showLoadError(

                            getErrorMessage(

                                response,

                                "Không thể kiểm tra đăng ký"
                            )
                        )

                        return
                    }

                    val result = response.body()

                    if (
                        result?.success != true ||
                        result.data == null
                    ) {

                        showLoadError(

                            result?.message
                                ?: "Không thể kiểm tra đăng ký"
                        )

                        return
                    }

                    registrationStatus = result.data

                    updateRegisterButton()
                }

                override fun onFailure(

                    call: Call<RegistrationStatusResponse>,

                    t: Throwable

                ) {

                    if (
                        call.isCanceled ||
                        isFinishing ||
                        isDestroyed
                    ) return

                    showLoadError(
                        "Không thể kiểm tra trạng thái đăng ký"
                    )
                }
            }
        )
    }

    // =========================================
    // CẬP NHẬT TRẠNG THÁI NÚT ĐĂNG KÝ
    // =========================================

    private fun updateRegisterButton() {

        if (isProcessing) return

        val event = currentEvent ?: return

        val registration =
            registrationStatus ?: return

        val now = Instant.now()

        val startTime =
            DateTimeUtils.parseDateTime(
                event.startTime
            )

        val endTime =
            DateTimeUtils.parseDateTime(
                event.endTime
            )

        val deadline =
            DateTimeUtils.parseDateTime(
                event.registrationDeadline
            )

        // Sự kiện đã hủy

        if (event.status == "cancelled") {

            setActionButton(
                "Sự kiện đã hủy",
                false,
                "#64748B"
            )

            return
        }

        // Đã điểm danh

        if (registration.isCheckedIn) {

            setActionButton(
                "Đã check-in",
                false,
                "#16A34A"
            )

            return
        }

        // Sự kiện đã kết thúc

        if (
            event.status == "completed" ||
            (endTime != null && !now.isBefore(endTime))
        ) {

            setActionButton(
                "Sự kiện đã kết thúc",
                false,
                "#64748B"
            )

            return
        }

        // Sự kiện chưa công bố

        if (event.status != "published") {

            setActionButton(
                "Sự kiện chưa mở đăng ký",
                false,
                "#64748B"
            )

            return
        }

        // Kiểm tra thời gian hợp lệ

        if (
            startTime == null ||
            endTime == null ||
            !endTime.isAfter(startTime) ||
            (
                    !event.registrationDeadline.isNullOrBlank() &&
                            deadline == null
                    )
        ) {

            setActionButton(
                "Thời gian chưa xác định",
                false,
                "#64748B"
            )

            return
        }

        // Người dùng đã đăng ký

        if (registration.isRegistered) {

            if (!now.isBefore(startTime)) {

                setActionButton(
                    "Bạn đã đăng ký",
                    false,
                    "#16A34A"
                )

            } else if (
                registration.registrationId != null &&
                registration.registrationId > 0
            ) {

                setActionButton(
                    "Hủy đăng ký",
                    true,
                    "#DC2626"
                )

            } else {

                setActionButton(
                    "Không thể hủy đăng ký",
                    false,
                    "#64748B"
                )
            }

            return
        }

        // Sự kiện đã bắt đầu

        if (!now.isBefore(startTime)) {

            setActionButton(
                "Sự kiện đã bắt đầu",
                false,
                "#64748B"
            )

            return
        }

        // Quá hạn đăng ký

        if (
            deadline != null &&
            !now.isBefore(deadline)
        ) {

            setActionButton(
                "Đã hết hạn đăng ký",
                false,
                "#64748B"
            )

            return
        }

        // Đã đủ số lượng người tham gia

        if (
            event.maxParticipants <= 0 ||
            event.registeredCount >= event.maxParticipants
        ) {

            setActionButton(
                "Đã đủ người tham gia",
                false,
                "#64748B"
            )

            return
        }

        // Đủ điều kiện đăng ký

        setActionButton(
            "Đăng ký tham gia",
            true,
            "#2563EB"
        )
    }

    // =========================================
    // XỬ LÝ KHI NHẤN NÚT
    // =========================================

    private fun handleRegistration() {

        if (isProcessing) return

        val event = currentEvent ?: return

        val registration =
            registrationStatus ?: return

        // Kiểm tra lại điều kiện theo thời gian hiện tại

        updateRegisterButton()

        if (!btnRegisterEvent.isEnabled) return

        if (registration.isRegistered) {

            val registrationId =
                registration.registrationId

            if (
                registrationId == null ||
                registrationId <= 0
            ) {

                showMessage(
                    "Không tìm thấy thông tin đăng ký"
                )

                return
            }

            showCancelDialog(
                event,
                registrationId
            )

        } else {

            showRegisterDialog(event)
        }
    }

    // =========================================
    // HỘP THOẠI XÁC NHẬN ĐĂNG KÝ
    // =========================================

    private fun showRegisterDialog(event: Event) {

        AlertDialog.Builder(this)

            .setTitle("Xác nhận đăng ký")

            .setMessage(

                "Bạn có muốn đăng ký tham gia sự kiện " +

                        "\"${event.title}\" không?"
            )

            .setNegativeButton("Quay lại", null)

            .setPositiveButton("Đăng ký") { _, _ ->

                registerEvent()
            }

            .show()
    }

    // =========================================
    // GỬI YÊU CẦU ĐĂNG KÝ
    // =========================================

    private fun registerEvent() {

        if (isProcessing) return

        val api =
            RetrofitClient.getApiService(this)

        val request =
            RegistrationRequest(eventId)

        submitAction(

            api.registerEvent(request),

            "Đang đăng ký...",

            "Đăng ký sự kiện thành công"
        )
    }

    // =========================================
    // HỘP THOẠI XÁC NHẬN HỦY
    // =========================================

    private fun showCancelDialog(

        event: Event,

        registrationId: Int

    ) {

        AlertDialog.Builder(this)

            .setTitle("Hủy đăng ký sự kiện")

            .setMessage(

                "Bạn có chắc chắn muốn hủy đăng ký " +

                        "sự kiện \"${event.title}\" không?"
            )

            .setNegativeButton("Quay lại", null)

            .setPositiveButton("Hủy đăng ký") { _, _ ->

                cancelRegistration(registrationId)
            }

            .show()
    }

    // =========================================
    // GỬI YÊU CẦU HỦY ĐĂNG KÝ
    // =========================================

    private fun cancelRegistration(

        registrationId: Int

    ) {

        if (isProcessing) return

        val api =
            RetrofitClient.getApiService(this)

        submitAction(

            api.cancelRegistration(registrationId),

            "Đang hủy đăng ký...",

            "Hủy đăng ký thành công"
        )
    }

    // =========================================
    // XỬ LÝ KẾT QUẢ ĐĂNG KÝ VÀ HỦY
    // =========================================

    private fun submitAction(

        requestCall: Call<BasicResponse>,

        loadingText: String,

        successText: String

    ) {

        if (isProcessing) return

        isProcessing = true

        setActionButton(
            loadingText,
            false,
            "#64748B"
        )

        actionCall = requestCall

        actionCall?.enqueue(

            object : Callback<BasicResponse> {

                override fun onResponse(

                    call: Call<BasicResponse>,

                    response: Response<BasicResponse>

                ) {

                    if (
                        call.isCanceled ||
                        isFinishing ||
                        isDestroyed
                    ) return

                    isProcessing = false

                    if (checkUnauthorized(response.code())) {

                        return
                    }

                    if (!response.isSuccessful) {

                        showMessage(

                            getErrorMessage(

                                response,

                                "Thao tác không thành công"
                            )
                        )

                        // Tải lại dữ liệu mới nhất

                        loadEventDetails()

                        return
                    }

                    val result = response.body()

                    if (result?.success == true) {

                        showMessage(

                            result.message ?: successText
                        )

                    } else {

                        showMessage(

                            result?.message
                                ?: "Thao tác không thành công"
                        )
                    }

                    // Cập nhật số lượng và trạng thái

                    loadEventDetails()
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

                    isProcessing = false

                    showMessage(

                        "Chưa xác định được kết quả. " +

                                "Đang tải lại thông tin sự kiện."
                    )

                    // Kiểm tra lại dữ liệu trên máy chủ

                    loadEventDetails()
                }
            }
        )
    }

    // =========================================
    // THAY ĐỔI NỘI DUNG VÀ MÀU NÚT
    // =========================================

    private fun setActionButton(

        title: String,

        enabled: Boolean,

        color: String

    ) {

        btnRegisterEvent.text = title

        btnRegisterEvent.isEnabled = enabled

        btnRegisterEvent.backgroundTintList =

            ColorStateList.valueOf(
                Color.parseColor(color)
            )

        btnRegisterEvent.setTextColor(
            Color.WHITE
        )
    }

    // =========================================
    // XỬ LÝ LỖI TẢI DỮ LIỆU
    // =========================================

    private fun showLoadError(message: String) {

        setActionButton(

            "Không thể tải dữ liệu",

            false,

            "#64748B"
        )

        if (currentEvent == null) {

            txtEventName.text =
                "Không thể tải sự kiện"

            txtEventDescription.text = message
        }

        showMessage(message)
    }

    // =========================================
    // ĐỌC THÔNG BÁO LỖI BACKEND
    // =========================================

    private fun getErrorMessage(

        response: Response<*>,

        defaultMessage: String

    ): String {

        return try {

            val errorBody =
                response.errorBody()?.string()

            if (!errorBody.isNullOrBlank()) {

                JSONObject(errorBody).optString(

                    "message",

                    defaultMessage
                )

            } else {

                defaultMessage
            }

        } catch (e: Exception) {

            defaultMessage
        }
    }

    // =========================================
    // KIỂM TRA QUYỀN TRUY CẬP
    // =========================================

    private fun checkUnauthorized(code: Int): Boolean {

        if (code == 401) {

            sessionManager.clearSession()

            showMessage(
                "Phiên đăng nhập đã hết hạn"
            )

            openLogin()

            return true
        }

        return false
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
    // HỦY REQUEST KHI ĐÓNG ACTIVITY
    // =========================================

    override fun onDestroy() {

        eventCall?.cancel()

        statusCall?.cancel()

        actionCall?.cancel()

        super.onDestroy()
    }
}