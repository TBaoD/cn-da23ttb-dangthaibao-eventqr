package com.example.appeventqr

import android.app.Activity
import android.app.AlertDialog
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

import com.example.appeventqr.models.Registration
import com.example.appeventqr.models.RegistrationListResponse
import com.example.appeventqr.models.BasicResponse

import com.example.appeventqr.network.RetrofitClient
import com.example.appeventqr.utils.DateTimeUtils
import com.example.appeventqr.utils.SessionManager

import retrofit2.Call
import retrofit2.Callback
import retrofit2.Response

import org.json.JSONObject
import java.time.Instant

class RegisteredEventsActivity : Activity() {

    private lateinit var sessionManager: SessionManager

    private lateinit var edtSearchRegistered: EditText
    private lateinit var spinnerRegisteredStatus: Spinner
    private lateinit var listRegisteredEvents: ListView

    private lateinit var txtRegisteredCount: TextView
    private lateinit var txtEmptyRegistered: TextView

    private lateinit var txtTotalRegistered: TextView
    private lateinit var txtNotCheckedIn: TextView
    private lateinit var txtCheckedIn: TextView

    private lateinit var registrationAdapter: RegistrationAdapter

    private val allRegistrations =
        mutableListOf<Registration>()

    private val filteredRegistrations =
        mutableListOf<Registration>()

    private var registrationsCall:
            Call<RegistrationListResponse>? = null

    private var cancelCall:
            Call<BasicResponse>? = null

    private var isLoading = false
    private var isCancelling = false
    private var loadError: String? = null

    override fun onCreate(savedInstanceState: Bundle?) {

        super.onCreate(savedInstanceState)

        setContentView(
            R.layout.activity_registered_events
        )

        sessionManager = SessionManager(this)

        // Kiểm tra đăng nhập

        if (!sessionManager.isLoggedIn()) {

            openLogin()

            return
        }

        // Ánh xạ giao diện

        edtSearchRegistered =
            findViewById(R.id.edtSearchRegistered)

        spinnerRegisteredStatus =
            findViewById(R.id.spinnerRegisteredStatus)

        listRegisteredEvents =
            findViewById(R.id.listRegisteredEvents)

        txtRegisteredCount =
            findViewById(R.id.txtRegisteredCount)

        txtEmptyRegistered =
            findViewById(R.id.txtEmptyRegistered)

        txtTotalRegistered =
            findViewById(R.id.txtTotalRegistered)

        txtNotCheckedIn =
            findViewById(R.id.txtNotCheckedIn)

        txtCheckedIn =
            findViewById(R.id.txtCheckedIn)

        // Khởi tạo Adapter

        registrationAdapter =
            RegistrationAdapter()

        listRegisteredEvents.adapter =
            registrationAdapter

        setupSearch()

        setupStatusFilter()

        setupNavigation()
    }

    override fun onResume() {

        super.onResume()

        if (
            ::sessionManager.isInitialized &&
            ::registrationAdapter.isInitialized &&
            sessionManager.isLoggedIn() &&
            !isFinishing &&
            !isCancelling
        ) {

            loadRegistrations()
        }
    }

    // =====================================
    // LẤY DANH SÁCH ĐÃ ĐĂNG KÝ
    // =====================================

