import "../styles/Layout.css";

function Footer() {
    const year = new Date().getFullYear();

    return (
        <footer className="eventqr-footer">
            <div className="eventqr-footer-content">

                <section className="eventqr-footer-about">
                    <div className="eventqr-footer-brand">
                        <i className="bi bi-qr-code-scan"></i>
                        <span>EventQR</span>
                    </div>

                    <p>
                        Nền tảng đăng ký, quản lý sự kiện
                        và điểm danh bằng QR Code.
                    </p>

                    <p className="eventqr-footer-slogan">
                        Quản lý thông minh. Kết nối dễ dàng.
                    </p>
                </section>

                <section className="eventqr-footer-contact">
                    <h4>Thông tin liên hệ</h4>

                    <div className="eventqr-contact-item">
                        <i className="bi bi-envelope"></i>
                        <span>Email: support@eventqr.com</span>
                    </div>

                    <div className="eventqr-contact-item">
                        <i className="bi bi-telephone"></i>
                        <span>Hotline: 0917072927</span>
                    </div>

                    <div className="eventqr-contact-item">
                        <i className="bi bi-headset"></i>
                        <span>Hỗ trợ khách hàng</span>
                    </div>
                </section>

            </div>

            <div className="eventqr-footer-bottom">
                <span>
                    © {year} EventQR. All rights reserved.
                </span>
            </div>
        </footer>
    );
}

export default Footer;