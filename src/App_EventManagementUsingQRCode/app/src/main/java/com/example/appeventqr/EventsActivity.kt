package com.example.appeventqr

import android.app.Activity
import android.content.Intent
import android.content.res.ColorStateList
import android.graphics.Color
import android.os.Bundle
import android.text.Editable
import android.text.TextWatcher
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.*

import com.example.appeventqr.models.Event
import com.example.appeventqr.models.EventListResponse

import com.example.appeventqr.network.RetrofitClient
import com.example.appeventqr.utils.DateTimeUtils
import com.example.appeventqr.utils.SessionManager

import retrofit2.Call
import retrofit2.Callback
import retrofit2.Response

class EventsActivity : Activity() {

    private lateinit var edtSearchEvents: EditText
    private lateinit var spinnerStatus: Spinner
    private lateinit var listEvents: ListView
    private lateinit var txtEventCount: TextView
    private lateinit var txtEmptyEvents: TextView

    private lateinit var sessionManager: SessionManager
    private lateinit var eventAdapter: EventAdapter

    private val allEvents = mutableListOf<Event>()
    private val filteredEvents = mutableListOf<Event>()

    private var eventsCall: Call<EventListResponse>? = null

    private var isLoading = false
    private var loadError: String? = null

    override fun onCreate(savedInstanceState: Bundle?) {

        super.onCreate(savedInstanceState)

        setContentView(R.layout.activity_events)

        sessionManager = SessionManager(this)

        // Kiểm tra đăng nhập

        if (!sessionManager.isLoggedIn()) {

            openLogin()

            return
        }

        // Ánh xạ giao diện

        edtSearchEvents =
            findViewById(R.id.edtSearchEvents)

        spinnerStatus =
            findViewById(R.id.spinnerStatus)

        listEvents =
            findViewById(R.id.listEvents)

        txtEventCount =
            findViewById(R.id.txtEventCount)

        txtEmptyEvents =
            findViewById(R.id.txtEmptyEvents)

        // Khởi tạo Adapter

        eventAdapter = EventAdapter()

        listEvents.adapter = eventAdapter

        // Thiết lập chức năng

        setupSearch()

        setupStatusFilter()

        setupNavigation()

        // Nhận bộ lọc từ trang chủ

        applyIntentFilter(intent)
    }

    override fun onResume() {

        super.onResume()

        if (
            ::sessionManager.isInitialized &&
            ::eventAdapter.isInitialized &&
            sessionManager.isLoggedIn() &&
            !isFinishing
        ) {

            loadEvents()
        }
    }

    override fun onNewIntent(intent: Intent) {

        super.onNewIntent(intent)

        setIntent(intent)

        if (::spinnerStatus.isInitialized) {

            applyIntentFilter(intent)
        }
    }

    // =========================================
    // NHẬN BỘ LỌC TỪ TRANG CHỦ
    // =========================================

    private fun applyIntentFilter(intent: Intent) {

        val eventFilter =
            intent.getStringExtra("event_filter")

        when (eventFilter) {

            "upcoming" -> spinnerStatus.setSelection(1)

            "running" -> spinnerStatus.setSelection(2)

            "ended" -> spinnerStatus.setSelection(3)

            else -> spinnerStatus.setSelection(0)
        }
    }

    // =========================================
    // LẤY DANH SÁCH SỰ KIỆN TỪ BACKEND
    // =========================================

