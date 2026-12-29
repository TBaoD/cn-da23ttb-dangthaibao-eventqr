const API_URL =
    import.meta.env.VITE_API_URL ||
    "http://localhost:5000/api";

export async function apiRequest(
    endpoint,
    options = {}
) {
    const token = localStorage.getItem("token");

    const headers = {
        "Content-Type": "application/json",
        ...options.headers
    };

    // Thêm JWT nếu đã đăng nhập
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    let response;

    try {
        response = await fetch(`${API_URL}${endpoint}`, {
            ...options,
            headers
        });
    } catch (error) {
        throw new Error(
            "Không thể kết nối đến máy chủ. Vui lòng kiểm tra Backend."
        );
    }

    const data = await response.json().catch(() => null);

    if (!response.ok || data?.success === false) {
        throw new Error(
            data?.message || "Yêu cầu không thành công"
        );
    }

    if (!data) {
        throw new Error("Dữ liệu phản hồi không hợp lệ");
    }

    return data;
}