package com.example.appeventqr

import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.graphics.Color
import android.os.Bundle
import android.text.Editable
import android.text.TextWatcher
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.AdapterView
import android.widget.ArrayAdapter
import android.widget.BaseAdapter
import android.widget.Button
import android.widget.EditText
import android.widget.ListView
import android.widget.ProgressBar
import android.widget.Spinner
import android.widget.TextView
import android.widget.Toast

import com.example.appeventqr.models.Checkin
import com.example.appeventqr.models.CheckinListResponse
import com.example.appeventqr.network.RetrofitClient
import com.example.appeventqr.utils.DateTimeUtils
import com.example.appeventqr.utils.SessionManager

import retrofit2.Call
import retrofit2.Callback
import retrofit2.Response

import org.json.JSONObject

class AttendedEventsActivity : Activity() {

    // =====================================
    // KHAI BÁO GIAO DIỆN
    // =====================================

    private lateinit var txtTotalAttended: TextView
    private lateinit var txtTotalQR: TextView
    private lateinit var txtTotalManual: TextView

    private lateinit var edtSearchAttended: EditText
    private lateinit var spinnerCheckinMethod: Spinner

    private lateinit var txtAttendedCount: TextView
    private lateinit var txtEmptyAttended: TextView

    private lateinit var listAttendedEvents: ListView
    private lateinit var progressAttended: ProgressBar
    private lateinit var btnRetryAttended: Button

    private lateinit var sessionManager: SessionManager

    private lateinit var attendedAdapter: AttendedAdapter

    // Danh sách dữ liệu gốc

    private val allEvents = mutableListOf<Checkin>()

    // Danh sách sau khi tìm kiếm và lọc

    private val filteredEvents = mutableListOf<Checkin>()

    private var attendedCall:
            Call<CheckinListResponse>? = null

    private var isLoading = false

    private var loadError: String? = null

    // =====================================
    // KHỞI TẠO ACTIVITY
    // =====================================

    override fun onCreate(savedInstanceState: Bundle?) {

        super.onCreate(savedInstanceState)

        setContentView(R.layout.activity_attended_events)

        sessionManager = SessionManager(this)

        // Kiểm tra đăng nhập

        if (!sessionManager.isLoggedIn()) {

            openLogin()

            return
        }

        // Ánh xạ giao diện

        txtTotalAttended =
            findViewById(R.id.txtTotalAttended)

        txtTotalQR =
            findViewById(R.id.txtTotalQR)

        txtTotalManual =
            findViewById(R.id.txtTotalManual)

        edtSearchAttended =
            findViewById(R.id.edtSearchAttended)

        spinnerCheckinMethod =
            findViewById(R.id.spinnerCheckinMethod)

        txtAttendedCount =
            findViewById(R.id.txtAttendedCount)

        txtEmptyAttended =
            findViewById(R.id.txtEmptyAttended)

        listAttendedEvents =
            findViewById(R.id.listAttendedEvents)

        progressAttended =
            findViewById(R.id.progressAttended)

        btnRetryAttended =
            findViewById(R.id.btnRetryAttended)

        // Khởi tạo Adapter

        attendedAdapter = AttendedAdapter()

        listAttendedEvents.adapter = attendedAdapter

        // Thiết lập chức năng

        setupButtons()

        setupSearch()

        setupFilter()

        setupNavigation()
    }

    // =====================================
    // TỰ ĐỘNG TẢI LẠI DỮ LIỆU
    // =====================================

    override fun onResume() {

        super.onResume()

        if (
            ::attendedAdapter.isInitialized &&
            sessionManager.isLoggedIn() &&
            !isFinishing
        ) {

            loadAttendedEvents()
        }
    }

    // =====================================
    // THIẾT LẬP NÚT CHỨC NĂNG
    // =====================================

    private fun setupButtons() {

        findViewById<Button>(R.id.btnBack)
            .setOnClickListener {

                finish()
            }

        btnRetryAttended.setOnClickListener {

            loadAttendedEvents()
        }
    }

    // =====================================
    // TẢI DANH SÁCH ĐÃ THAM GIA
    // =====================================