    private fun loadEvents() {

        eventsCall?.cancel()

        isLoading = true

        loadError = null

        allEvents.clear()

        filteredEvents.clear()

        eventAdapter.notifyDataSetChanged()

        txtEventCount.text =
            "Đang tải dữ liệu..."

        txtEmptyEvents.text =
            "Đang tải danh sách sự kiện..."

        txtEmptyEvents.visibility =
            View.VISIBLE

        listEvents.visibility =
            View.GONE

        val api =
            RetrofitClient.getApiService(this)

        eventsCall =
            api.getPublicEvents()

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

                    isLoading = false

                    // Kiểm tra phiên đăng nhập

                    if (
                        response.code() == 401 ||
                        response.code() == 403
                    ) {

                        sessionManager.clearSession()

                        showMessage(
                            "Phiên đăng nhập không còn hợp lệ"
                        )

                        openLogin()

                        return
                    }

                    // Kiểm tra kết quả API

                    if (!response.isSuccessful) {

                        showLoadError(

                            "Không thể tải danh sách sự kiện " +

                                    "(${response.code()})"
                        )

                        return
                    }

                    val result = response.body()

                    if (result?.success != true) {

                        showLoadError(

                            result?.message
                                ?: "Không thể tải dữ liệu"
                        )

                        return
                    }

                    allEvents.clear()

                    allEvents.addAll(
                        result.data.orEmpty()
                    )

                    filterEvents()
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

                    isLoading = false

                    showLoadError(
                        "Không thể kết nối đến máy chủ"
                    )
                }
            }
        )
    }

    // =========================================
    // TÌM KIẾM SỰ KIỆN
    // =========================================

    private fun setupSearch() {

        edtSearchEvents.addTextChangedListener(

            object : TextWatcher {

                override fun beforeTextChanged(

                    s: CharSequence?,

                    start: Int,

                    count: Int,

                    after: Int

                ) {}

                override fun onTextChanged(

                    s: CharSequence?,

                    start: Int,

                    before: Int,

                    count: Int

                ) {

                    filterEvents()
                }

                override fun afterTextChanged(

                    s: Editable?

                ) {}
            }
        )
    }

    // =========================================
    // LỌC TRẠNG THÁI SỰ KIỆN
    // =========================================

    private fun setupStatusFilter() {

        spinnerStatus.onItemSelectedListener =

            object : AdapterView.OnItemSelectedListener {

                override fun onItemSelected(

                    parent: AdapterView<*>?,

                    view: View?,

                    position: Int,

                    id: Long

                ) {

                    filterEvents()
                }

                override fun onNothingSelected(

                    parent: AdapterView<*>?

                ) {}
            }
    }

    // =========================================
    // XỬ LÝ TÌM KIẾM VÀ LỌC
    // =========================================

    private fun filterEvents() {

        if (isLoading || loadError != null) return

        val keyword =
            edtSearchEvents.text.toString().trim()

        val selectedStatus =
            spinnerStatus.selectedItemPosition

        filteredEvents.clear()

        val results = allEvents.filter { event ->

            // Tìm kiếm theo tên và địa điểm

            val matchesKeyword =

                keyword.isEmpty() ||

                        event.title.contains(
                            keyword,
                            ignoreCase = true
                        ) ||

                        event.location.contains(
                            keyword,
                            ignoreCase = true
                        )

            // Lấy trạng thái sự kiện

            val eventStatus =
                DateTimeUtils.getEventStatus(

                    event.status,

                    event.startTime,

                    event.endTime
                )

            // Lọc theo Spinner

            val matchesStatus = when (selectedStatus) {

                1 -> eventStatus == "Sắp diễn ra"

                2 -> eventStatus == "Đang diễn ra"

                3 -> eventStatus == "Đã kết thúc"

                else -> true
            }

            matchesKeyword && matchesStatus
        }

        // Sắp xếp theo thời gian bắt đầu

        filteredEvents.addAll(

            results.sortedBy {

                DateTimeUtils.parseDateTime(
                    it.startTime
                )
            }
        )

        eventAdapter.notifyDataSetChanged()

        txtEventCount.text =

            "Tìm thấy ${filteredEvents.size} sự kiện"

        // Kiểm tra danh sách rỗng

        if (filteredEvents.isEmpty()) {

            listEvents.visibility =
                View.GONE

            txtEmptyEvents.visibility =
                View.VISIBLE

            txtEmptyEvents.text =

                if (allEvents.isEmpty()) {

                    "Hiện chưa có sự kiện nào"

                } else {

                    "Không tìm thấy sự kiện phù hợp"
                }

        } else {

            listEvents.visibility =
                View.VISIBLE

            txtEmptyEvents.visibility =
                View.GONE
        }
    }

    // =========================================
    // ADAPTER HIỂN THỊ DANH SÁCH SỰ KIỆN
    // =========================================

    private inner class EventAdapter : BaseAdapter() {

        override fun getCount(): Int {

            return filteredEvents.size
        }

        override fun getItem(position: Int): Event {

            return filteredEvents[position]
        }

        override fun getItemId(position: Int): Long {

            return getItem(position).eventId.toLong()
        }

        override fun getView(

            position: Int,

            convertView: View?,

            parent: ViewGroup?

        ): View {

            val view = convertView ?:

            LayoutInflater.from(
                this@EventsActivity
            ).inflate(

                R.layout.item_event,

                parent,

                false
            )

            val event = getItem(position)

            // Ánh xạ các thành phần item_event.xml

            val txtEventName =
                view.findViewById<TextView>(
                    R.id.txtEventName
                )

            val txtEventDate =
                view.findViewById<TextView>(
                    R.id.txtEventDate
                )

            val txtEventLocation =
                view.findViewById<TextView>(
                    R.id.txtEventLocation
                )

            val txtEventStatus =
                view.findViewById<TextView>(
                    R.id.txtEventStatus
                )

            val txtEventParticipants =
                view.findViewById<TextView>(
                    R.id.txtEventParticipants
                )

            val progressParticipants =
                view.findViewById<ProgressBar>(
                    R.id.progressParticipants
                )

            val btnEventDetails =
                view.findViewById<Button>(
                    R.id.btnEventDetails
                )

            // Tên sự kiện

            txtEventName.text = event.title

            // Thời gian sự kiện

            txtEventDate.text =

                DateTimeUtils.formatDateTime(
                    event.startTime
                )

            // Địa điểm

            txtEventLocation.text =
                event.location

            // Trạng thái sự kiện

            val eventStatus =
                DateTimeUtils.getEventStatus(

                    event.status,

                    event.startTime,

                    event.endTime
                )

            txtEventStatus.text = eventStatus

            val statusColor = when (eventStatus) {

                "Sắp diễn ra" -> "#2563EB"

                "Đang diễn ra" -> "#16A34A"

                "Đã kết thúc" -> "#64748B"

                "Đã hủy" -> "#DC2626"

                else -> "#64748B"
            }

            txtEventStatus.setTextColor(

                Color.parseColor(statusColor)
            )

            // Số lượng đăng ký

            txtEventParticipants.text =

                "Đã đăng ký: " +

                        "${event.registeredCount}/" +

                        "${event.maxParticipants}"

            // Thanh tiến trình

            val maxParticipants =
                event.maxParticipants.coerceAtLeast(1)

            progressParticipants.max =
                maxParticipants

            progressParticipants.progress =

                event.registeredCount.coerceIn(
                    0,
                    maxParticipants
                )

            // Kiểm tra sự kiện đã đủ người

            val isFull =

                event.maxParticipants > 0 &&

                        event.registeredCount >=
                        event.maxParticipants

            val participantColor =

                if (isFull) {

                    "#DC2626"

                } else {

                    "#475569"
                }

            txtEventParticipants.setTextColor(

                Color.parseColor(participantColor)
            )

            progressParticipants.progressTintList =

                ColorStateList.valueOf(

                    Color.parseColor(

                        if (isFull) {

                            "#DC2626"

                        } else {

                            "#2563EB"
                        }
                    )
                )

            // Xem chi tiết sự kiện

            btnEventDetails.setOnClickListener {

                openEventDetails(event)
            }

            return view
        }
    }

    // =========================================
    // MỞ CHI TIẾT SỰ KIỆN
    // =========================================

    private fun openEventDetails(event: Event) {

        val intent = Intent(

            this,

            EventDetailActivity::class.java
        )

        // Truyền ID sự kiện

        intent.putExtra(

            "event_id",

            event.eventId
        )

        intent.putExtra(

            "event_name",

            event.title
        )

        intent.putExtra(

            "event_date",

            DateTimeUtils.formatDateTime(
                event.startTime
            )
        )

        intent.putExtra(

            "event_location",

            event.location
        )

        intent.putExtra(

            "event_status",

            DateTimeUtils.getEventStatus(

                event.status,

                event.startTime,

                event.endTime
            )
        )

        intent.putExtra(

            "event_description",

            event.description
        )

        intent.putExtra(

            "event_registered_count",

            event.registeredCount
        )

        intent.putExtra(

            "event_max_participants",

            event.maxParticipants
        )

        startActivity(intent)
    }

    // =========================================
    // THANH ĐIỀU HƯỚNG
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

        // Đánh dấu trang sự kiện đang được chọn

        navEvents.backgroundTintList =

            ColorStateList.valueOf(
                Color.parseColor("#EFF6FF")
            )

        navEvents.setTextColor(
            Color.parseColor("#2563EB")
        )

        navEvents.compoundDrawableTintList =

            ColorStateList.valueOf(
                Color.parseColor("#2563EB")
            )

        // TRANG CHỦ

        navHome.setOnClickListener {

            val intent = Intent(

                this,

                HomeActivity::class.java
            )

            intent.flags =

                Intent.FLAG_ACTIVITY_CLEAR_TOP or

                        Intent.FLAG_ACTIVITY_SINGLE_TOP

            startActivity(intent)

            finish()
        }

        // DANH SÁCH SỰ KIỆN

        navEvents.setOnClickListener {

            loadEvents()
        }

        // QUÉT QR

        navScanQR.setOnClickListener {

            val intent = Intent(

                this,

                ScanQRActivity::class.java
            )

            startActivity(intent)
        }

        // SỰ KIỆN ĐÃ ĐĂNG KÝ

        navRegistered.setOnClickListener {

            val intent = Intent(

                this,

                RegisteredEventsActivity::class.java
            )

            intent.flags =

                Intent.FLAG_ACTIVITY_CLEAR_TOP or

                        Intent.FLAG_ACTIVITY_SINGLE_TOP

            startActivity(intent)

            finish()
        }

        // TRANG CÁ NHÂN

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

    // =========================================
    // XỬ LÝ LỖI TẢI DỮ LIỆU
    // =========================================

    private fun showLoadError(message: String) {

        isLoading = false

        loadError = message

        allEvents.clear()

        filteredEvents.clear()

        eventAdapter.notifyDataSetChanged()

        listEvents.visibility =
            View.GONE

        txtEmptyEvents.visibility =
            View.VISIBLE

        txtEventCount.text =
            "Không thể tải dữ liệu"

        txtEmptyEvents.text =

            "$message\n\n" +

                    "Nhấn Sự kiện trên Navbar để tải lại"
    }

    // =========================================
    // QUAY VỀ TRANG ĐĂNG NHẬP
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

        eventsCall?.cancel()

        super.onDestroy()
    }
}