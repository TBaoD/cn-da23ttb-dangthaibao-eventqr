package com.example.appeventqr

import android.Manifest
import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.BitmapFactory
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.view.View
import android.widget.Button
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast

import com.example.appeventqr.models.BasicResponse
import com.example.appeventqr.models.CheckinRequest
import com.example.appeventqr.network.RetrofitClient
import com.example.appeventqr.utils.SessionManager

import com.google.zxing.BarcodeFormat
import com.google.zxing.BinaryBitmap
import com.google.zxing.DecodeHintType
import com.google.zxing.MultiFormatReader
import com.google.zxing.RGBLuminanceSource
import com.google.zxing.ResultPoint
import com.google.zxing.common.HybridBinarizer

import com.journeyapps.barcodescanner.BarcodeCallback
import com.journeyapps.barcodescanner.BarcodeResult
import com.journeyapps.barcodescanner.BarcodeView
import com.journeyapps.barcodescanner.DefaultDecoderFactory

import retrofit2.Call
import retrofit2.Callback
import retrofit2.Response

import org.json.JSONObject
import java.util.concurrent.Executors

class ScanQRActivity : Activity() {

    private lateinit var barcodeScanner: BarcodeView

    private lateinit var btnFlash: Button
    private lateinit var btnSelectQRImage: Button
    private lateinit var btnScanAgain: Button

    private lateinit var txtScanStatus: TextView
    private lateinit var progressScan: ProgressBar

    private lateinit var sessionManager: SessionManager

    private var isFlashOn = false
    private var isProcessing = false
    private var isScanFinished = false
    private var isCameraRunning = false
    private var isActivityResumed = false
    private var isSelectingImage = false

    private var checkinCall: Call<BasicResponse>? = null

    private val imageExecutor =
        Executors.newSingleThreadExecutor()

    companion object {

        private const val CAMERA_PERMISSION_CODE = 100

        private const val SELECT_IMAGE_CODE = 200
    }

    override fun onCreate(savedInstanceState: Bundle?) {

        super.onCreate(savedInstanceState)

        setContentView(R.layout.activity_scan_qr)

        sessionManager = SessionManager(this)

        // Kiểm tra đăng nhập

        if (!sessionManager.isLoggedIn()) {

            openLogin()

            return
        }

        // Ánh xạ giao diện

        barcodeScanner =
            findViewById(R.id.barcodeScanner)

        btnFlash =
            findViewById(R.id.btnFlash)

        btnSelectQRImage =
            findViewById(R.id.btnSelectQRImage)

        btnScanAgain =
            findViewById(R.id.btnScanAgain)

        txtScanStatus =
            findViewById(R.id.txtScanStatus)

        progressScan =
            findViewById(R.id.progressScan)

        // Kiểm tra thiết bị có đèn flash không

        btnFlash.visibility =

            if (
                packageManager.hasSystemFeature(
                    PackageManager.FEATURE_CAMERA_FLASH
                )
            ) {

                View.VISIBLE

            } else {

                View.GONE
            }

        btnFlash.isEnabled = false

        setupScanner()

        setupButtons()

        setupNavigation()

        checkCameraPermission()
    }

    // =====================================
    // CẤU HÌNH QUÉT QR TỰ ĐỘNG
    // =====================================

    private fun setupScanner() {

        // Chỉ nhận diện mã QR Code

        barcodeScanner.decoderFactory =

            DefaultDecoderFactory(
                listOf(BarcodeFormat.QR_CODE)
            )

        // Quét liên tục bằng camera

        barcodeScanner.decodeContinuous(

            object : BarcodeCallback {

                override fun barcodeResult(

                    result: BarcodeResult?

                ) {

                    if (
                        isProcessing ||
                        isScanFinished ||
                        isSelectingImage ||
                        !isActivityResumed
                    ) return

                    val qrContent =
                        result?.text ?: return

                    if (qrContent.isBlank()) return

                    processQRCode(qrContent)
                }

                override fun possibleResultPoints(

                    resultPoints: MutableList<ResultPoint>?

                ) {
                    // Không hiển thị điểm hoặc khung quét
                }
            }
        )
    }