    private fun loadAttendedEvents() {

        attendedCall?.cancel()

        isLoading = true

        loadError = null

        allEvents.clear()

        filteredEvents.clear()

        updateStatistics()

        attendedAdapter.notifyDataSetChanged()

        updateEmptyState()

        val api =
            RetrofitClient.getApiService(this)

        attendedCall = api.getMyCheckins()

        attendedCall?.enqueue(

            object : Callback<CheckinListResponse> {

                override fun onResponse(

                    call: Call<CheckinListResponse>,

                    response: Response<CheckinListResponse>

                ) {

                    if (
                        call.isCanceled ||
                        call !== attendedCall ||
                        isFinishing ||
                        isDestroyed
                    ) return

                    isLoading = false

                    // Phiên đăng nhập không hợp lệ

                    if (response.code() == 401) {

                        sessionManager.clearSession()

                        showMessage(
                            "Phiên đăng nhập đã hết hạn"
                        )

                        openLogin()

                        return
                    }

                    // Backend trả về lỗi

                    if (!response.isSuccessful) {

                        loadError = getErrorMessage(

                            response,

                            "Không thể tải lịch sử điểm danh"
                        )

                        updateEmptyState()

                        return
                    }

                    val result = response.body()

                    if (result?.success == true) {

                        allEvents.clear()

                        allEvents.addAll(

                            result.data.orEmpty()
                                .sortedByDescending {

                                    DateTimeUtils.parseDateTime(
                                        it.checkedInAt
                                    )
                                }
                        )

                        updateStatistics()

                        applyFilters()

                    } else {

                        loadError = result?.message
                            ?: "Không thể tải dữ liệu"

                        updateEmptyState()
                    }
                }

                override fun onFailure(

                    call: Call<CheckinListResponse>,

                    t: Throwable

                ) {

                    if (
                        call.isCanceled ||
                        call !== attendedCall ||
                        isFinishing ||
                        isDestroyed
                    ) return

                    isLoading = false

                    loadError =
                        "Không thể kết nối đến máy chủ. " +
                                "Vui lòng thử lại."

                    updateEmptyState()
                }
            }
        )
    }

    // =====================================
    // THỐNG KÊ
    // =====================================

    private fun updateStatistics() {

        val total = allEvents.size

        val totalQR = allEvents.count {

            it.checkinMethod.equals(
                "qr",
                ignoreCase = true
            )
        }

        val totalManual = allEvents.count {

            it.checkinMethod.equals(
                "manual",
                ignoreCase = true
            )
        }

        txtTotalAttended.text = total.toString()

        txtTotalQR.text = totalQR.toString()

        txtTotalManual.text = totalManual.toString()
    }

    // =====================================
    // TÌM KIẾM SỰ KIỆN
    // =====================================

    private fun setupSearch() {

        edtSearchAttended.addTextChangedListener(

            object : TextWatcher {

                override fun beforeTextChanged(

                    s: CharSequence?,

                    start: Int,

                    count: Int,

                    after: Int

                ) {
                }

                override fun onTextChanged(

                    s: CharSequence?,

                    start: Int,

                    before: Int,

                    count: Int

                ) {

                    applyFilters()
                }

                override fun afterTextChanged(

                    s: Editable?

                ) {
                }
            }
        )
    }

    // =====================================
    // LỌC PHƯƠNG THỨC ĐIỂM DANH
    // =====================================

    private fun setupFilter() {

        val options = listOf(

            "Tất cả phương thức",

            "Điểm danh bằng QR",

            "Điểm danh thủ công"
        )

        val spinnerAdapter = ArrayAdapter(

            this,

            android.R.layout.simple_spinner_item,

            options
        )

        spinnerAdapter.setDropDownViewResource(

            android.R.layout.simple_spinner_dropdown_item
        )

        spinnerCheckinMethod.adapter = spinnerAdapter

        spinnerCheckinMethod.onItemSelectedListener =

            object : AdapterView.OnItemSelectedListener {

                override fun onItemSelected(

                    parent: AdapterView<*>?,

                    view: View?,

                    position: Int,

                    id: Long

                ) {

                    applyFilters()
                }

                override fun onNothingSelected(

                    parent: AdapterView<*>?

                ) {
                }
            }
    }

