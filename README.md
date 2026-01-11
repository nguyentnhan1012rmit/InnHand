# 🏠 InnHand - Quản Lý Nhà Trọ

Ứng dụng web giúp chủ nhà trọ **quản lý phòng**, **tự động tính tiền điện nước**, lưu trữ hóa đơn và **xuất báo cáo** tiện lợi.

---

## 🚀 Tính năng chính

### 1. Quản lý Nhà trọ & Phòng
- **Tạo mới:** Thiết lập tên nhà trọ, số lượng phòng, đơn giá (điện, nước, rác, internet).
- **Chỉnh sửa:** Cập nhật đơn giá dịch vụ, sửa giá thuê từng phòng, cập nhật chỉ số điện/nước cũ nếu nhập sai.
- **Xóa:** Xóa nhà trọ (kèm cảnh báo xóa toàn bộ dữ liệu phòng và hóa đơn liên quan).
- **Cấu hình phòng:** Tùy chọn phòng có sử dụng Internet hay không.
- **Giao diện đồng bộ:** Hiển thị số phòng dạng thẻ (Badge) nổi bật, bảng dữ liệu trực quan.

### 2. Tính Tiền & Hóa Đơn
- **Tính toán linh hoạt:**
  - **Nhập tay:** Chọn phòng và nhập chỉ số nhanh chóng.
  - **Nhập Excel hàng loạt (Mới):** Tải file mẫu, điền số liệu và upload ngược lại. Hỗ trợ **Kéo & Thả (Drag & Drop)** file tiện lợi.
- **Kiểm tra thông minh:** Hệ thống tự động quét và báo màu trạng thái:
  - 🟢 **Hợp lệ:** Dữ liệu đúng.
  - 🟡 **Cảnh báo:** Phòng chưa nhập chỉ số.
  - 🔴 **Lỗi:** Chỉ số mới nhỏ hơn cũ hoặc thiếu lý do điều chỉnh.
- **Cập nhật tự động:** Tự động lưu chỉ số mới làm chỉ số cũ cho tháng sau sau khi lưu hóa đơn.
- **Điều chỉnh (Adjustment):** Thêm mục giảm giá hoặc phụ thu (phạt, đóng thêm...) vào hóa đơn.

### 3. Quản lý & Xuất Báo Cáo
- **Bộ lọc & Sắp xếp:** Xem hóa đơn theo Nhà trọ/Tháng/Năm. Sắp xếp thông minh theo Tên nhà, Số phòng, hoặc Thời gian.
- **Thống kê:** Hiển thị tổng doanh thu theo điều kiện lọc ngay trên giao diện.
- **Xuất Excel:** Tải danh sách hóa đơn ra file `.xlsx` để lưu trữ.
- **Xuất Ảnh hóa đơn:**
  - Tải ảnh từng hóa đơn (`.png`) để gửi Zalo/Messenger cho khách.
  - **Copy ảnh hóa đơn:** Sao chép thẳng ảnh vào bộ nhớ tạm (Clipboard) để dán nhanh (Ctrl+V) vào tin nhắn.
  - Tải toàn bộ hóa đơn của tháng dưới dạng file nén (`.zip`).

### 4. Hệ Thống & Bảo Mật (Mới)
- **Xác thực:** Đăng nhập, Đăng ký, Quên mật khẩu.
- **Phân quyền:** Hệ thống phân chia quyền **Admin** (Quản trị viên) và **User** (Người dùng).
- **Admin Dashboard:** Trang quản trị riêng biệt để quản lý danh sách tài khoản, xóa hoặc cấp quyền Admin cho người dùng khác.

---

## 🛠 Công nghệ sử dụng

| Công nghệ | Vai trò |
|---|---|
| **React 19 + Vite** | Frontend Framework hiệu năng cao |
| **Tailwind CSS v4** | Thiết kế giao diện hiện đại, Responsive, Shadow & Badge styles |
| **Firebase Firestore** | Cơ sở dữ liệu thời gian thực (NoSQL) |
| **Firebase Auth** | Xác thực người dùng (Login/Register) |
| **React Router** | Điều hướng trang & Bảo vệ Route (Private Routes) |
| **html-to-image** | Chuyển đổi giao diện hóa đơn thành ảnh PNG |
| **JSZip** | Nén nhiều ảnh hóa đơn thành file ZIP |
| **XLSX (SheetJS)** | Đọc/Ghi file Excel (Import/Export dữ liệu) |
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
