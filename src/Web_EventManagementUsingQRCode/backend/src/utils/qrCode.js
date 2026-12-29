const crypto = require("crypto");
const QRCode = require("qrcode");

// Tạo token ngẫu nhiên
function generateQRToken() {
    return crypto.randomBytes(32).toString("hex");
}

// Băm token
function hashQRToken(token) {
    return crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");
}

// Tạo nội dung QR
function createQRPayload(eventId, token) {
    return JSON.stringify({
        type: "EVENTQR_CHECKIN",
        event_id: eventId,
        token: token
    });
}

// Tạo hình ảnh QR
async function generateQRImage(payload) {
    return await QRCode.toDataURL(payload, {
        type: "image/png",
        width: 350,
        margin: 4,
        errorCorrectionLevel: "M",
        color: {
            dark: "#000000",
            light: "#FFFFFF"
        }
    });
}

// Đọc nội dung QR
function parseQRPayload(payload) {
    try {
        if (
            typeof payload !== "string" ||
            payload.length > 1000
        ) {
            return null;
        }

        const data = JSON.parse(payload);

        if (
            !data ||
            data.type !== "EVENTQR_CHECKIN"
        ) {
            return null;
        }

        if (
            !Number.isSafeInteger(data.event_id) ||
            data.event_id <= 0
        ) {
            return null;
        }

        if (
            typeof data.token !== "string" ||
            !/^[a-f0-9]{64}$/.test(data.token)
        ) {
            return null;
        }

        return {
            event_id: data.event_id,
            token: data.token
        };

    } catch (error) {
        return null;
    }
}

module.exports = {
    generateQRToken,
    hashQRToken,
    createQRPayload,
    generateQRImage,
    parseQRPayload
};