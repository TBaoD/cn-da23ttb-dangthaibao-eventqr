const { verifyToken } = require("../utils/jwt");
const UserModel = require("../models/userModel");

async function authenticate(req, res, next) {

    const authorization = req.headers.authorization;

    if (
        !authorization ||
        !authorization.startsWith("Bearer ")
    ) {
        return res.status(401).json({
            success: false,
            message: "Bạn chưa đăng nhập"
        });
    }

    const token = authorization.slice(7).trim();

    let decoded;

    try {

        decoded = verifyToken(token);

    } catch (error) {

        return res.status(401).json({
            success: false,
            message: "Token không hợp lệ hoặc đã hết hạn"
        });
    }

    try {

        // Kiểm tra lại tài khoản trong MySQL
        const user = await UserModel.findById(
            decoded.user_id
        );

        if (!user || Number(user.status) !== 1) {

            return res.status(403).json({
                success: false,
                message: "Tài khoản không khả dụng"
            });
        }

        // Sử dụng quyền hiện tại trong MySQL
        req.user = user;

        next();

    } catch (error) {

        next(error);
    }
}

module.exports = {
    authenticate
};