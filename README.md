# cn-da23ttb-dangthaibao-eventqr
# EventQR – Hệ thống đăng ký và quản lý sự kiện bằng QR Code

## 1. Giới thiệu

**EventQR** là hệ thống hỗ trợ đăng ký và quản lý sự kiện trực tuyến, được xây dựng nhằm đơn giản hóa quy trình tổ chức, quản lý người tham gia và xác nhận điểm danh bằng mã QR Code.

Hệ thống bao gồm Website quản trị dành cho Admin và Organizer, kết hợp với ứng dụng Android dành cho người tham gia sự kiện. Các nền tảng sử dụng chung Backend và cơ sở dữ liệu để trao đổi, quản lý dữ liệu tập trung.

## 2. Mục tiêu dự án

- Xây dựng hệ thống quản lý sự kiện tập trung.
- Hỗ trợ người dùng tìm kiếm và đăng ký tham gia sự kiện.
- Hỗ trợ Admin và Organizer quản lý sự kiện và người tham gia.
- Ứng dụng QR Code vào quy trình xác nhận điểm danh.
- Xây dựng hệ thống có khả năng trao đổi dữ liệu giữa Website và ứng dụng Android thông qua RESTful API.

## 3. Công nghệ sử dụng

### Website

| Công nghệ | Vai trò |
|---|---|
| ReactJS | Xây dựng giao diện người dùng |
| HTML, CSS, JavaScript | Xây dựng và xử lý giao diện |
| Bootstrap | Hỗ trợ thiết kế giao diện |
| Node.js | Môi trường chạy Backend |
| Express.js | Xây dựng RESTful API |

### Android

| Công nghệ | Vai trò |
|---|---|
| Kotlin | Ngôn ngữ lập trình Android |
| Android Studio | Môi trường phát triển |
| Retrofit | Gửi và nhận dữ liệu từ API |
| OkHttp | Hỗ trợ giao tiếp HTTP |

### Cơ sở dữ liệu và bảo mật

| Công nghệ | Vai trò |
|---|---|
| MySQL | Lưu trữ và quản lý dữ liệu |
| JWT | Xác thực người dùng |
| BCrypt | Băm mật khẩu |
| QR Code | Hỗ trợ xác nhận điểm danh |

## 4. Chức năng chính

### 4.1. Website quản trị

**Admin**
- Quản lý tài khoản người dùng.
- Quản lý thông tin sự kiện.
- Theo dõi hoạt động đăng ký.
- Quản lý và theo dõi điểm danh.
- Xem thống kê tổng quan hệ thống.

**Organizer**
- Tạo và quản lý sự kiện.
- Theo dõi danh sách người đăng ký.
- Kích hoạt chức năng điểm danh.
- Quản lý quá trình check-in.
- Xem thống kê sự kiện phụ trách.

### 4.2. Ứng dụng Android

**Người tham gia**
- Đăng ký và đăng nhập tài khoản.
- Xem danh sách sự kiện.
- Xem thông tin chi tiết sự kiện.
- Đăng ký tham gia sự kiện.
- Theo dõi danh sách sự kiện đã đăng ký.
- Quét QR Code để xác nhận điểm danh.
- Quản lý thông tin cá nhân.

## 5. Cấu trúc thư mục dự án

```text
cn-da23ttb-dangthaibao-eventqr/
│
├── setup/
│   └── ...
│
├── progress-report/
│   ├── Bao_cao_tuan1.pdf
│   ├── Bao_cao_tuan2.pdf
│   └── Bao_cao_tuan3.pdf
│
├── src/
│   ├── App_EventManagementUsingQRCode/
│   │   └── ...                 # Android Application
│   │
│   └── Web_EventManagementUsingQRCode/
│       ├── backend/
│       │   ├── config/
│       │   ├── controllers/
│       │   ├── middlewares/
│       │   ├── models/
│       │   ├── routes/
│       │   ├── services/
│       │   ├── utils/
│       │   ├── .env
│       │   └── package.json
│       │
│       └── frontend/
│           ├── public/
│           ├── src/
│           ├── package.json
│           └── ...
│
├── thesis/
│   └── doc/
│       └── BaoCao.docx
│
└── README.md
```

