# 🏠 InnHand - Quản Lý Nhà Trọ

Ứng dụng web giúp chủ nhà trọ **quản lý phòng**, **tự động tính tiền điện nước**, lưu trữ hóa đơn và **xuất báo cáo** tiện lợi.

---

## 🚀 Tính năng chính

### 1. Quản lý Nhà trọ & Phòng
- **Tạo mới:** Thiết lập tên nhà trọ, số lượng phòng, đơn giá (điện, nước, rác, internet).
- **Chỉnh sửa:** Cập nhật đơn giá dịch vụ, sửa giá thuê từng phòng, cập nhật chỉ số điện/nước cũ nếu nhập sai.
- **Xóa:** Xóa nhà trọ (kèm cảnh báo xóa toàn bộ dữ liệu phòng và hóa đơn liên quan).
- **Cấu hình phòng:** Tùy chọn phòng có sử dụng Internet hay không.

### 2. Tính Tiền & Hóa Đơn
- **Tính toán tự động:** Nhập chỉ số mới -> Tự động tính tiền dựa trên đơn giá và chỉ số cũ.
- **Cập nhật thông minh:** Tự động lưu chỉ số mới làm chỉ số cũ cho tháng sau.
- **Điều chỉnh (Adjustment):** Thêm mục giảm giá hoặc phụ thu (phạt, đóng thêm...) vào hóa đơn.
- **Lưu trữ:** Lưu lịch sử hóa đơn lên Cloud (Firebase).

### 3. Quản lý & Xuất Báo Cáo
- **Bộ lọc:** Xem hóa đơn theo Nhà trọ, Tháng, Năm.
- **Sắp xếp:** Sắp xếp danh sách theo Tên nhà, Số phòng, hoặc Thời gian.
- **Thống kê:** Hiển thị tổng doanh thu theo điều kiện lọc.
- **Xuất Excel:** Tải danh sách hóa đơn ra file `.xlsx` để lưu trữ.
- **Xuất Ảnh hóa đơn:**
  - Tải ảnh từng hóa đơn (`.png`) để gửi Zalo/Messenger cho khách.
  - Tải toàn bộ hóa đơn của tháng dưới dạng file nén (`.zip`).

---

## 🛠 Công nghệ sử dụng

| Công nghệ | Vai trò |
|---|---|
| **React 19 + Vite** | Frontend Framework hiệu năng cao |
| **Tailwind CSS v4** | Thiết kế giao diện hiện đại, Responsive |
| **Firebase Firestore** | Cơ sở dữ liệu thời gian thực (NoSQL) |
| **React Router** | Điều hướng trang |
| **html-to-image** | Chuyển đổi giao diện hóa đơn thành ảnh PNG |
| **JSZip** | Nén nhiều ảnh hóa đơn thành file ZIP |
| **XLSX (SheetJS)** | Xuất báo cáo ra Excel |
| **React Toastify** | Thông báo trạng thái (Success/Error) đẹp mắt |

---

## 📦 Cài đặt & Chạy dự án

### 1. Clone dự án
```bash
git clone [https://github.com/nguyentnhan1012rmit/boarding-house-app.git](https://github.com/nguyentnhan1012rmit/boarding-house-app.git)
cd boarding-house-app
```

### 2. Cài đặt thư viện
```bash
npm install
```

### 3. Cấu hình môi trường (Firebase)
Tạo file `.env.local` trong thư mục chính
```
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project_id.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

### 4. Chạy ứng dụng
```bash
npm run dev
```
Truy cập http://localhost:5173

---

## 📂 Cấu trúc thư mục chính

```
src/
├── assets/             # Logo và tài nguyên tĩnh
├── components/         # Các thành phần tái sử dụng (Nút xuất ảnh, Preview hóa đơn...)
├── pages/              # Các màn hình chính:
│   ├── CreateBoardingHouse.jsx  # Tạo nhà trọ
│   ├── BillingCalculator.jsx    # Tính tiền
│   ├── InvoiceManager.jsx       # Quản lý hóa đơn & Xuất báo cáo
│   └── ManageBoardingHouse.jsx  # Chỉnh sửa/Xóa nhà trọ
├── utils/              # Các hàm tiện ích (Format tiền tệ)
├── App.jsx             # Cấu hình Router và Menu
└── firebaseConfig.js   # Kết nối Firebase (đọc từ .env)
```

---
## 📌 Ghi chú

### Lưu ý cho Windows
Nếu gặp lỗi `running scripts is disabled` khi chạy lệnh `npm`, hãy mở PowerShell và nhập lệnh sau để cấp quyền:
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```
Nếu máy hỏi xác nhận, gõ **Y** hoặc **A** rồi nhấn Enter.

### Firebase Config
```
VITE_FIREBASE_API_KEY=AIzaSyA-SlrDwBAK0jPlWg0jakTVwyQmYPBDI_M
VITE_FIREBASE_AUTH_DOMAIN=nha-tro-ae3cb.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=nha-tro-ae3cb
VITE_FIREBASE_STORAGE_BUCKET=nha-tro-ae3cb.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=696652091763
VITE_FIREBASE_APP_ID=1:696652091763:web:b2dd33b59fc9d28682f506
```