    // =====================================
    // THIẾT LẬP CÁC NÚT
    // =====================================

    private fun setupButtons() {

        // Bật hoặc tắt đèn flash

        btnFlash.setOnClickListener {

            toggleFlash()
        }

        // Chọn ảnh chứa mã QR

        btnSelectQRImage.setOnClickListener {

            openImagePicker()
        }

        // Quét lại

        btnScanAgain.setOnClickListener {

            resetScanner()
        }
    }

    // =====================================
    // KIỂM TRA QUYỀN CAMERA
    // =====================================

    private fun checkCameraPermission() {

        if (
            checkSelfPermission(
                Manifest.permission.CAMERA
            ) == PackageManager.PERMISSION_GRANTED
        ) {

            startScanner()

        } else {

            requestPermissions(

                arrayOf(
                    Manifest.permission.CAMERA
                ),

                CAMERA_PERMISSION_CODE
            )
        }
    }

    override fun onRequestPermissionsResult(

        requestCode: Int,

        permissions: Array<out String>,

        grantResults: IntArray

    ) {

        super.onRequestPermissionsResult(

            requestCode,

            permissions,

            grantResults
        )

        if (requestCode == CAMERA_PERMISSION_CODE) {

            if (
                grantResults.isNotEmpty() &&
                grantResults[0] ==
                PackageManager.PERMISSION_GRANTED
            ) {

                startScanner()

            } else {

                showStatus(

                    "Chưa được cấp quyền camera. " +
                            "Bạn vẫn có thể chọn ảnh QR.",

                    "#D97706"
                )

                btnFlash.isEnabled = false

                btnScanAgain.visibility =
                    View.VISIBLE

                btnScanAgain.text =
                    "Cấp quyền camera"
            }
        }
    }

    // =====================================
    // KHỞI ĐỘNG CAMERA
    // =====================================

    private fun startScanner() {

        if (!::barcodeScanner.isInitialized) return

        if (
            !isActivityResumed ||
            isProcessing ||
            isScanFinished ||
            isSelectingImage ||
            isCameraRunning
        ) return

        if (
            checkSelfPermission(
                Manifest.permission.CAMERA
            ) != PackageManager.PERMISSION_GRANTED
        ) return

        if (
            !packageManager.hasSystemFeature(
                PackageManager.FEATURE_CAMERA_ANY
            )
        ) {

            showStatus(

                "Thiết bị không có camera. " +
                        "Hãy chọn ảnh QR.",

                "#D97706"
            )

            return
        }

        try {

            barcodeScanner.resume()

            isCameraRunning = true

            btnFlash.isEnabled = true

            btnScanAgain.visibility = View.GONE

            showStatus(

                "Đang chờ nhận diện mã QR...",

                "#2563EB"
            )

        } catch (e: Exception) {

            isCameraRunning = false

            showStatus(

                "Không thể mở camera. Hãy chọn ảnh QR.",

                "#DC2626"
            )

            btnFlash.isEnabled = false
        }
    }

    // =====================================
    // TẠM DỪNG CAMERA
    // =====================================

    private fun pauseScanner() {

        if (!::barcodeScanner.isInitialized) return

        if (isCameraRunning) {

            if (isFlashOn) {

                barcodeScanner.setTorch(false)
            }

            barcodeScanner.pause()
        }

        isCameraRunning = false

        isFlashOn = false

        btnFlash.text = "Bật đèn flash"

        btnFlash.isEnabled = false
    }

    // =====================================
    // BẬT TẮT ĐÈN FLASH
    // =====================================