    // =====================================
    // ÁP DỤNG TÌM KIẾM VÀ BỘ LỌC
    // =====================================

    private fun applyFilters() {

        val keyword =
            edtSearchAttended.text.toString().trim()

        val selectedMethod =
            spinnerCheckinMethod.selectedItemPosition

        filteredEvents.clear()

        val result = allEvents.filter { event ->

            val matchesSearch =

                keyword.isEmpty() ||

                        event.title.orEmpty().contains(

                            keyword,

                            ignoreCase = true

                        ) ||

                        event.location.orEmpty().contains(

                            keyword,

                            ignoreCase = true
                        )

            val matchesMethod = when (selectedMethod) {

                1 -> event.checkinMethod.equals(

                    "qr",

                    ignoreCase = true
                )

                2 -> event.checkinMethod.equals(

                    "manual",

                    ignoreCase = true
                )

                else -> true
            }

            matchesSearch && matchesMethod
        }

        filteredEvents.addAll(result)

        attendedAdapter.notifyDataSetChanged()

        updateEmptyState()
    }

    // =====================================
    // TRẠNG THÁI DANH SÁCH
    // =====================================

    private fun updateEmptyState() {

        txtAttendedCount.text =

            if (isLoading) {

                "Đang tải dữ liệu..."

            } else if (loadError != null) {

                "Không thể tải dữ liệu"

            } else {

                "Tổng số: ${filteredEvents.size} sự kiện"
            }

        progressAttended.visibility =

            if (isLoading) {

                View.VISIBLE

            } else {

                View.GONE
            }

        btnRetryAttended.visibility =

            if (!isLoading && loadError != null) {

                View.VISIBLE

            } else {

                View.GONE
            }

        when {

            isLoading -> {

                listAttendedEvents.visibility = View.GONE

                txtEmptyAttended.visibility = View.VISIBLE

                txtEmptyAttended.text =
                    "Đang tải lịch sử điểm danh..."
            }

            loadError != null -> {

                listAttendedEvents.visibility = View.GONE

                txtEmptyAttended.visibility = View.VISIBLE

                txtEmptyAttended.text = loadError
            }

            filteredEvents.isEmpty() -> {

                listAttendedEvents.visibility = View.GONE

                txtEmptyAttended.visibility = View.VISIBLE

                txtEmptyAttended.text =

                    if (allEvents.isEmpty()) {

                        "Bạn chưa tham gia sự kiện nào"

                    } else {

                        "Không tìm thấy sự kiện phù hợp"
                    }
            }

            else -> {

                listAttendedEvents.visibility = View.VISIBLE

                txtEmptyAttended.visibility = View.GONE
            }
        }
    }

    // =====================================
    // ADAPTER HIỂN THỊ DANH SÁCH
    // =====================================

