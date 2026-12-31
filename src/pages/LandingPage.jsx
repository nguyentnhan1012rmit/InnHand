import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const FAQS = [
  {
    q: "Phần mềm InnHand có mất phí sử dụng không?",
    a: "Hoàn toàn miễn phí. Bạn có thể tạo nhiều khu trọ, chốt chỉ số điện nước hàng tháng, xuất ảnh phiếu thu kèm mã VietQR và tải bảng kê Excel mà không giới hạn số phòng.",
  },
  {
    q: "Mã QR trên phiếu thu hoạt động như thế nào?",
    a: "Bạn có thể thiết lập tài khoản ngân hàng nhận tiền riêng biệt cho từng nhà trọ (hỗ trợ hơn 70 ngân hàng và ví điện tử tại Việt Nam). Mỗi phiếu thu xuất ra sẽ tự nhúng đúng người nhận của nhà trọ đó kèm số tiền và nội dung chuyển khoản từng phòng.",
  },
  {
    q: "Dữ liệu phòng trọ và hóa đơn có bị mất khi đổi điện thoại hay máy tính không?",
    a: "Không. Toàn bộ dữ liệu được đồng bộ trực tuyến trên nền tảng đám mây Google Firebase và bảo vệ theo tài khoản riêng của bạn. Bạn có thể đăng nhập trên điện thoại để đi ghi số điện nước rồi mở máy tính để xuất báo cáo bất cứ lúc nào.",
  },
];