    private fun toggleFlash() {

        if (
            isProcessing ||
            !isCameraRunning
        ) return

        try {

            isFlashOn = !isFlashOn

            barcodeScanner.setTorch(isFlashOn)

            btnFlash.text =

                if (isFlashOn) {

                    "Tắt đèn flash"

                } else {

                    "Bật đèn flash"
                }

        } catch (e: Exception) {

            isFlashOn = false

            btnFlash.text = "Bật đèn flash"

            showMessage(
                "Không thể sử dụng đèn flash"
            )
        }
    }

    // =====================================
    // MỞ TRÌNH CHỌN FILE ẢNH
    // =====================================

    private fun openImagePicker() {

        if (
            isProcessing ||
            isSelectingImage
        ) return

        isSelectingImage = true

        pauseScanner()

        val intent = Intent(
            Intent.ACTION_OPEN_DOCUMENT
        )

        intent.addCategory(
            Intent.CATEGORY_OPENABLE
        )

        intent.type = "image/*"

        intent.addFlags(
            Intent.FLAG_GRANT_READ_URI_PERMISSION
        )

        try {

            startActivityForResult(

                intent,

                SELECT_IMAGE_CODE
            )

        } catch (e: Exception) {

            isSelectingImage = false

            showMessage(
                "Không thể mở trình chọn ảnh"
            )

            startScanner()
        }
    }

    // =====================================
    // NHẬN FILE ẢNH ĐÃ CHỌN
    // =====================================

    override fun onActivityResult(

        requestCode: Int,

        resultCode: Int,

        data: Intent?

    ) {

        super.onActivityResult(

            requestCode,

            resultCode,

            data
        )

        if (requestCode != SELECT_IMAGE_CODE) return

        isSelectingImage = false

        if (resultCode != RESULT_OK) {

            startScanner()

            return
        }

        val imageUri = data?.data

        if (imageUri == null) {

            showMessage(
                "Không tìm thấy ảnh đã chọn"
            )

            startScanner()

            return
        }

        decodeQRFromImage(imageUri)
    }

    // =====================================
    // ĐỌC QR TỪ FILE ẢNH
    // =====================================

    private fun decodeQRFromImage(uri: Uri) {

        if (isProcessing) return

        isScanFinished = false

        setProcessing(true)

        pauseScanner()

        showStatus(

            "Đang đọc mã QR từ ảnh...",

            "#2563EB"
        )

        // Xử lý ảnh trên luồng riêng
        // để không làm treo giao diện

        imageExecutor.execute {

            val qrContent = try {

                readQRCodeFromImage(uri)

            } catch (e: Exception) {

                null
            }

            runOnUiThread {

                if (
                    isFinishing ||
                    isDestroyed
                ) return@runOnUiThread

                setProcessing(false)

                if (qrContent.isNullOrBlank()) {

                    finishScan(

                        "Không tìm thấy mã QR trong ảnh. " +
                                "Vui lòng chọn ảnh rõ hơn.",

                        false
                    )

                } else {

                    processQRCode(qrContent)
                }
            }
        }
    }

    // =====================================
    // GIẢI MÃ ẢNH BẰNG ZXING
    // =====================================