## 6. Hướng dẫn cài đặt và chạy dự án

### 6.1. Yêu cầu môi trường

Cài đặt các công cụ cần thiết:

- Node.js và npm.
- MySQL Server.
- Android Studio.
- JDK phù hợp với cấu hình Gradle của dự án.
- Visual Studio Code (khuyến nghị cho Website và Backend).

### 6.2. Clone repository

```bash
git clone https://github.com/TBaoD/cn-da23ttb-dangthaibao-eventqr.git

cd cn-da23ttb-dangthaibao-eventqr
```

### 6.3. Cấu hình cơ sở dữ liệu

1. Khởi động MySQL Server.
2. Tạo cơ sở dữ liệu theo cấu trúc được cung cấp trong thư mục `setup`.
3. Cấu hình thông tin kết nối cơ sở dữ liệu trong file `.env` của Backend.

### 6.4. Chạy Backend

Mở Terminal tại thư mục Backend:

```bash
cd src/Web_EventManagementUsingQRCode/backend
```

Cài đặt các thư viện:

```bash
npm install
```

Tạo file `.env` và cấu hình các biến môi trường theo yêu cầu của mã nguồn Backend.

Khởi chạy Backend bằng script được khai báo trong `package.json`:

```bash
npm run dev
```

### 6.5. Chạy Frontend

Mở Terminal mới:

```bash
cd src/Web_EventManagementUsingQRCode/frontend
```

Cài đặt thư viện:

```bash
npm install
```

Khởi chạy Website:

```bash
npm run dev
```

Sau khi khởi chạy thành công, truy cập địa chỉ Local được hiển thị trong Terminal của Vite.

### 6.6. Chạy ứng dụng Android

1. Mở Android Studio.
2. Chọn **Open** và trỏ đến thư mục:

   `src/App_EventManagementUsingQRCode`

3. Chờ Gradle Sync hoàn tất.
4. Cấu hình địa chỉ Backend API phù hợp với môi trường chạy.
5. Kết nối thiết bị Android hoặc khởi động Emulator.
6. Nhấn **Run** để cài đặt và chạy ứng dụng.

**Lưu ý:** Khi chạy trên Android Emulator, cần sử dụng địa chỉ máy chủ phù hợp với môi trường giả lập thay vì mặc định sử dụng `localhost`.

## 7. Mô hình hoạt động

Hệ thống được xây dựng theo mô hình Client – Server:

```text
+----------------------+       +----------------------+
|   Website Frontend   |       |    Android App       |
|       ReactJS        |       |       Kotlin         |
+----------+-----------+       +----------+-----------+
           |                              |
           |          RESTful API         |
           +--------------+---------------+
                          |
                 +--------v---------+
                 |      Backend     |
                 |   Node.js        |
                 |   Express.js     |
                 +--------+---------+
                          |
                 +--------v---------+
                 |     Database     |
                 |       MySQL      |
                 +------------------+
```

Website và ứng dụng Android gửi yêu cầu đến Backend thông qua RESTful API. Backend xử lý nghiệp vụ, xác thực dữ liệu và truy xuất cơ sở dữ liệu MySQL trước khi trả kết quả về Client.

## 8. Tài liệu dự án

Các tài liệu liên quan được lưu trong repository:

- `progress-report/`: Báo cáo tiến độ thực hiện dự án.
- `thesis/doc/`: Báo cáo đồ án chuyên ngành.
- `setup/`: Tài liệu và tài nguyên phục vụ cài đặt hệ thống.

## 9. Tác giả

**Đặng Thái Bảo**

- Lớp: DA23TTB
- Trường: Đại học Trà Vinh
- Đề tài: Xây dựng hệ thống đăng ký và quản lý sự kiện bằng QR Code

## 10. Giảng viên hướng dẫn

**ThS. Nguyễn Hoàng Duy Thiện**

---

© 2026 EventQR – Hệ thống đăng ký và quản lý sự kiện bằng QR Code.