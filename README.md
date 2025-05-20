# 🏠 Boarding House Manager

Ứng dụng web giúp chủ nhà trọ **tự động tính tiền phòng**, lưu hóa đơn và **quản lý thu chi hàng tháng**.

---

## 🚀 Tính năng chính

- ✅ Tạo nhà trọ, nhập số lượng phòng, phí internet, phí rác, ngày tính tiền
- ✅ Tính tiền phòng hàng tháng (tự động từ chỉ số điện/nước)
- ✅ Lưu và quản lý hóa đơn theo tháng/năm/phòng
- ✅ Hiển thị tổng doanh thu
- ✅ Sắp xếp hóa đơn theo thời gian và số phòng
- ✅ Xuất hóa đơn ra file Excel
- 📦 Sẽ thêm: Xuất hóa đơn thành hình ảnh, chỉnh sửa thông tin

---

## 🛠 Công nghệ sử dụng

| Công nghệ            | Vai trò                          |
|---------------------|----------------------------------|
| **React + Vite**     | Giao diện người dùng frontend    |
| **Bootstrap**       | Giao diện nhanh gọn, responsive  |
| **Firebase Firestore** | Cơ sở dữ liệu lưu nhà trọ/phòng/hóa đơn |
| **XLSX, file-saver** | Xuất danh sách hóa đơn ra file Excel |
| **react-datepicker** | Chọn tháng/năm thuận tiện        |

---

## 📦 Cài đặt & chạy thử

```bash
# Clone project
git clone https://github.com/yourname/boarding-house-manager.git
cd boarding-house-manager

# Cài đặt thư viện
npm install

# Chạy local
npm run dev
```

---

## 🔧 Cấu hình Firebase

Tạo file `src/firebaseConfig.js` với nội dung:

```js
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "...",
  authDomain: "...",
  projectId: "...",
  // các thông tin khác từ Firebase Console
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
export default db;
```

---

## 📌 Ghi chú thêm

---