# 🏠 InnHand — Báo Cáo Phân Tích Toàn Diện & Kế Hoạch Triển Khai (Implementation Plan)

> **Dự án:** InnHand — Hệ thống Quản lý Nhà trọ & Tính tiền Điện Nước  
> **Tech Stack hiện tại:** React 19, Vite 6, Tailwind CSS v4, Firebase v11 (Auth + Firestore + Hosting), Vitest 4  
> **Mục tiêu tài liệu:** Phân tích chuyên sâu toàn bộ mã nguồn hiện tại, chỉ rõ các lỗi (bugs) cần sửa, lỗ hổng bảo mật, vấn đề kiến trúc/hiệu năng, đánh giá & định hướng thiết kế lại giao diện (UI/UX Redesign), đề xuất tính năng thực tế cần bổ sung và lộ trình triển khai chi tiết từng giai đoạn.

---

## Mục Lục

1. [Tổng Quan Đánh Giá Hiện Trạng Dự Án](#1-tổng-quan-đánh-giá-hiện-trạng-dự-án)
2. [Danh Sách Lỗi Cần Sửa Ngay (Bugs & Security Vulnerabilities)](#2-danh-sách-lỗi-cần-sửa-ngay-bugs--security-vulnerabilities)
3. [Những Điểm Cần Cải Thiện Về Kỹ Thuật & Kiến Trúc](#3-những-điểm-cần-cải-thiện-về-kỹ-thuật--kiến-trúc)
4. [Đánh Giá Giao Diện & Kế Hoạch Thiết Kế Lại (UI/UX Redesign)](#4-đánh-giá-giao-diện--kế-hoạch-thiết-kế-lại-uiux-redesign)
5. [Tính Năng Cần Thêm (Product Roadmap)](#5-tính-năng-cần-thêm-product-roadmap)
6. [Lộ Trình Triển Khai Chi Tiết (Phased Implementation Plan)](#6-lộ-trình-triển-khai-chi-tiết-phased-implementation-plan)
7. [Kế Hoạch Kiểm Thử & Nghiệm Thu (Verification Plan)](#7-kế-hoạch-kiểm-thử--nghiệm-thu-verification-plan)

---

## 1. Tổng Quan Đánh Giá Hiện Trạng Dự Án

### Điểm mạnh hiện có
- **Luồng nghiệp vụ cốt lõi rõ ràng:** Đã xây dựng được chu trình từ Tạo nhà trọ $\rightarrow$ Quản lý phòng $\rightarrow$ Tính tiền (Nhập tay & Excel) $\rightarrow$ Xuất hóa đơn ảnh PNG / ZIP / Excel.
- **Tổ chức mã nguồn bước đầu tốt:** Đã tách riêng `billingLogic.js` (có unit test với Vitest), `chunkedBatch.js` (xử lý giới hạn 500 operations của Firestore), `ErrorBoundary.jsx`, `Skeleton.jsx`, và bước đầu tách sub-components trong `components/billing/` và `components/manage/`.
- **Giải pháp thực dụng:** Xử lý xuất hóa đơn ra ảnh PNG/Clipboard (`html-to-image`) phục vụ nhu cầu gửi Zalo cho khách thuê.

### Các vấn đề trọng tâm cần giải quyết
Qua rà soát toàn bộ mã nguồn (`src/`, `firestore.rules`, cấu hình build/lint), dự án đang tồn tại:
- **3 lỗi ESLint (trong đó có 1 lỗi làm sập trang `CreateBoardingHouse` ngay khi chạy)** và **1 cảnh báo React Hook**.
- **1 lỗ hổng bảo mật nghiêm trọng (Critical)** trong `firestore.rules` cho phép bất kỳ người dùng nào tự nâng quyền thành `admin`.
- **Nhiều lỗi logic & dữ liệu** trong quản lý hồ sơ (`Profile`), cập nhật phòng (`ManageBoardingHouse`), xóa/tính lại hóa đơn (`BillingCalculator`, `InvoiceManager`), và xuất báo cáo Excel.
- **Giao diện (UI/UX) thiếu tính đồng nhất**, nhiều hiệu ứng CSS bị hỏng do xung đột cấu hình Tailwind v3/v4, trải nghiệm chọn phòng bằng dropdown bất tiện khi quản lý nhiều phòng.
- **Thiếu các tính năng cốt lõi của phần mềm quản lý nhà trọ thực tế** như: theo dõi trạng thái thanh toán (Đã thu / Chưa thu / Công nợ), mã VietQR động tự điền số tiền, bảng nhập nhanh chỉ số trực tiếp trên web.

---

## 2. Danh Sách Lỗi Cần Sửa Ngay (Bugs & Security Vulnerabilities)

### 🔴 Mức độ Nghiêm trọng (P0 — Crashing & Security)

#### Bug #1: Sập trang Tạo Nhà Trọ khi nhập số lượng phòng (`ReferenceError: formatCurrency is not defined`)
- **Vị trí:** `src/pages/CreateBoardingHouse.jsx` (Dòng 5 & Dòng 304)
- **Nguyên nhân:** Dòng 5 chỉ import `{ unformatCurrency } from "../utils/formatters"`, nhưng dòng 304 lại gọi `value={formatCurrency(phong.gia)}` khi render danh sách phòng.
- **Hậu quả:** Ngay khi người dùng nhập số lượng phòng $> 0$, ứng dụng văng lỗi `ReferenceError` và sập vào màn hình `ErrorBoundary`.
- **Cách sửa:** Import đầy đủ `{ formatCurrency, unformatCurrency } from "../utils/formatters"`.

#### Bug #2: Lỗ hổng leo thang đặc quyền (Privilege Escalation) trong `firestore.rules`
- **Vị trí:** `firestore.rules` (Dòng 30–43)
- **Nguyên nhân:**
  ```javascript
  match /users/{userId} {
    allow read, write: if isOwner(userId);
    ...
  }
  ```
  Quyền `write` bao gồm cả `create`, `update`, `delete` và không hề kiểm tra trường `role`. Bất kỳ user nào đã đăng nhập đều có thể mở Console trình duyệt và chạy `setDoc(doc(db, "users", uid), { role: "admin" }, { merge: true })` để tự biến mình thành Quản trị viên toàn hệ thống.
- **Cách sửa:** Tách rõ quyền `read`, `create`, `update`, `delete` trên `/users/{userId}`:
  ```javascript
  match /users/{userId} {
    allow read: if isOwner(userId) || isAdmin();
    allow create: if isOwner(userId)
      && request.resource.data.role == "user"
      && request.resource.data.uid == userId;
    allow update: if (isOwner(userId) && !request.resource.data.diff(resource.data).affectedKeys().hasAny(['role']))
      || isAdmin();
    allow delete: if isAdmin();
  }
  ```

#### Bug #3: Lỗi cập nhật Avatar & mất Tên hiển thị sau khi F5 (`Profile.jsx` & `AuthContext.jsx`)
- **Vị trí:** `src/pages/Profile.jsx` (Dòng 83–105), `src/context/AuthContext.jsx` (Dòng 60–78), `src/pages/Register.jsx` (Dòng 38–44)
- **Nguyên nhân:**
  1. `Profile.jsx` nén ảnh đại diện thành chuỗi Base64 (dài ~20.000–50.000 ký tự) rồi truyền vào `updateProfile(currentUser, { displayName, photoURL: newPhotoUrl })` của Firebase Auth. Tuy nhiên, Firebase Auth giới hạn cứng `photoURL` tối đa **2048 ký tự**, dẫn đến lỗi `FirebaseError: Auth/invalid-profile-attribute: Photo URL too long`.
  2. `handleUpdateProfile` chỉ gọi `updateProfile` của Firebase Auth mà **không lưu `displayName` và `photoURL` vào collection `users` trong Firestore**.
  3. Khi đăng ký ở `Register.jsx`, tài liệu Firestore `users/{uid}` được tạo với `displayName: ""`. Khi tải lại trang (F5), `AuthContext.jsx` đọc `data` từ Firestore (có `displayName: ""`) và chạy `Object.assign(user, safeUserData)`, **ghi đè mất `displayName` thật trong Firebase Auth về chuỗi rỗng `""`**!
- **Cách sửa:**
  - Lưu `displayName` và `photoURL` (Base64 đã nén nhỏ) vào tài liệu `users/{uid}` trên Firestore bằng `setDoc(..., { merge: true })`.
  - Khi gọi `updateProfile` của Firebase Auth, chỉ cập nhật `displayName` (không truyền chuỗi Base64 vào `photoURL` của Auth).
  - Trong `AuthContext.jsx`, không mutate trực tiếp đối tượng `User` của Firebase bằng `Object.assign` và không spread `{ ...user }` làm mất prototype của Firebase User; lưu thông tin profile mở rộng (`role`, `displayName`, `photoURL`, `bankInfo`) một cách an toàn và đồng bộ state khi cập nhật.

---

### 🟠 Mức độ Cao (P1 — Lỗi Logic Nghiệp Vụ & Sai Lệch Dữ Liệu)

#### Bug #4: Thiếu cột `Tiền rác` trong Bảng Quản lý Hóa đơn & File Xuất Excel
- **Vị trí:** `src/pages/InvoiceManager.jsx` (Dòng 226–246 & Dòng 347–450), `src/pages/Dashboard.jsx` (Dòng 244–270)
- **Nguyên nhân:** Hàm `exportToExcel` và bảng danh sách hóa đơn xuất các cột: `Tiền phòng`, `Điện`, `Nước`, `Internet`, `Điều chỉnh`, `Tổng cộng` nhưng **bỏ quên `Tiền rác` (`tienRac`)**.
- **Hậu quả:** Tổng các cột thành phần trên bảng web và trong file Excel không khớp với cột `Tổng cộng`, gây hiểu nhầm cho chủ trọ và khách thuê khi đối chiếu sổ sách.
- **Cách sửa:** Bổ sung cột `Tiền rác` (hoặc gộp rõ `Dịch vụ (Rác + Net)` trên bảng tóm tắt và tách riêng cột `Tiền rác`, `Internet` kèm chỉ số Điện/Nước cũ-mới trong file xuất Excel).

#### Bug #5: Không đồng nhất kiểu dữ liệu và nguy cơ lưu `NaN` vào Firestore khi cập nhật Nhà trọ / Phòng
- **Vị trí:** `src/pages/ManageBoardingHouse.jsx` (Dòng 117–124 & Dòng 185–190)
- **Nguyên nhân:**
  - `handleUpdateHouse` lưu `unformatCurrency(houseForm.phiRac)` dưới dạng **String** (VD: `"30000"` hoặc `""`), trong khi `CreateBoardingHouse.jsx` lưu dạng **Number**.
  - `handleUpdateRoom` gọi `parseInt(roomForm.giaPhong)` và `parseFloat(roomForm.chiSoDienCu)` mà không có fallback `|| 0` và không qua `unformatCurrency()`. Nếu người dùng xóa trống ô nhập, giá trị `NaN` sẽ bị ghi thẳng vào Firestore!
- **Cách sửa:** Chuẩn hóa toàn bộ dữ liệu số bằng `Number(unformatCurrency(val)) || 0` cho tiền tệ và `parseFloat(val) || 0` cho chỉ số điện/nước trước khi lưu Firestore.

#### Bug #6: Sai lệch chỉ số Điện/Nước cũ khi tính lại hoặc xóa hóa đơn
- **Vị trí:** `src/pages/BillingCalculator.jsx` (Dòng 163–226, 311–368) & `src/pages/InvoiceManager.jsx` (Dòng 47–67)
- **Nguyên nhân:**
  - Khi lưu hóa đơn tháng $M$, hệ thống lập tức cập nhật `rooms/{roomId}.chiSoDienCu = chiSoDienMoi`.
  - Nếu chủ trọ phát hiện nhập nhầm ngay sau đó và chọn lại phòng đó để tính lại tháng $M$, ô `chiSoDienCu` lúc này đã bị đẩy lên số mới, khiến phép trừ `dienMoi - dienCu = 0`.
  - Nếu chủ trọ xóa hóa đơn tháng $M$ trong `InvoiceManager.jsx`, chỉ số `chiSoDienCu` và `chiSoNuocCu` của phòng không được khôi phục lại chỉ số cũ trước đó.
- **Cách sửa:**
  - Khi chọn phòng trong `BillingCalculator.jsx` ở tháng $M$/năm $Y$, kiểm tra xem phòng đó đã có hóa đơn tháng $M$/năm $Y$ chưa. Nếu đã có, tự động điền lại `chiSoDienCu`, `chiSoNuocCu`, `chiSoDienMoi`, `chiSoNuocMoi`, `adjustmentAmount`, `adjustmentNote` từ hóa đơn đó và hiển thị nhãn `"Đã có hóa đơn tháng này (Chế độ cập nhật)"`.
  - Khi xóa hóa đơn mới nhất của phòng trong `InvoiceManager.jsx`, hỏi người dùng (hoặc tự động khôi phục) `chiSoDienCu` / `chiSoNuocCu` của phòng về lại `bill.chiSoDienCu` / `bill.chiSoNuocCu`.

#### Bug #7: Race Condition khi tạo tài khoản mới giữa `Register.jsx` và `AuthContext.jsx`
- **Vị trí:** `src/pages/Register.jsx` (Dòng 34–44) & `src/context/AuthContext.jsx` (Dòng 50–74)
- **Nguyên nhân:** Ngay khi `createUserWithEmailAndPassword` chạy xong, listener `onAuthStateChanged` trong `AuthContext` lập tức kích hoạt song song với lệnh `setDoc` trong `Register.jsx`. Cả hai nơi cùng ghi vào `users/{uid}` với dữ liệu khác nhau (`displayName: "Boarding House App User"` vs `displayName: ""`).
- **Cách sửa:** Để `AuthContext` hoặc hàm `signup()` chịu trách nhiệm duy nhất việc khởi tạo document `users/{uid}` (dùng `setDoc(..., { merge: true })`).

#### Bug #8: Đóng băng trình duyệt & trùng lặp DOM khi xuất ảnh hóa đơn hàng loạt
- **Vị trí:** `src/components/ExportAllInvoicesAsZip.jsx`, `src/components/ExportInvoiceAsImage.jsx`, `src/components/InvoiceImagePreview.jsx`, `src/pages/InvoiceManager.jsx`
- **Nguyên nhân:**
  1. `InvoiceManager.jsx` render sẵn 2 bản `InvoiceImagePreview` ẩn (`left: -9999px`) cho **mỗi dòng hóa đơn** (1 bản trong `ExportInvoiceAsImage` và 1 bản trong `ExportAllInvoicesAsZip`). Nếu có 50 hóa đơn, có 100 cây DOM hóa đơn + 100 thẻ `<img>` QR luôn nằm trong DOM.
  2. `InvoiceImagePreview.jsx` gán cứng `id="hoa-don-preview"`, gây trùng lặp ID hàng loạt trên DOM.
  3. `ExportAllInvoicesAsZip.jsx` dùng `Promise.all(bills.map(...))` chạy đồng thời hàng chục tiến trình vẽ canvas `toBlob` cùng lúc, gây treo đơ trình duyệt.
- **Cách sửa:**
  - Chuyển việc tạo ảnh trong `ExportAllInvoicesAsZip` sang vòng lặp tuần tự (hoặc theo lô nhỏ 3–5 ảnh/lần) kèm thanh tiến trình (Progress Bar: `Đang xuất 12/30 hóa đơn...`).
  - Xóa `id="hoa-don-preview"` cứng, dùng `ref`. Chỉ render node ẩn khi cần xuất hoặc dùng chung 1 vùng render offscreen duy nhất.

---

### 🟡 Mức độ Trung bình & Thấp (P2 — UI Logic, Memory Leak, Lint)

#### Bug #9: Memory Leak `URL.createObjectURL` & lỗi ẩn nút xóa trong `Profile.jsx`
- **Vị trí:** `src/pages/Profile.jsx` (Dòng 301 & Dòng 335)
- **Nguyên nhân:**
  - Dòng 301 gọi trực tiếp `URL.createObjectURL(qrFile)` bên trong hàm `render()`, khiến mỗi lần gõ phím vào ô Tên ngân hàng / Số tài khoản đều tạo ra một Blob URL mới trong bộ nhớ mà không bao giờ giải phóng (`revokeObjectURL`).
  - Dòng 335 chỉ hiện nút `Xóa thông tin` khi có `qrCodeUrl`, nên nếu người dùng chỉ lưu thông tin ngân hàng mà không tải ảnh QR thì không thể xóa.
  - Dòng 322 ghi chú `"Ảnh dung lượng dưới 2MB"` nhưng code dòng 115 kiểm tra `5MB`.

#### Bug #10: Không nhập được dấu âm (`-`) trong `CurrencyInput` & lỗi nhập Điều chỉnh
- **Vị trí:** `src/components/ui/CurrencyInput.jsx` (Dòng 41) & `src/components/billing/ManualBillingForm.jsx` (Dòng 85)
- **Nguyên nhân:** Khi người dùng gõ dấu `-` đầu tiên để nhập số tiền giảm giá (VD: `-200,000`), `Number("-")` trả về `NaN` nên bị chặn. Trong `ManualBillingForm`, ô số tiền điều chỉnh dùng `<Input>` thường dẫn đến trải nghiệm nhập số tiền thiếu nhất quán.
- **Cách sửa:** Nâng cấp `CurrencyInput` hỗ trợ prop `allowNegative={false}` (bật `allowNegative={true}` cho ô Điều chỉnh).

#### Bug #11: Admin có thể tự hạ quyền hoặc tự xóa tài khoản của chính mình
- **Vị trí:** `src/pages/AdminDashboard.jsx` (Dòng 35–72)
- **Nguyên nhân:** Code chỉ chặn email cứng `'admin@admin.com'`, nhưng không kiểm tra `userId === currentUser.uid`. Ngoài ra khi xóa user trong bảng `users`, các dữ liệu `boarding_houses`, `rooms`, `bills` của user đó bị bỏ mồ côi.

#### Bug #12: Các lỗi ESLint & Dead Code còn tồn đọng
- `src/components/billing/ManualBillingForm.jsx:29`: `'adjustmentAmount' is defined but never used`.
- `src/components/layout/Sidebar.jsx:7`: `'location' is assigned a value but never used`.
- `src/pages/Dashboard.jsx:83`: `React Hook useEffect has missing dependencies: 'currentMonth' and 'currentYear'`.
- `src/hooks/useHouses.js`: Đã viết hoàn chỉnh nhưng không được import ở bất kỳ trang nào (4 trang vẫn copy-paste code `fetchHouses` riêng).

---

## 3. Những Điểm Cần Cải Thiện Về Kỹ Thuật & Kiến Trúc

### 3.1. Chuẩn hóa Cấu hình Tailwind CSS v4 & Hệ thống Animation
- **Vấn đề:** Dự án cài đặt `@tailwindcss/postcss` v4 (`@import "tailwindcss";` trong `src/index.css`), nhưng vẫn giữ `tailwind.config.js` kiểu v3 và phải viết tay hơn 100 dòng class `.bg-primary`, `.text-primary` trong `src/index.css`. Đặc biệt, các class `animate-fade-in`, `animate-fade-in-up`, `animate-blob` được gọi khắp dự án nhưng **chưa từng được định nghĩa `@keyframes`**, khiến toàn bộ hiệu ứng chuyển động không hoạt động.
- **Giải pháp:**
  - Sử dụng cú pháp `@theme` chuẩn của Tailwind CSS v4 ngay trong `src/index.css` để khai báo bảng màu (`--color-primary-*`), font chữ (`--font-sans`, `--font-mono`), và `@keyframes` (`fade-in`, `fade-in-up`).
  - Xóa bỏ các class viết tay dư thừa trong `src/index.css` và file `tailwind.config.js` cũ.

### 3.2. Tối ưu hóa Truy vấn Firestore & Chi phí Đọc (Read Operations)
- **Vấn đề:**
  - Trong `firestore.rules`, mỗi lần đọc 1 document trong `rooms` hoặc `bills`, Firestore phải chạy hàm `exists()` và `get()` lên collection `boarding_houses`. Với 100 hóa đơn, Firestore tính phí gấp đôi số lượt đọc.
  - Trong `Dashboard.jsx` và `InvoiceManager.jsx`, code phải tải danh sách nhà trước rồi lặp từng cụm 30 `houseId` để truy vấn `rooms` và `bills` (Sequential Waterfall).
- **Giải pháp:**
  - Lưu trường `ownerId: currentUser.uid` vào tất cả document của `boarding_houses`, `rooms`, và `bills`.
  - Cập nhật `firestore.rules` kiểm tra trực tiếp `resource.data.ownerId == request.auth.uid` (giảm 50% chi phí đọc Firestore và tăng tốc độ phản hồi).
  - Cho phép truy vấn `rooms` và `bills` song song (`Promise.all`) theo `ownerId`.

### 3.3. Tối ưu Bundle Size với Code Splitting (`React.lazy` & `Suspense`)
- **Vấn đề:** `App.jsx` import tĩnh toàn bộ 11 trang cùng các thư viện nặng (`xlsx`, `jszip`, `html-to-image`, `react-datepicker`), làm gói JS tải lần đầu ở trang chủ rất nặng.
- **Giải pháp:**
  - Dùng `React.lazy()` cho các trang quản trị (`Dashboard`, `BillingCalculator`, `InvoiceManager`, `ManageBoardingHouse`, `CreateBoardingHouse`, `AdminDashboard`, `Profile`).
  - Bọc `<Routes>` trong `<Suspense fallback={<Skeleton.Page />}>`.
  - Gỡ bỏ dependency `axios` không sử dụng khỏi `package.json`.

### 3.4. Đồng bộ hóa Custom Hooks & Shared State
- Sử dụng `useHouses()` (hoặc nâng cấp thành `HouseContext` có cache) xuyên suốt giữa `Dashboard`, `BillingCalculator`, `InvoiceManager`, và `ManageBoardingHouse` để không phải fetch lại danh sách nhà trọ mỗi lần chuyển tab trên Sidebar.
- Thay thế toàn bộ `window.confirm` còn sót lại (`CreateBoardingHouse`, `Profile`, `AdminDashboard`) bằng `useConfirm` + `ConfirmModal`.

---

## 4. Đánh Giá Giao Diện & Kế Hoạch Thiết Kế Lại (UI/UX Redesign)

### 4.1. Câu trả lời: Giao diện có cần thiết kế lại không?
**CÓ — Cần nâng cấp toàn diện theo hướng "Modern Property Management SaaS".**  
Giao diện hiện tại mới dừng ở mức "chạy được chức năng" nhưng còn nhiều điểm hạn chế lớn về trải nghiệm người dùng (UX) và thẩm mỹ thị giác (Visual Design):

1. **Xung đột điều hướng (Navigation Jar):** Trang chủ (`/`) dùng Topbar (`Navigation.jsx` thiếu link Dashboard), còn các trang trong lại dùng `Sidebar.jsx`. Khi đã đăng nhập, người dùng nên có trải nghiệm App Shell đồng nhất.
2. **Quản lý phòng bằng Dropdown (`<select>`) quá hạn chế:** Ở `ManageBoardingHouse`, chủ trọ không thể nhìn tổng quan nhà trọ của mình có bao nhiêu phòng, phòng nào có khách, phòng nào trống, giá từng phòng ra sao nếu không bấm mở từng phòng trong dropdown.
3. **Bảng số liệu thiếu quy chuẩn kế toán:** Các con số tiền tệ và chỉ số điện nước chưa dùng font `tabular-nums`, khiến các hàng số tiền lệch nhau.
4. **Landing Page thiếu sức thuyết phục:** Phần Hero dùng các khối tròn mờ (`blob`) và khung xám giả lập trống rỗng thay vì cho thấy vẻ đẹp thực tế của phiếu thu điện nước và bảng điều khiển.
5. **Trải nghiệm Mobile chưa tốt:** Bảng Hóa đơn 10 cột bị tràn ngang trên màn hình điện thoại; các nút thao tác nhỏ khó bấm.

---

### 4.2. Hệ Thống Thiết Kế Mới (Design System Specification)

#### Bảng màu (Color Tokens — "Trustworthy Slate & Emerald Property Palette")
| Token | Mã màu (Hex) | Vai trò sử dụng |
|---|---|---|
| **Surface Background** | `#F8FAFC` (Slate 50) | Nền tổng thể của ứng dụng, dịu mắt khi làm việc lâu |
| **Card Surface** | `#FFFFFF` (White) | Nền thẻ, bảng dữ liệu, khung biểu mẫu với viền `#E2E8F0` |
| **Primary Brand** | `#1E3A8A` (Navy 900) | Màu thương hiệu chính, nút hành động chính, tiêu đề lớn |
| **Primary Accent** | `#2563EB` (Blue 600) | Trạng thái active, focus ring, liên kết, điểm nhấn |
| **Financial Positive / Paid** | `#059669` (Emerald 600) | Trạng thái Đã thanh toán, Phòng đang thuê, Doanh thu thực thu |
| **Warning / Unpaid** | `#D97706` (Amber 600) | Trạng thái Chờ thanh toán, Phòng trống, Cảnh báo lệch chỉ số |
| **Danger / Overdue** | `#DC2626` (Red 600) | Lỗi nhập liệu, Hóa đơn quá hạn, Xóa dữ liệu |
| **Text Primary / Secondary** | `#0F172A` / `#475569` | Chữ chính độ tương phản cao (WCAG AAA) / Chữ phụ |

#### Kiểu chữ (Typography)
- **Heading & UI Body:** `Be Vietnam Pro` hoặc `Plus Jakarta Sans` (tối ưu hoàn hảo cho dấu tiếng Việt, hiện đại, rõ nét).
- **Số liệu tiền tệ & Chỉ số công tơ:** Áp dụng `font-variant-numeric: tabular-nums` (`tabular-nums` trong Tailwind) cho toàn bộ giá phòng, chỉ số điện/nước và tổng tiền để các chữ số luôn thẳng cột tuyệt đối.

#### Bố cục các màn hình chính sau khi thiết kế lại (Wireframe & UX Flow)

1. **Màn hình Quản lý Nhà trọ & Phòng (`/manage`) — Chuyển từ Dropdown sang "Bento Room Grid":**
   ```
   +-----------------------------------------------------------------------+
   | [Nhà trọ Xanh v]   [⚙️ Cấu hình nhà trọ]          [+ Thêm phòng mới] |
   +-----------------------------------------------------------------------+
   | Tất cả (12) | Đang thuê (10) | Phòng trống (2)   [🔍 Tìm phòng/khách] |
   +-----------------------------------------------------------------------+
   | +-------------------+  +-------------------+  +-------------------+   |
   | | P.101    [Đang ở] |  | P.102    [Đang ở] |  | P.103     [Trống] |   |
   | | Nguyễn Văn A      |  | Trần Thị B        |  | Chưa có khách     |   |
   | | 📞 0901.234.567   |  | 📞 0987.654.321   |  | —                 |   |
   | | 💰 3,000,000 đ    |  | 💰 3,200,000 đ    |  | 💰 2,800,000 đ    |   |
   | | ⚡ 150   💧 25     |  | ⚡ 210   💧 32     |  | ⚡ 0     💧 0      |   |
   | +-------------------+  +-------------------+  +-------------------+   |
   +-----------------------------------------------------------------------+
   ```
   *(Khi bấm vào một thẻ phòng, mở Drawer/Modal chỉnh sửa chi tiết phòng & khách thuê nhanh chóng).*

2. **Màn hình Tính tiền (`/calculate`) — Chế độ "Nhập trực tiếp" hợp nhất (Quick Grid + Nhập lẻ từng phòng) & Trạng thái chốt sổ:**
   - Hiển thị thanh tiến độ: `Tiến độ chốt sổ tháng 11/2026: 8/12 phòng`.
   - 2 chế độ tinh gọn, hợp lý:
     1. **Nhập trực tiếp (Gộp Bảng nhập nhanh & Nhập tay làm 1):** Bảng danh sách toàn bộ các phòng, gõ trực tiếp `Điện mới` và `Nước mới` trên từng dòng (`Enter` nhảy dòng), tự động nhảy `Tổng cộng`, hỗ trợ mở rộng từng phòng để sửa `Điện cũ / Nước cũ`, nhập `Điều chỉnh`, xem bảng kê tạm tính chi tiết và **Lưu lẻ từng phòng** hoặc **Lưu tất cả** chỉ với 1 click!
     2. **Nhập từ Excel:** Tải file mẫu và kéo thả file Excel.

3. **Mẫu Hóa đơn (`InvoiceImagePreview.jsx`) — Thiết kế chuẩn biên lai hiện đại + VietQR động:**
   - Bố cục rõ ràng có tên nhà trọ, tên khách thuê (nếu có), kỳ thanh toán, bảng chi tiết chỉ số/đơn giá/thành tiền căn thẳng hàng (`tabular-nums`), và mã VietQR tự động nhúng đúng số tiền phòng (lược bỏ trạng thái thanh toán theo yêu cầu tinh gọn nghiệp vụ).

---

## 5. Tính Năng Cần Thêm (Product Roadmap)

### ~~Tính năng 1: Quản lý Trạng thái Thanh toán (Paid / Unpaid) & Công nợ~~ *(Đã lược bỏ theo yêu cầu tinh gọn)*
- Đã gỡ bỏ hoàn toàn trường `status` / `paidAt`, bộ lọc trạng thái thu tiền, con dấu thanh toán trên phiếu thu và các thẻ công nợ liên quan để giữ luồng xuất hóa đơn đơn giản, trực diện.

### Tính năng 2: Tích hợp Mã QR Động (VietQR chuẩn Napas247 — Đầy đủ 72 Ngân hàng & Ví tại Việt Nam)
- **Mô tả:** Trong `Profile.jsx`, cung cấp hộp chọn kèm ô tìm kiếm tức thì đầy đủ **72 ngân hàng và ví điện tử chuẩn VietQR tại Việt Nam** (bao gồm cả các ngân hàng mới đổi tên như `LPBank`, `BVBank - Bản Việt`, `VCBNeo`, `MBV`, `Vikki`, `PGBank`... cùng các ngân hàng quốc tế và ví `MoMo`, `ZaloPay`, `Viettel Money`, `VNPT Money`, `CAKE`, `Ubank`, `Timo`, `TNEX`).
- **Giá trị:**
  - Tự động sinh URL VietQR động trên từng hóa đơn:
    `https://img.vietqr.io/image/${bankBin}-${bankAccount}-compact2.png?amount=${tongTien}&addInfo=${encodeURIComponent(`P${soPhong} T${thang}/${nam}`)}&accountName=${encodeURIComponent(bankHolder)}`
  - Khi khách thuê quét mã QR trên hóa đơn, ứng dụng ngân hàng tự động điền **đúng số tiền của phòng đó** và **nội dung chuyển khoản `P101 T11/2026`**! (Vẫn hỗ trợ ảnh QR tải lên thủ công làm phương án dự phòng).

### Tính năng 3: Chế độ Nhập Trực Tiếp Hợp Nhất (Gộp Bảng Nhập Nhanh & Nhập Tay làm 1)
- **Mô tả:** Hợp nhất chế độ Bảng nhập nhanh và Nhập tay thành một giao diện **Nhập trực tiếp** duy nhất: vừa cho phép gõ nhanh hàng loạt cho toàn bộ phòng, vừa cho phép tìm/lọc phòng, mở rộng xem bảng kê chi tiết, sửa chỉ số Điện/Nước cũ và bấm **Lưu lẻ từng phòng** hoặc **Lưu tất cả**.
- **Giá trị:** Tiết kiệm 80% thời gian chốt sổ, loại bỏ việc phải chuyển qua lại giữa hai chế độ rời rạc, tối ưu cho cả Desktop (bảng kế toán) và Mobile (thẻ nhập liệu).

### Tính năng 4: Quản lý Khách thuê & Trạng thái Phòng đầy đủ *(Không dùng gửi nhanh Zalo)*
- **Mô tả:** Bổ sung thông tin phòng trong `rooms`:
  - `trangThai`: `'occupied'` (Đang thuê) | `'vacant'` (Phòng trống) | `'maintenance'` (Đang sửa)
  - `tienCoc`: Số tiền đặt cọc (VNĐ)
  - `cccd`: Số CCCD/CMND khách thuê
  - `soNguoi`: Số người ở
  - `ghiChu`: Ghi chú hợp đồng
- **Giá trị:** Quản lý trọn vẹn thông tin phòng và khách thuê ngay trên sơ đồ lưới thẻ phòng (đã lược bỏ nút gửi nhanh Zalo chưa cần thiết theo yêu cầu).

### Tính năng 5: Dashboard Phân tích Doanh thu, Tỷ lệ lấp đầy & Tiến độ chốt sổ
- **Mô tả:** Nâng cấp `Dashboard.jsx` với:
  - Tỷ lệ lấp đầy phòng (`Occupancy Rate`: số phòng đang ở / tổng số phòng, kèm phân bổ Đang ở / Phòng trống / Đang sửa).
  - Tiến độ lập hóa đơn tháng hiện tại và danh sách nhanh các phòng **chưa chốt chỉ số** trong tháng.
  - Biểu đồ cột doanh thu 6 tháng gần nhất (CSS thuần nhẹ nhàng, không cần thư viện nặng).

---

## 6. Lộ Trình Triển Khai Chi Tiết (Phased Implementation Plan)

### ✅ Giai đoạn 1 (Phase 1): Sửa lỗi Nghiêm trọng, Bảo mật & Chuẩn hóa Dữ liệu (Ưu tiên số 1) — ĐÃ HOÀN THÀNH
**Mục tiêu:** Đảm bảo ứng dụng chạy ổn định 100%, không còn lỗi crash, vá lỗ hổng bảo mật Firestore và sạch lỗi ESLint.

1. [x] **`firestore.rules`:**
   - [x] Sửa rule `/users/{userId}` chặn người dùng tự sửa trường `role`.
   - [x] Bổ sung kiểm tra `ownerId` trực tiếp cho `rooms` và `bills` (vẫn tương thích ngược với dữ liệu cũ qua `get()` nếu document cũ chưa có `ownerId`).
2. [x] **`src/pages/CreateBoardingHouse.jsx`:**
   - [x] Import `formatCurrency` từ `../utils/formatters`.
   - [x] Thêm `ownerId: currentUser.uid` khi tạo từng document trong `rooms`.
   - [x] Thay `window.confirm` bằng `useConfirm` + `ConfirmModal`.
3. [x] **`src/context/AuthContext.jsx`, `src/pages/Register.jsx`, `src/pages/Profile.jsx`:**
   - [x] Loại bỏ race condition khi đăng ký tài khoản.
   - [x] Sửa lỗi lưu Avatar Base64 và Tên hiển thị vào Firestore `users/{uid}`, đồng bộ state `currentUser` ngay sau khi cập nhật mà không làm hỏng instance Firebase Auth `User`.
   - [x] Sửa lỗi memory leak `URL.createObjectURL(qrFile)` trong `Profile.jsx` bằng `useEffect` cleanup.
   - [x] Hiển thị nút "Xóa thông tin thanh toán" khi có bất kỳ thông tin ngân hàng hoặc QR nào.
4. [x] **`src/pages/ManageBoardingHouse.jsx`:**
   - [x] Chuẩn hóa ép kiểu số (`Number(unformatCurrency(...)) || 0`) khi cập nhật nhà trọ và phòng, ngăn chặn tuyệt đối lỗi lưu `NaN`.
   - [x] Thêm `ownerId: currentUser.uid` khi thêm phòng mới.
5. [x] **`src/pages/AdminDashboard.jsx`:**
   - [x] Chặn Admin tự hạ quyền hoặc tự xóa chính mình (`user.id === currentUser.uid`).
   - [x] Thay `window.confirm` bằng `ConfirmModal`.
6. [x] **Xử lý sạch toàn bộ lỗi ESLint:**
   - [x] Xóa biến thừa trong `ManualBillingForm.jsx` và `Sidebar.jsx`, sửa dependency trong `Dashboard.jsx`.

---

### ✅ Giai đoạn 2 (Phase 2): Tối ưu Kiến trúc, Hiệu năng & Xuất Hóa Đơn — ĐÃ HOÀN THÀNH
**Mục tiêu:** Tăng tốc độ tải trang, giảm chi phí đọc Firestore, sửa lỗi xuất Excel và tối ưu xuất ảnh ZIP.

1. [x] **`src/hooks/useHouses.js`:**
   - [x] Đưa `useHouses` vào sử dụng thực tế tại `BillingCalculator`, `InvoiceManager`, `ManageBoardingHouse`, và `Dashboard`.
2. [x] **`src/pages/InvoiceManager.jsx`:**
   - [x] Bổ sung cột `Tiền rác` vào bảng hiển thị và file Xuất Excel (kèm chỉ số Điện/Nước cũ - mới, số tiêu thụ và trạng thái thanh toán).
   - [x] Khi xóa hóa đơn, bổ sung tùy chọn khôi phục lại chỉ số Điện/Nước cũ cho phòng tương ứng.
3. [x] **`src/components/ExportAllInvoicesAsZip.jsx` & `src/components/ExportInvoiceAsImage.jsx`:**
   - [x] Bỏ việc render trùng lặp hàng trăm DOM ẩn.
   - [x] Chuyển xử lý tạo ảnh ZIP sang tuần tự / theo lô nhỏ kèm hiển thị tiến trình (`Đang tạo ảnh 5/20...`) để không gây đơ trình duyệt.
4. [x] **`src/App.jsx` & `package.json`:**
   - [x] Áp dụng `React.lazy()` và `<Suspense>` cho các route.
   - [x] Gỡ bỏ `axios` khỏi `package.json`.

---

### ✅ Giai đoạn 3 (Phase 3): Nâng cấp Tính năng Nghiệp vụ Cốt lõi (Đã điều chỉnh theo yêu cầu mới nhất) — ĐÃ HOÀN THÀNH
**Mục tiêu:** Đưa vào các tính năng thực chiến giúp chủ nhà trọ tiết kiệm thời gian và lược bỏ các chi tiết rườm rà chưa cần thiết.

1. [-] **Trạng thái Thanh toán Hóa đơn (`status: 'paid' | 'unpaid'`):** *(Đã gỡ bỏ hoàn toàn trạng thái thanh toán và các bộ lọc/thống kê liên quan trên `BillingCalculator`, `InvoiceManager`, `Dashboard` và `InvoiceImagePreview` theo yêu cầu).*
2. [x] **Tích hợp VietQR Động (Cập nhật đầy đủ danh sách ngân hàng Việt Nam mới nhất):**
   - [x] Cập nhật `src/utils/vietqr.js` với danh sách đầy đủ **72 ngân hàng & ví điện tử chuẩn Napas247 tại Việt Nam** (bao gồm `BVBank`, `LPBank`, `VCBNeo`, `MBV`, `Vikki`, `KienlongBank`, `PVcomBank`, `SCB`, `NCB`, `Shinhan Bank`, `Woori Bank`, `MoMo`, `ZaloPay`, `Viettel Money`...), hỗ trợ tìm kiếm không dấu và nhận diện tên ngân hàng cũ.
   - [x] Cập nhật `Profile.jsx` với combobox tìm kiếm nhanh ngân hàng + Số tài khoản + Chủ tài khoản.
   - [x] Cập nhật `InvoiceImagePreview.jsx` tự động hiển thị mã QR động của VietQR chứa sẵn `tongTien` và nội dung chuyển khoản `P{soPhong} T{thang}/{nam}`, tự động fallback sang ảnh QR tĩnh tải lên.
3. [x] **Hợp nhất "Bảng Nhập Nhanh" & "Nhập Tay" thành chế độ "Nhập Trực Tiếp" trong `BillingCalculator.jsx`:**
   - [x] Nâng cấp `QuickGridBilling.jsx` gộp trọn vẹn ưu điểm của Bảng nhập nhanh và Nhập tay (gỡ bỏ `ManualBillingForm.jsx` và `BillPreviewCard.jsx` dư thừa): hỗ trợ lọc/tìm phòng, nhập hàng loạt bằng phím `Enter`, mở rộng từng phòng để sửa chỉ số Điện/Nước cũ, nhập số âm điều chỉnh, xem bảng kê chi tiết và **Lưu lẻ từng phòng** hoặc **Lưu tất cả**.
   - [x] Hiển thị tiến độ chốt sổ trong tháng đang chọn; tự động nạp dữ liệu cũ nếu sửa lại hóa đơn trong tháng (cho cả Nhập trực tiếp và file mẫu Excel).
4. [x] **Mở rộng Quản lý Phòng (Đã gỡ bỏ gửi nhanh Zalo):**
   - [x] Thêm trạng thái phòng (`Đang ở` / `Phòng trống` / `Đang sửa`), Tiền cọc, CCCD, Số người ở, Ghi chú hợp đồng trong `ManageBoardingHouse.jsx`, `RoomForm.jsx`, `RoomList.jsx`, `CreateBoardingHouse.jsx`.
   - [-] Đã gỡ bỏ hoàn toàn hàm `getZaloLink` và các nút gửi nhanh Zalo theo yêu cầu.

---

### ✅ Giai đoạn 4 (Phase 4): Thiết kế lại Giao diện (UI/UX Redesign) & Accessibility (WCAG 2.2) — ĐÃ HOÀN THÀNH
**Mục tiêu:** Lột xác giao diện hiện đại, đồng bộ, thân thiện trên cả Desktop và Mobile.

1. [x] **Chuẩn hóa Design System trong `src/index.css` & `index.html`:**
   - [x] Cấu hình `@theme` chuẩn Tailwind CSS v4 (gỡ bỏ `tailwind.config.js` v3 cũ và các class viết tay dư thừa), tích hợp font `Be Vietnam Pro` trong `index.html`, áp dụng `tabular-nums` cho toàn bộ dữ liệu số/tiền tệ, định nghĩa đầy đủ `@keyframes` và hỗ trợ `prefers-reduced-motion`.
2. [x] **Thiết kế lại `LandingPage.jsx` & `Navigation.jsx`:**
   - [x] Thay thế phần Hero Fake UI trống rỗng và các khối `blob` mờ bằng bản mô phỏng trực quan của Sổ chốt chỉ số phòng & Phiếu báo tiền phòng VietQR thật.
   - [x] Đồng bộ thanh điều hướng (`Navigation.jsx`) có nút vào thẳng `/dashboard` (`Tổng quan` / `Bảng điều khiển`) khi đã đăng nhập.
3. [x] **Thiết kế lại `ManageBoardingHouse.jsx` với Giao diện Lưới Thẻ Phòng (Bento Room Grid):**
   - [x] Hiển thị toàn bộ danh sách phòng dạng lưới thẻ (`RoomList.jsx`) trực quan kèm bộ lọc trạng thái (`Tất cả`, `Đang ở`, `Phòng trống`, `Đang sửa`), thanh tìm kiếm khách thuê/số phòng/SĐT và hộp thoại chỉnh sửa chi tiết (`RoomForm.jsx`, `HouseSettingsForm.jsx`).
4. [x] **Nâng cấp `Dashboard.jsx`:**
   - [x] Bổ sung biểu đồ cột doanh thu 6 tháng gần nhất, tỷ lệ lấp đầy phòng (`Occupancy Rate`), tiến độ lập hóa đơn tháng hiện tại và danh sách phòng chưa chốt chỉ số (không hiển thị trạng thái thanh toán).
5. [x] **Tối ưu Mobile UX & Accessibility (WCAG 2.2):**
   - [x] Chế độ xem thẻ (Card View) cho danh sách hóa đơn (`InvoiceManager.jsx`, `Dashboard.jsx`) và chế độ Nhập trực tiếp (`QuickGridBilling.jsx`) trên màn hình điện thoại.
   - [x] Bổ sung Skip Link (`Chuyển tới nội dung chính`), liên kết `<label htmlFor>` tự động qua `useId()` cho `Input` & `CurrencyInput`, `aria-label` đầy đủ cho các nút icon, hỗ trợ phím `Escape` đóng tất cả Modal (`ConfirmModal`, `InvoicePreviewModal`, các Modal trong `ManageBoardingHouse`, `Sidebar`, `Navigation`), và đảm bảo vùng chạm thân thiện.

---

## 7. Kế Hoạch Kiểm Thử & Nghiệm Thu (Verification Plan)

### 7.1. Kiểm thử Tự động (Automated Tests & Static Analysis) — ĐÃ NGHIỆM THU
1. [x] **ESLint Check (`npm run lint`):** `0 errors, 0 warnings`.
2. [x] **Unit & Integration Tests (`npm test` — Vitest):**
   - [x] Mở rộng `src/__tests__/billingLogic.test.js` kiểm tra thêm các trường hợp biên: chỉ số thập phân, giá trị rỗng, điều chỉnh âm làm tổng tiền âm, phòng miễn phí internet/rác.
   - [x] Bổ sung `src/__tests__/formatters.test.js` kiểm tra `src/utils/formatters.js` (xử lý số âm, số `0`, chuỗi không hợp lệ).
   - [x] Mở rộng `src/__tests__/vietqr.test.js` kiểm tra danh sách 72 ngân hàng Việt Nam, tìm kiếm không dấu và tương thích tên ngân hàng cũ (`OceanBank`, `DongA Bank`, `CBBank`, `LienVietPostBank`, `Bản Việt`).
3. [x] **Production Build Verification (`npm run build`):** Vite build thành công, phân tách rõ các chunk theo `React.lazy`.

### 7.2. Kiểm thử Nghiệp vụ & Giao diện (Manual E2E Checklist)
- [x] **Tạo nhà trọ (`/create-house`):** Nhập số phòng (VD: 15 phòng) $\rightarrow$ danh sách phòng hiển thị mượt mà (bỏ qua phòng 13), áp dụng giá hàng loạt hoạt động đúng, lưu thành công vào Firestore.
- [x] **Quản lý nhà trọ (`/manage`):** Hiển thị lưới thẻ phòng trực quan; thêm/sửa/xóa phòng và thông tin khách thuê không gây lỗi `NaN` khi để trống các ô không bắt buộc.
- [x] **Tính tiền (`/calculate`):**
  - Chế độ **Nhập trực tiếp (hợp nhất Nhập nhanh & Nhập tay)**: Nhập chỉ số nhiều phòng, tổng tiền nhảy tức thì, mở chi tiết sửa chỉ số cũ / điều chỉnh âm-dương, lưu lẻ từng phòng hoặc lưu hàng loạt chính xác.
  - Chế độ **Nhập từ Excel**: Tải file mẫu, kéo thả file Excel, kiểm tra cảnh báo hợp lệ/thiếu/lỗi.
- [x] **Quản lý hóa đơn (`/invoices`):**
  - Xuất ảnh PNG / Copy ảnh vào Clipboard / Tải ZIP nhiều hóa đơn hiển thị đầy đủ thông tin và mã VietQR động đúng số tiền (đã bỏ trạng thái thanh toán & nút gửi Zalo).
  - Xuất file Excel có đầy đủ cột `Tiền rác`, tổng các cột khớp 100% với cột `Tổng cộng`.
- [x] **Tài khoản & Bảo mật (`/profile`, `/admin`):**
  - Đổi Tên hiển thị, Avatar và cấu hình Ngân hàng/VietQR (72 ngân hàng) giữ nguyên sau khi F5 tải lại trang.
  - Tài khoản thường không thể tự sửa `role: "admin"` trên Firestore.