function LandingPage() {
  const [openFaq, setOpenFaq] = useState(0);
  const { currentUser } = useAuth();

  return (
    <div className="bg-slate-50 font-sans text-slate-900">
      {/* 1. HERO SECTION: Tập trung vào sản phẩm thực tế (Sổ chốt điện nước + Phiếu thu VietQR) */}
      <section className="bg-white border-b border-slate-200 pt-12 pb-20 lg:pt-20 lg:pb-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            {/* Cột trái: Nội dung chính */}
            <div className="lg:col-span-6 space-y-6">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 tracking-tight leading-[1.15]">
                Chốt điện nước và lập phiếu thu phòng trọ gọn trong vài phút
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                InnHand giúp chủ nhà trọ ghi chỉ số điện nước trực tiếp cho cả dãy phòng, tự động tính tiền chính xác từng khoản và xuất phiếu thu kèm mã VietQR tự điền sẵn số tiền.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                {currentUser ? (
                  <>
                    <Link to="/dashboard" className="btn btn-primary text-base px-7 py-3.5">
                      Mở bảng điều khiển
                    </Link>
                    <Link to="/calculate" className="btn btn-secondary text-base px-7 py-3.5">
                      Tính tiền phòng ngay
                    </Link>
                  </>
                ) : (
                  <>
                    <Link to="/register" className="btn btn-primary text-base px-7 py-3.5">
                      Tạo tài khoản miễn phí
                    </Link>
                    <Link to="/login" className="btn btn-secondary text-base px-7 py-3.5">
                      Đăng nhập
                    </Link>
                  </>
                )}
              </div>

              <dl className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-100 max-w-lg">
                <div>
                  <dt className="text-xs text-slate-500">Ngân hàng VietQR</dt>
                  <dd className="text-xl font-extrabold text-slate-900 tabular-nums mt-0.5">70+</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Chốt 20 phòng</dt>
                  <dd className="text-xl font-extrabold text-slate-900 tabular-nums mt-0.5">~2 phút</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Chi phí sử dụng</dt>
                  <dd className="text-xl font-extrabold text-emerald-600 tabular-nums mt-0.5">0 đ</dd>
                </div>
              </dl>
            </div>

            {/* Cột phải: Bản mô phỏng trực quan Phiếu thu VietQR & Bảng chốt chỉ số thật */}
            <div className="lg:col-span-6" aria-hidden="true">
              <div className="relative mx-auto max-w-lg">
                {/* Thẻ nền: Sổ chốt nhanh các phòng */}
                <div className="bg-slate-900 text-white rounded-2xl p-4 sm:p-5 shadow-lg mb-4">
                  <div className="flex items-center justify-between text-xs mb-3">
                    <span className="font-semibold text-slate-300">Nhà trọ Minh Khang · Kỳ T12/2026</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-semibold tabular-nums">
                      Đã chốt 12/12 phòng
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2.5 text-xs tabular-nums">
                    <div className="bg-white/10 rounded-xl p-2.5">
                      <span className="text-slate-400 block">P.101</span>
                      <span className="font-bold text-sm">3,285,000 đ</span>
                    </div>
                    <div className="bg-primary-light/30 border border-primary-light/60 rounded-xl p-2.5">
                      <span className="text-blue-200 block">P.102</span>
                      <span className="font-bold text-sm">3,425,000 đ</span>
                    </div>
                    <div className="bg-white/10 rounded-xl p-2.5">
                      <span className="text-slate-400 block">P.103</span>
                      <span className="font-bold text-sm">2,960,000 đ</span>
                    </div>
                  </div>
                </div>

                {/* Thẻ chính: Mẫu Phiếu báo tiền phòng thật */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-xl p-5 sm:p-6">
                  <div className="flex items-start justify-between pb-4 mb-4 border-b-2 border-slate-900">
                    <div>
                      <p className="text-xs font-semibold text-slate-500">Nhà trọ Minh Khang</p>
                      <p className="text-lg font-extrabold text-primary tracking-tight">
                        PHIẾU BÁO TIỀN PHÒNG
                      </p>
                      <p className="text-xs text-slate-500">Kỳ thanh toán: Tháng 12/2026</p>
                    </div>
                    <div className="bg-primary/5 border border-primary/20 rounded-xl px-3.5 py-1.5 text-right">
                      <span className="block text-[10px] font-semibold text-slate-500">Phòng số</span>
                      <span className="text-xl font-extrabold text-primary tabular-nums">102</span>
                    </div>
                  </div>

                  <div className="space-y-2 text-xs sm:text-sm tabular-nums mb-4">
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-600 font-sans">Tiền phòng</span>
                      <span className="font-semibold text-slate-900">3,000,000 đ</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-600 font-sans">
                        Điện <span className="text-slate-400 text-xs">(245 − 180 = 65 kWh × 3,500)</span>
                      </span>
                      <span className="font-semibold text-slate-900">227,500 đ</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-600 font-sans">
                        Nước <span className="text-slate-400 text-xs">(48 − 42 = 6 m³ × 19,583)</span>
                      </span>
                      <span className="font-semibold text-slate-900">117,500 đ</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-slate-600 font-sans">Rác & Internet</span>
                      <span className="font-semibold text-slate-900">80,000 đ</span>
                    </div>
                  </div>

                  <div className="bg-slate-900 text-white rounded-xl px-4 py-3 mb-4 flex items-center justify-between">
                    <span className="text-xs font-semibold">Tổng tiền thanh toán</span>
                    <span className="text-lg font-extrabold tabular-nums">3,425,000 đ</span>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-2 border-t border-dashed border-slate-200">
                    <div className="flex items-center gap-3">
                      {/* Biểu tượng QR sắc nét */}
                      <div className="w-14 h-14 rounded-lg border border-slate-200 p-1.5 bg-slate-50 flex items-center justify-center shrink-0">
                        <svg viewBox="0 0 36 36" className="w-full h-full text-slate-900" fill="currentColor">
                          <path d="M2 2h12v12H2V2zm2 2v8h8V4H4zm2 2h4v4H6V6zm16-4h12v12H22V2zm2 2v8h8V4h-8zm2 2h4v4h-4V6zM2 22h12v12H2V22zm2 2v8h8v-8H4zm2 2h4v4H6v-4zm12-10h4v4h-4v-4zm6 6h4v4h-4v-4zm-6 6h4v6h-4v-6zm10-2h4v8h-4v-8zm-4-10h8v4h-8v-4z" />
                        </svg>
                      </div>
                      <div className="text-xs text-slate-600">
                        <p className="font-bold text-slate-900">VietQR tự động điền số tiền</p>
                        <p className="tabular-nums">Nội dung: <b>P102 T12/2026</b></p>
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
                      Xuất ảnh PNG / ZIP
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. BA GIÁ TRỊ CỐT LÕI */}
      <section className="py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Thiết kế sát với công việc thực tế hàng tháng của chủ trọ
            </h2>
            <p className="text-slate-600 mt-2">
              Mọi thao tác thừa được lược bỏ để bạn chốt sổ nhanh trên cả điện thoại lẫn máy tính.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
              <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.7} stroke="currentColor" className="w-6 h-6" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.375 19.5h17.25m-17.25 0a1.125 1.125 0 0 1-1.125-1.125M3.375 19.5h7.5c.621 0 1.125-.504 1.125-1.125m-9.75 0V5.625m0 12.75v-1.5c0-.621.504-1.125 1.125-1.125m18.375 2.625V5.625m0 12.75c0 .621-.504 1.125-1.125 1.125m1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125m0 3.75h-7.5A1.125 1.125 0 0 1 12 18.375m9.75-12.75c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125m19.5 0v1.5c0 .621-.504 1.125-1.125 1.125M2.25 5.625v1.5c0 .621.504 1.125 1.125 1.125m0 0h17.25" />
                </svg>
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">
                Bảng chốt số trực tiếp & linh hoạt
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Gõ chỉ số điện nước mới cho toàn bộ dãy phòng trên một màn hình duy nhất, hoặc mở chi tiết từng phòng để sửa số công tơ cũ, thêm giảm trừ và lưu lẻ tức thì.
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.7} stroke="currentColor" className="w-6 h-6" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0 1 3.75 9.375v-4.5ZM3.75 14.625c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 0 1-1.125-1.125v-4.5ZM13.5 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0 1 13.5 9.375v-4.5Z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 6.75h.75v.75h-.75v-.75ZM6.75 16.5h.75v.75h-.75v-.75ZM16.5 6.75h.75v.75h-.75v-.75ZM13.5 13.5h.75v.75h-.75v-.75ZM13.5 19.5h.75v.75h-.75v-.75ZM19.5 13.5h.75v.75h-.75v-.75ZM19.5 19.5h.75v.75h-.75v-.75ZM16.5 16.5h.75v.75h-.75v-.75Z" />
                </svg>
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">
                Phiếu thu sắc nét tích hợp VietQR động
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Sao chép ảnh phiếu thu vào bộ nhớ tạm hoặc tải trọn bộ file ZIP cho cả nhà trọ. Khách thuê quét mã là hiện sẵn số tiền và nội dung phòng.
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
              <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.7} stroke="currentColor" className="w-6 h-6" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 21v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21m0 0h4.5V3.545M12.75 21h7.5V10.75M2.25 21h1.5m18 0h-18M2.25 9l4.5-1.636M18.75 3l-1.5.545m0 6.205 3 1m1.5.5-1.5-.5M6.75 7.364V3h-3v18m3-13.636 10.5-3.819" />
                </svg>
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">
                Sơ đồ thẻ phòng & hồ sơ khách thuê
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Nhìn ngay toàn cảnh phòng đang ở, phòng trống, giá thuê, tiền cọc, CCCD và biểu đồ doanh thu 6 tháng mà không cần lật sổ giấy.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. QUY TRÌNH 3 BƯỚC */}
      <section className="py-16 bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-10">
            Bắt đầu trong 3 bước ngắn
          </h2>

          <ol className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <li className="border-t-2 border-primary pt-4">
              <span className="text-xs font-bold text-primary tabular-nums">Bước 1</span>
              <h3 className="text-base font-bold text-slate-900 mt-1 mb-2">
                Khởi tạo nhà trọ & đơn giá
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Nhập số lượng phòng, hệ thống tự động đánh số phòng và cho phép áp dụng nhanh giá thuê cùng đơn giá điện, nước, rác, internet.
              </p>
            </li>
            <li className="border-t-2 border-primary pt-4">
              <span className="text-xs font-bold text-primary tabular-nums">Bước 2</span>
              <h3 className="text-base font-bold text-slate-900 mt-1 mb-2">
                Ghi chỉ số điện nước mới
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Nhập trực tiếp trên bảng điện tử hoặc tải file Excel. Chỉ số mới tự động được lưu làm chỉ số cũ cho kỳ kế tiếp.
              </p>
            </li>
            <li className="border-t-2 border-primary pt-4">
              <span className="text-xs font-bold text-primary tabular-nums">Bước 3</span>
              <h3 className="text-base font-bold text-slate-900 mt-1 mb-2">
                Xuất phiếu thu hình ảnh & báo cáo
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Copy từng phiếu thu PNG gửi cho khách hoặc tải toàn bộ thành file ZIP/Excel để lưu trữ sổ sách cuối tháng.
              </p>
            </li>
          </ol>
        </div>
      </section>

      {/* 4. FAQ */}
      <section className="py-16 lg:py-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 text-center mb-8">
            Câu hỏi thường gặp
          </h2>
          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              const panelId = `faq-panel-${idx}`;
              return (
                <div
                  key={idx}
                  className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-5 py-4 text-left hover:bg-slate-50 flex justify-between items-center gap-4 transition-colors cursor-pointer"
                  >
                    <span className="font-semibold text-slate-900 text-sm sm:text-base">
                      {item.q}
                    </span>
                    <span className="text-primary text-xl font-bold shrink-0" aria-hidden="true">
                      {isOpen ? "−" : "+"}
                    </span>
                  </button>
                  {isOpen && (
                    <div
                      id={panelId}
                      className="px-5 pb-4 pt-1 text-sm text-slate-600 leading-relaxed border-t border-slate-100"
                    >
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. FOOTER */}
      <footer className="bg-primary-900 text-white border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 py-12 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-8 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6 text-primary-300" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 21v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21m0 0h4.5V3.545M12.75 21h7.5V10.75M2.25 21h1.5m18 0h-18M2.25 9l4.5-1.636M18.75 3l-1.5.545m0 6.205 3 1m1.5.5-1.5-.5M6.75 7.364V3h-3v18m3-13.636 10.5-3.819" />
              </svg>
              <span className="text-lg font-extrabold tracking-tight text-white">InnHand</span>
            </div>
            <p className="text-slate-400 text-sm max-w-xs leading-relaxed">
              Phần mềm quản lý phòng trọ và tính tiền điện nước trực tuyến dành cho chủ nhà trọ Việt Nam.
            </p>
          </div>

          <div>
            <h3 className="font-bold text-sm text-white mb-3">Chức năng chính</h3>
            <ul className="space-y-2 text-slate-300 text-sm">
              <li>
                <Link to="/dashboard" className="hover:text-white hover:underline transition">
                  Bảng điều khiển doanh thu
                </Link>
              </li>
              <li>
                <Link to="/calculate" className="hover:text-white hover:underline transition">
                  Tính tiền điện nước
                </Link>
              </li>
              <li>
                <Link to="/invoices" className="hover:text-white hover:underline transition">
                  Lịch sử & Xuất phiếu thu
                </Link>
              </li>
              <li>
                <Link to="/manage" className="hover:text-white hover:underline transition">
                  Quản lý sơ đồ phòng
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-bold text-sm text-white mb-3">Tài khoản</h3>
            <ul className="space-y-2 text-slate-300 text-sm">
              <li>
                <Link to="/register" className="hover:text-white hover:underline transition">
                  Đăng ký sử dụng
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-white hover:underline transition">
                  Đăng nhập
                </Link>
              </li>
              <li>
                <Link to="/profile" className="hover:text-white hover:underline transition">
                  Cấu hình VietQR
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 py-5 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-400">
          <p>&copy; {new Date().getFullYear()} InnHand — NTN. Bảo lưu mọi quyền.</p>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;