    private inner class AttendedAdapter : BaseAdapter() {

        override fun getCount(): Int {

            return filteredEvents.size
        }

        override fun getItem(position: Int): Checkin {

            return filteredEvents[position]
        }

        override fun getItemId(position: Int): Long {

            return filteredEvents[position]
                .checkinId.toLong()
        }

        override fun getView(

            position: Int,

            convertView: View?,

            parent: ViewGroup?

        ): View {

            val view = convertView

                ?: LayoutInflater
                    .from(this@AttendedEventsActivity)
                    .inflate(

                        R.layout.item_attended_event,

                        parent,

                        false
                    )

            val event = getItem(position)

            // Ánh xạ item

            val txtName = view.findViewById<TextView>(

                R.id.txtAttendedEventName
            )

            val txtDate = view.findViewById<TextView>(

                R.id.txtAttendedEventDate
            )

            val txtLocation = view.findViewById<TextView>(

                R.id.txtAttendedEventLocation
            )

            val txtStatus = view.findViewById<TextView>(

                R.id.txtAttendedEventStatus
            )

            val txtCheckinTime = view.findViewById<TextView>(

                R.id.txtAttendedCheckinTime
            )

            val txtMethod = view.findViewById<TextView>(

                R.id.txtAttendedCheckinMethod
            )

            val btnDetails = view.findViewById<Button>(

                R.id.btnAttendedDetails
            )

            // Tên sự kiện

            txtName.text = event.title
                ?: "Sự kiện"

            // Thời gian

            txtDate.text = DateTimeUtils.formatDateTime(

                event.startTime
            )

            // Địa điểm

            txtLocation.text = event.location
                ?: "Chưa xác định"

            // Trạng thái sự kiện

            val status = getEventStatus(event)

            txtStatus.text = status

            txtStatus.setTextColor(

                Color.parseColor(

                    when (status) {

                        "Đang diễn ra" -> "#16A34A"

                        "Sắp diễn ra" -> "#2563EB"

                        "Đã hủy" -> "#DC2626"

                        else -> "#64748B"
                    }
                )
            )

            // Thời gian điểm danh

            txtCheckinTime.text =

                "Điểm danh: " +

                        DateTimeUtils.formatDateTime(

                            event.checkedInAt
                        )

            // Phương thức điểm danh

            txtMethod.text =

                "Phương thức: " +

                        getMethodName(event.checkinMethod)

            // Xem chi tiết

            btnDetails.setOnClickListener {

                showEventDetails(event)
            }

            return view
        }
    }

    // =====================================
    // TRẠNG THÁI SỰ KIỆN
    // =====================================

    private fun getEventStatus(event: Checkin): String {

        return DateTimeUtils.getEventStatus(

            event.eventStatus ?: "",

            event.startTime,

            event.endTime
        )
    }

    // =====================================
    // TÊN PHƯƠNG THỨC ĐIỂM DANH
    // =====================================

    private fun getMethodName(method: String?): String {

        return when (method?.lowercase()) {

            "qr" -> "QR Code"

            "manual" -> "Thủ công"

            else -> "Chưa xác định"
        }
    }

    // =====================================
    // XEM CHI TIẾT SỰ KIỆN ĐÃ THAM GIA
    // =====================================

    private fun showEventDetails(event: Checkin) {

        val message = buildString {

            append("Trạng thái: ")

            append(getEventStatus(event))

            append("\n\n")

            append("Bắt đầu: ")

            append(

                DateTimeUtils.formatDateTime(
                    event.startTime
                )
            )

            append("\n\n")

            append("Kết thúc: ")

            append(

                DateTimeUtils.formatDateTime(
                    event.endTime
                )
            )

            append("\n\n")

            append("Địa điểm: ")

            append(
                event.location ?: "Chưa xác định"
            )

            append("\n\n")

            append("Thời gian điểm danh: ")

            append(

                DateTimeUtils.formatDateTime(
                    event.checkedInAt
                )
            )

            append("\n\n")

            append("Phương thức điểm danh: ")

            append(
                getMethodName(event.checkinMethod)
            )

            append("\n\n")

            append("Giới thiệu sự kiện:\n")

            append(

                event.description
                    ?.takeIf { it.isNotBlank() }

                    ?: "Chưa có mô tả"
            )
        }

        AlertDialog.Builder(this)

            .setTitle(

                event.title ?: "Chi tiết sự kiện"
            )

            .setMessage(message)

            .setPositiveButton("Đóng", null)

            .show()
    }

    // =====================================
    // ĐỌC THÔNG BÁO LỖI BACKEND
    // =====================================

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

        // Trang cá nhân

        navProfile.setOnClickListener {

            val intent = Intent(
                this,
                ProfileActivity::class.java
            )

            intent.flags =
                Intent.FLAG_ACTIVITY_CLEAR_TOP or
                        Intent.FLAG_ACTIVITY_SINGLE_TOP

            startActivity(intent)

            finish()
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
    // HỦY REQUEST KHI ĐÓNG ACTIVITY
    // =====================================

    override fun onDestroy() {

        attendedCall?.cancel()

        super.onDestroy()
    }
}