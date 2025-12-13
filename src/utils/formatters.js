// Hàm format số thành dạng tiền tệ (VD: 1,000,000)
export const formatCurrency = (value) => {
  if (!value && value !== 0) return "";
  // Sử dụng locale 'en-US' để có dấu phẩy ngăn cách (hoặc 'vi-VN' nếu muốn dấu chấm)
  // Trong code cũ bạn đang dùng logic thay thế regex, ta có thể dùng toLocaleString cho chuẩn
  return Number(value).toLocaleString("en-US");
};

// Hàm xóa dấu phẩy để lấy số nguyên (VD: "1,000" -> 1000)
export const unformatCurrency = (formattedValue) => {
  if (!formattedValue) return "";
  return String(formattedValue).replace(/,/g, "");
};