    private fun readQRCodeFromImage(

        uri: Uri

    ): String? {

        // Đọc kích thước ảnh trước

        val bounds = BitmapFactory.Options().apply {

            inJustDecodeBounds = true
        }

        contentResolver.openInputStream(uri)?.use {

            BitmapFactory.decodeStream(

                it,

                null,

                bounds
            )
        }

        if (
            bounds.outWidth <= 0 ||
            bounds.outHeight <= 0
        ) return null

        // Giảm kích thước ảnh quá lớn
        // để tránh sử dụng quá nhiều RAM

        var sampleSize = 1

        while (
            bounds.outWidth / sampleSize > 2000 ||
            bounds.outHeight / sampleSize > 2000
        ) {

            sampleSize *= 2
        }

        val options = BitmapFactory.Options().apply {

            inSampleSize = sampleSize

            inPreferredConfig =
                android.graphics.Bitmap.Config.ARGB_8888
        }

        val bitmap =

            contentResolver.openInputStream(uri)?.use {

                BitmapFactory.decodeStream(

                    it,

                    null,

                    options
                )
            } ?: return null

        try {

            val width = bitmap.width

            val height = bitmap.height

            val pixels = IntArray(width * height)

            bitmap.getPixels(

                pixels,

                0,

                width,

                0,

                0,

                width,

                height
            )

            val source = RGBLuminanceSource(

                width,

                height,

                pixels
            )

            val hints = mapOf<DecodeHintType, Any>(

                DecodeHintType.POSSIBLE_FORMATS to

                        listOf(BarcodeFormat.QR_CODE),

                DecodeHintType.TRY_HARDER to true,

                DecodeHintType.CHARACTER_SET to "UTF-8"
            )

            val reader = MultiFormatReader()

            return try {

                val binaryBitmap = BinaryBitmap(

                    HybridBinarizer(source)
                )

                reader.decode(

                    binaryBitmap,

                    hints

                ).text

            } catch (e: Exception) {

                // Thử đọc mã QR đảo màu

                reader.reset()

                val invertedBitmap = BinaryBitmap(

                    HybridBinarizer(source.invert())
                )

                reader.decode(

                    invertedBitmap,

                    hints

                ).text

            } finally {

                reader.reset()
            }

        } finally {

            bitmap.recycle()
        }
    }

    // =====================================
    // XỬ LÝ NỘI DUNG MÃ QR
    // =====================================

    private fun processQRCode(qrContent: String) {

        if (
            isProcessing ||
            isScanFinished
        ) return

        // Dừng camera để tránh quét trùng

        pauseScanner()

        // Kiểm tra định dạng mã QR

        if (!isValidEventQRCode(qrContent)) {

            finishScan(

                "Mã QR không hợp lệ hoặc " +
                        "không thuộc hệ thống EventQR.",

                false
            )

            return
        }

        // Gửi nội dung QR lên Backend

        submitCheckin(qrContent)
    }

    // =====================================
    // KIỂM TRA ĐỊNH DẠNG QR EVENTQR
    // =====================================

    private fun isValidEventQRCode(

        qrContent: String

    ): Boolean {

        if (qrContent.length > 4096) return false

        return try {

            val json = JSONObject(qrContent)

            val type =
                json.optString("type")

            val eventId =
                json.optInt("event_id", -1)

            val token =
                json.optString("token")

            type == "EVENTQR_CHECKIN" &&

                    eventId > 0 &&

                    token.matches(
                        Regex("^[a-fA-F0-9]{64}$")
                    )

        } catch (e: Exception) {

            false
        }
    }

    // =====================================
    // GỬI YÊU CẦU ĐIỂM DANH
    // =====================================

    private fun submitCheckin(qrContent: String) {

        if (isProcessing) return

        setProcessing(true)

        showStatus(

            "Đang xác nhận điểm danh...",

            "#2563EB"
        )

        val request = CheckinRequest(

            payload = qrContent
        )

        val api =
            RetrofitClient.getApiService(this)

        checkinCall = api.scanCheckin(request)

        checkinCall?.enqueue(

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

                    setProcessing(false)

                    // Phiên đăng nhập hết hạn

                    if (response.code() == 401) {

                        sessionManager.clearSession()

                        showMessage(

                            "Phiên đăng nhập đã hết hạn"
                        )

                        openLogin()

                        return
                    }

                    // Backend từ chối điểm danh

                    if (!response.isSuccessful) {

                        val message = getErrorMessage(

                            response,

                            "Điểm danh không thành công"
                        )

                        finishScan(message, false)

                        return
                    }

                    val result = response.body()

                    if (result?.success == true) {

                        finishScan(

                            result.message
                                ?: "Điểm danh thành công!",

                            true
                        )

                    } else {

                        finishScan(

                            result?.message
                                ?: "Điểm danh thất bại",

                            false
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

                    setProcessing(false)

                    finishScan(

                        "Không xác định được kết quả điểm danh. " +
                                "Hãy kiểm tra mạng và danh sách đã đăng ký.",

                        false
                    )
                }
            }
        )
    }

