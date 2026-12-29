const jwt = require("jsonwebtoken");

// Tạo JWT Token
function generateToken(user) {

    return jwt.sign(
        {
            user_id: user.user_id,
            role: user.role_name
        },
        process.env.JWT_SECRET,
        {
            algorithm: "HS256",
            expiresIn: process.env.JWT_EXPIRES_IN || "1d"
        }
    );
}

// Kiểm tra JWT Token
function verifyToken(token) {

    return jwt.verify(
        token,
        process.env.JWT_SECRET,
        {
            algorithms: ["HS256"]
        }
    );
}

module.exports = {
    generateToken,
    verifyToken
};