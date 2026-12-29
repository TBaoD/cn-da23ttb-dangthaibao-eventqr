import Logo from "./Logo.jsx";
function AuthIntro() {
    return (
        <section className="eq-auth-intro">

            <div className="eq-auth-brand">
                <Logo size={48} />
                <span>EventQR</span>
            </div>

            <h1>
                Quản lý sự kiện
                <br />
                thông minh.
            </h1>

            <p>
                Đơn giản hóa quy trình tổ chức,
                đăng ký và điểm danh sự kiện
                trên một nền tảng duy nhất.
            </p>

            <div className="eq-auth-features">

                <div className="eq-auth-feature">
                    <i className="bi bi-calendar-event"></i>
                    <span>Quản lý sự kiện dễ dàng</span>
                </div>

                <div className="eq-auth-feature">
                    <i className="bi bi-qr-code-scan"></i>
                    <span>Điểm danh bằng QR Code</span>
                </div>

                <div className="eq-auth-feature">
                    <i className="bi bi-bar-chart-line"></i>
                    <span>Thống kê và báo cáo</span>
                </div>

                <div className="eq-auth-feature">
                    <i className="bi bi-shield-check"></i>
                    <span>Quản lý tài khoản và phân quyền</span>
                </div>

            </div>
        </section>
    );
}

export default AuthIntro;