    // =====================================
    // HIỂN THỊ KẾT QUẢ
    // =====================================

    private fun finishScan(

        message: String,

        success: Boolean

    ) {

        isScanFinished = true

        setProcessing(false)

        pauseScanner()

        showStatus(

            message,

            if (success) {

                "#16A34A"

            } else {

                "#DC2626"
            }
        )

        btnScanAgain.text = "Quét lại"

        btnScanAgain.visibility = View.VISIBLE

        btnSelectQRImage.isEnabled = true

        // Chỉ hiện hộp thoại khi Activity đang mở

        if (
            isActivityResumed &&
            !isFinishing &&
            !isDestroyed
        ) {

            val dialog = AlertDialog.Builder(this)

                .setTitle(

                    if (success) {

                        "Điểm danh thành công"

                    } else {

                        "Thông báo điểm danh"
                    }
                )

                .setMessage(message)

                .setPositiveButton("Đóng", null)

            if (success) {

                dialog.setNegativeButton(

                    "Xem sự kiện đã đăng ký"

                ) { _, _ ->

                    openRegisteredEvents()
                }
            }

            dialog.show()
        }
    }

    // =====================================
    // QUÉT LẠI
    // =====================================

    private fun resetScanner() {

        if (isProcessing) return

        isScanFinished = false

        btnScanAgain.text = "Quét lại"

        btnScanAgain.visibility = View.GONE

        btnSelectQRImage.isEnabled = true

        checkCameraPermission()
    }

    // =====================================
    // TRẠNG THÁI XỬ LÝ
    // =====================================

    private fun setProcessing(processing: Boolean) {

        isProcessing = processing

        progressScan.visibility =

            if (processing) {

                View.VISIBLE

            } else {

                View.GONE
            }

        btnSelectQRImage.isEnabled =
            !processing

        btnScanAgain.isEnabled =
            !processing

        btnFlash.isEnabled =

            !processing && isCameraRunning
    }

    // =====================================
    // HIỂN THỊ TRẠNG THÁI
    // =====================================

    private fun showStatus(

        message: String,

        color: String

    ) {

        txtScanStatus.text = message

        txtScanStatus.setTextColor(

            Color.parseColor(color)
        )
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

        // Trang quét QR hiện tại

        navScanQR.setOnClickListener {

            if (!isProcessing) {

                resetScanner()
            }
        }

        // Sự kiện đã đăng ký

        navRegistered.setOnClickListener {

            openRegisteredEvents()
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

    private fun openRegisteredEvents() {

        openPage(
            RegisteredEventsActivity::class.java
        )
    }

    private fun openPage(activityClass: Class<*>) {

        if (isProcessing) {

            showMessage(
                "Vui lòng chờ hệ thống xử lý"
            )

            return
        }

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

    private fun showMessage(message: String) {

        Toast.makeText(

            this,

            message,

            Toast.LENGTH_SHORT

        ).show()
    }

    // =====================================
    // VÒNG ĐỜI ACTIVITY
    // =====================================

    override fun onResume() {

        super.onResume()

        isActivityResumed = true

        if (
            ::barcodeScanner.isInitialized &&
            !isFinishing
        ) {

            startScanner()
        }
    }

    override fun onPause() {

        isActivityResumed = false

        pauseScanner()

        super.onPause()
    }

    override fun onDestroy() {

        pauseScanner()

        checkinCall?.cancel()

        imageExecutor.shutdownNow()

        super.onDestroy()
    }
}