    private fun loadRegistrations() {

        if (isCancelling) return

        registrationsCall?.cancel()

        isLoading = true

        loadError = null

        allRegistrations.clear()

        filteredRegistrations.clear()

        registrationAdapter.notifyDataSetChanged()

        txtTotalRegistered.text = "—"
        txtNotCheckedIn.text = "—"
        txtCheckedIn.text = "—"

        txtRegisteredCount.text =
            "Đang tải dữ liệu..."

        txtEmptyRegistered.text =
            "Đang tải sự kiện đã đăng ký..."

        txtEmptyRegistered.visibility =
            View.VISIBLE

        listRegisteredEvents.visibility =
            View.GONE

        val api =
            RetrofitClient.getApiService(this)

        registrationsCall =
            api.getMyRegistrations()

        registrationsCall?.enqueue(

            object : Callback<RegistrationListResponse> {

                override fun onResponse(

                    call: Call<RegistrationListResponse>,

                    response: Response<RegistrationListResponse>

                ) {

                    if (
                        call.isCanceled ||
                        isFinishing ||
                        isDestroyed
                    ) return

                    isLoading = false

                    if (checkUnauthorized(response.code())) {

                        return
                    }

                    if (!response.isSuccessful) {

                        showLoadError(
                            getErrorMessage(
                                response,
                                "Không thể tải danh sách"
                            )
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

                    allRegistrations.clear()

                    // Chỉ hiển thị đăng ký còn hiệu lực

                    allRegistrations.addAll(

                        result.data.orEmpty().filter {

                            it.registrationStatus ==
                                    "registered"
                        }
                    )

                    updateStatistics()

                    filterRegistrations()
                }

                override fun onFailure(

                    call: Call<RegistrationListResponse>,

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

    // =====================================
    // KIỂM TRA ĐÃ CHECK-IN
    // =====================================

    private fun hasCheckedIn(
        registration: Registration
    ): Boolean {

        return registration.checkinId != null ||
                !registration.checkedInAt.isNullOrBlank()
    }

    // =====================================
    // THỐNG KÊ
    // =====================================

    private fun updateStatistics() {

        val total = allRegistrations.size

        val checkedIn =
            allRegistrations.count {

                hasCheckedIn(it)
            }

        val notCheckedIn =
            total - checkedIn

        txtTotalRegistered.text =
            total.toString()

        txtCheckedIn.text =
            checkedIn.toString()

        txtNotCheckedIn.text =
            notCheckedIn.toString()
    }

    // =====================================
    // TÌM KIẾM
    // =====================================

    private fun setupSearch() {

        edtSearchRegistered.addTextChangedListener(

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

                    filterRegistrations()
                }

                override fun afterTextChanged(

                    s: Editable?

                ) {}
            }
        )
    }

    // =====================================
    // LỌC TRẠNG THÁI
    // =====================================

    private fun setupStatusFilter() {

        spinnerRegisteredStatus.onItemSelectedListener =

            object : AdapterView.OnItemSelectedListener {

                override fun onItemSelected(

                    parent: AdapterView<*>?,

                    view: View?,

                    position: Int,

                    id: Long

                ) {

                    filterRegistrations()
                }

                override fun onNothingSelected(

                    parent: AdapterView<*>?

                ) {}
            }
    }

    // =====================================
    // XỬ LÝ TÌM KIẾM VÀ LỌC
    // =====================================

    private fun filterRegistrations() {

        if (isLoading || loadError != null) return

        val keyword =
            edtSearchRegistered.text.toString().trim()

        val selectedStatus =
            spinnerRegisteredStatus.selectedItemPosition

        filteredRegistrations.clear()

        val results = allRegistrations.filter {

                registration ->

            val matchesKeyword =

                keyword.isEmpty() ||

                        registration.title.contains(
                            keyword,
                            ignoreCase = true
                        ) ||

                        registration.location.contains(
                            keyword,
                            ignoreCase = true
                        )

            val checkedIn =
                hasCheckedIn(registration)

            val matchesStatus = when (selectedStatus) {

                1 -> !checkedIn

                2 -> checkedIn

                else -> true
            }

            matchesKeyword && matchesStatus
        }

        filteredRegistrations.addAll(

            results.sortedByDescending {

                DateTimeUtils.parseDateTime(
                    it.registeredAt
                )
            }
        )

        registrationAdapter.notifyDataSetChanged()

        txtRegisteredCount.text =

            "Tìm thấy ${filteredRegistrations.size} sự kiện"

        if (filteredRegistrations.isEmpty()) {

            listRegisteredEvents.visibility =
                View.GONE

            txtEmptyRegistered.visibility =
                View.VISIBLE

            txtEmptyRegistered.text =

                if (allRegistrations.isEmpty()) {

                    "Bạn chưa đăng ký sự kiện nào"

                } else {

                    "Không tìm thấy sự kiện phù hợp"
                }

        } else {

            listRegisteredEvents.visibility =
                View.VISIBLE

            txtEmptyRegistered.visibility =
                View.GONE
        }
    }

    // =====================================
    // ADAPTER
    // =====================================

    private inner class RegistrationAdapter :
        BaseAdapter() {

        override fun getCount(): Int {

            return filteredRegistrations.size
        }

        override fun getItem(
            position: Int
        ): Registration {

            return filteredRegistrations[position]
        }

        override fun getItemId(
            position: Int
        ): Long {

            return getItem(position)
                .registrationId.toLong()
        }

        override fun getView(

            position: Int,

            convertView: View?,

            parent: ViewGroup?

        ): View {

            val view = convertView ?:

            LayoutInflater.from(
                this@RegisteredEventsActivity
            ).inflate(

                R.layout.item_registered_event,

                parent,

                false
            )

            val registration =
                getItem(position)

            val txtName =
                view.findViewById<TextView>(
                    R.id.txtRegisteredEventName
                )

            val txtDate =
                view.findViewById<TextView>(
                    R.id.txtRegisteredEventDate
                )

            val txtLocation =
                view.findViewById<TextView>(
                    R.id.txtRegisteredEventLocation
                )

            val txtStatus =
                view.findViewById<TextView>(
                    R.id.txtRegisteredEventStatus
                )

            val txtCheckinStatus =
                view.findViewById<TextView>(
                    R.id.txtCheckinStatus
                )

            val txtRegisteredAt =
                view.findViewById<TextView>(
                    R.id.txtRegisteredAt
                )

            val txtCheckedInAt =
                view.findViewById<TextView>(
                    R.id.txtCheckedInAt
                )

            val btnDetails =
                view.findViewById<Button>(
                    R.id.btnRegisteredDetails
                )

            val btnCancel =
                view.findViewById<Button>(
                    R.id.btnCancelRegistration
                )

            // Tên sự kiện

            txtName.text =
                registration.title

            // Thời gian

            txtDate.text =

                DateTimeUtils.formatDateTime(
                    registration.startTime
                )

            // Địa điểm

            txtLocation.text =
                registration.location

            // Trạng thái sự kiện

            val eventStatus =
                DateTimeUtils.getEventStatus(

                    registration.eventStatus,

                    registration.startTime,

                    registration.endTime
                )

            txtStatus.text = eventStatus

            val statusColor = when (eventStatus) {

                "Sắp diễn ra" -> "#2563EB"

                "Đang diễn ra" -> "#16A34A"

                "Đã hủy" -> "#DC2626"

                else -> "#64748B"
            }

            txtStatus.setTextColor(
                Color.parseColor(statusColor)
            )

            // Thời gian đăng ký

            txtRegisteredAt.text =

                "Ngày đăng ký: " +

                        DateTimeUtils.formatDateTime(
                            registration.registeredAt
                        )

            // Trạng thái điểm danh

            val checkedIn =
                hasCheckedIn(registration)

            if (checkedIn) {

                txtCheckinStatus.text =
                    "Đã check-in"

                txtCheckinStatus.setTextColor(
                    Color.parseColor("#16A34A")
                )

                txtCheckedInAt.visibility =
                    View.VISIBLE

                txtCheckedInAt.text =

                    "Check-in: " +

                            DateTimeUtils.formatDateTime(
                                registration.checkedInAt
                            )

            } else {

                txtCheckinStatus.text =
                    "Chưa check-in"

                txtCheckinStatus.setTextColor(
                    Color.parseColor("#D97706")
                )

                txtCheckedInAt.visibility =
                    View.GONE
            }

            // Xem chi tiết

            btnDetails.setOnClickListener {

                openEventDetails(registration)
            }

            // Hủy đăng ký

            val canCancel =
                canCancelRegistration(registration)

            btnCancel.visibility =

                if (canCancel) {

                    View.VISIBLE

                } else {

                    View.GONE
                }

            btnCancel.isEnabled =
                canCancel && !isCancelling

            btnCancel.setOnClickListener {

                if (
                    !isCancelling &&
                    canCancelRegistration(registration)
                ) {

                    showCancelDialog(registration)
                }
            }

            return view
        }
    }

    // =====================================
    // KIỂM TRA ĐIỀU KIỆN HỦY
    // =====================================

    private fun canCancelRegistration(

        registration: Registration

    ): Boolean {

        if (
            registration.registrationStatus !=
            "registered"
        ) return false

        if (
            registration.eventStatus !=
            "published"
        ) return false

        if (hasCheckedIn(registration)) {

            return false
        }

        val startTime =
            DateTimeUtils.parseDateTime(
                registration.startTime
            ) ?: return false

        return Instant.now().isBefore(startTime)
    }

    // =====================================
    // XÁC NHẬN HỦY ĐĂNG KÝ
    // =====================================

    private fun showCancelDialog(

        registration: Registration

    ) {

        AlertDialog.Builder(this)

            .setTitle("Hủy đăng ký")

            .setMessage(

                "Bạn có chắc chắn muốn hủy đăng ký " +

                        "sự kiện \"${registration.title}\" không?"
            )

            .setNegativeButton("Quay lại", null)

            .setPositiveButton("Hủy đăng ký") { _, _ ->

                cancelRegistration(registration)
            }

            .show()
    }

    // =====================================
    // GỬI YÊU CẦU HỦY ĐĂNG KÝ
    // =====================================

    private fun cancelRegistration(

        registration: Registration

    ) {

        if (isCancelling) return

        if (!canCancelRegistration(registration)) {

            showMessage(
                "Không thể hủy đăng ký sự kiện này"
            )

            return
        }

        isCancelling = true

        registrationAdapter.notifyDataSetChanged()

        val api =
            RetrofitClient.getApiService(this)

        cancelCall = api.cancelRegistration(

            registration.registrationId
        )

        cancelCall?.enqueue(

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

                    isCancelling = false

                    if (checkUnauthorized(response.code())) {

                        return
                    }

                    if (!response.isSuccessful) {

                        showMessage(

                            getErrorMessage(

                                response,

                                "Không thể hủy đăng ký"
                            )
                        )

                        loadRegistrations()

                        return
                    }

                    val result = response.body()

                    if (result?.success == true) {

                        showMessage(

                            result.message
                                ?: "Hủy đăng ký thành công"
                        )

                    } else {

                        showMessage(

                            result?.message
                                ?: "Hủy đăng ký thất bại"
                        )
                    }

                    // Tải lại danh sách

                    loadRegistrations()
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

                    isCancelling = false

                    showMessage(

                        "Chưa xác định được kết quả. " +

                                "Đang tải lại danh sách."
                    )

                    loadRegistrations()
                }
            }
        )
    }

    // =====================================
    // XEM CHI TIẾT SỰ KIỆN
    // =====================================

    private fun openEventDetails(

        registration: Registration

    ) {

        val intent = Intent(

            this,

            EventDetailActivity::class.java
        )

        intent.putExtra(

            "event_id",

            registration.eventId
        )

        startActivity(intent)
    }

    // =====================================
    // NAVBAR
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

        // Đánh dấu trang đã đăng ký

        navRegistered.backgroundTintList =

            ColorStateList.valueOf(
                Color.parseColor("#EFF6FF")
            )

        navRegistered.setTextColor(
            Color.parseColor("#2563EB")
        )

        navRegistered.compoundDrawableTintList =

            ColorStateList.valueOf(
                Color.parseColor("#2563EB")
            )

        // Trang chủ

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

        // Danh sách sự kiện

        navEvents.setOnClickListener {

            val intent = Intent(

                this,

                EventsActivity::class.java
            )

            intent.flags =

                Intent.FLAG_ACTIVITY_CLEAR_TOP or

                        Intent.FLAG_ACTIVITY_SINGLE_TOP

            startActivity(intent)

            finish()
        }

        // Quét QR

        navScanQR.setOnClickListener {

            startActivity(

                Intent(

                    this,

                    ScanQRActivity::class.java
                )
            )
        }

        // Tải lại danh sách đã đăng ký

        navRegistered.setOnClickListener {

            loadRegistrations()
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
    // XỬ LÝ LỖI
    // =====================================

    private fun showLoadError(message: String) {

        isLoading = false

        loadError = message

        allRegistrations.clear()

        filteredRegistrations.clear()

        registrationAdapter.notifyDataSetChanged()

        txtTotalRegistered.text = "—"
        txtNotCheckedIn.text = "—"
        txtCheckedIn.text = "—"

        listRegisteredEvents.visibility =
            View.GONE

        txtEmptyRegistered.visibility =
            View.VISIBLE

        txtRegisteredCount.text =
            "Không thể tải dữ liệu"

        txtEmptyRegistered.text =

            "$message\n\n" +

                    "Nhấn Đã đăng ký trên Navbar để tải lại"
    }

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
    // KIỂM TRA PHIÊN ĐĂNG NHẬP
    // =====================================

    private fun checkUnauthorized(
        code: Int
    ): Boolean {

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

    private fun showMessage(message: String) {

        Toast.makeText(

            this,

            message,

            Toast.LENGTH_SHORT

        ).show()
    }

    override fun onDestroy() {

        registrationsCall?.cancel()

        cancelCall?.cancel()

        super.onDestroy()
    }
}