import "../styles/Logo.css";

function Logo({ size = 44 }) {
    return (
        <div
            className="eventqr-logo"
            style={{
                width: size,
                height: size,
                fontSize: size * 0.55
            }}
            role="img"
            aria-label="EventQR"
        >
            <i className="bi bi-qr-code-scan"></i>
        </div>
    );
}

export default Logo;