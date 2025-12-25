import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function LandingPage() {
  // State cho phần FAQ (Hỏi đáp)
  const [openFaq, setOpenFaq] = useState(null);
  const { currentUser } = useAuth(); // Lấy thông tin user để đổi nút bấm

  const toggleFaq = (index) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  return (
    <div className="bg-white font-sans text-gray-900 overflow-hidden">
      
      {/* 1. HERO SECTION: Nền trắng nhưng vẫn giữ Deco Blobs */}
      <div className="relative bg-white pt-16 pb-20 lg:pt-32 lg:pb-28 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="lg:grid lg:grid-cols-12 lg:gap-8 items-center">
            
            {/* Cột trái: Text & CTA */}
            <div className="sm:text-center md:max-w-2xl md:mx-auto lg:col-span-6 lg:text-left">
      
              <h1 className="text-4xl tracking-tight font-extrabold text-gray-900 sm:text-5xl md:text-6xl lg:text-5xl xl:text-6xl">
                <span className="block xl:inline">Quản Lý Nhà Trọ</span>{" "}
              </h1>
              <p className="mt-3 text-base text-gray-500 sm:mt-5 sm:text-lg sm:max-w-xl sm:mx-auto md:mt-5 md:text-xl lg:mx-0">
                Không còn sổ sách rườm rà. Tự động tính tiền điện nước, lưu trữ hóa đơn online và gửi cho khách thuê chỉ trong 30 giây.
              </p>
              <div className="mt-8 sm:max-w-lg sm:mx-auto sm:text-center lg:text-left lg:mx-0 flex flex-col sm:flex-row gap-4">
                {currentUser ? (
                  // --- Giao diện khi ĐÃ ĐĂNG NHẬP ---
                  <>
                    <Link
                      to="/manage"
                      className="w-full sm:w-auto px-8 py-3 border border-transparent text-base font-medium rounded-md text-white bg-indigo-600 shadow-lg hover:bg-indigo-700 hover:shadow-xl transition md:py-4 md:text-lg md:px-10 text-center"
                    >
                      Vào trang quản lý
                    </Link>
                    <Link
                      to="/invoices"
                      className="w-full sm:w-auto px-8 py-3 border border-transparent text-base font-medium rounded-md text-indigo-700 bg-indigo-50 hover:bg-indigo-100 transition md:py-4 md:text-lg md:px-10 text-center"
                    >
                      Xem hóa đơn
                    </Link>
                  </>
                ) : (
                  // --- Giao diện khi CHƯA ĐĂNG NHẬP (Khách) ---
                  <>
                    <Link
                      to="/register"
                      className="w-full sm:w-auto px-8 py-3 border border-transparent text-base font-medium rounded-md text-white bg-indigo-600 shadow-lg hover:bg-indigo-700 hover:shadow-xl transition md:py-4 md:text-lg md:px-10 text-center"
                    >
                      Đăng ký miễn phí
                    </Link>
                    <Link
                      to="/login"
                      className="w-full sm:w-auto px-8 py-3 border border-transparent text-base font-medium rounded-md text-indigo-700 bg-indigo-50 hover:bg-indigo-100 transition md:py-4 md:text-lg md:px-10 text-center"
                    >
                      Đăng nhập
                    </Link>
                  </>
                )}
              </div>
            </div>

            {/* Cột phải: Visual minh họa + Deco Blobs */}
            <div className="mt-12 relative sm:max-w-lg sm:mx-auto lg:mt-0 lg:max-w-none lg:mx-0 lg:col-span-6 lg:flex lg:items-center">
              <div className="relative mx-auto w-full rounded-lg shadow-lg lg:max-w-md">
                <div className="relative block w-full bg-white rounded-lg overflow-hidden border border-gray-200 shadow-2xl transform rotate-2 hover:rotate-0 transition duration-500">
                  {/* Fake UI Browser Header */}
                  <div className="bg-gray-100 border-b border-gray-200 px-4 py-2 flex gap-2">
                    <div className="w-3 h-3 rounded-full bg-red-400"></div>
                    <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
                    <div className="w-3 h-3 rounded-full bg-green-400"></div>
                  </div>
                  {/* Fake UI Content */}
                  <div className="p-6">
                    <div className="h-4 bg-gray-200 rounded w-3/4 mb-4"></div>
                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div className="h-24 bg-indigo-50 rounded border border-indigo-100 flex flex-col justify-center items-center">
                         <span className="text-2xl font-bold text-indigo-600">1.5tr</span>
                         <span className="text-xs text-gray-400">Tiền phòng</span>
                      </div>
                      <div className="h-24 bg-indigo-50 rounded border border-indigo-100 flex flex-col justify-center items-center">
                         <span className="text-2xl font-bold text-indigo-600">500k</span>
                         <span className="text-xs text-gray-400">Điện nước</span>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="h-8 bg-gray-100 rounded w-full"></div>
                      <div className="h-8 bg-gray-100 rounded w-full"></div>
                      <div className="h-8 bg-indigo-600 rounded w-1/2 mt-4 mx-auto"></div>
                    </div>
                  </div>
                </div>
                
                {/* --- ĐÃ KHÔI PHỤC CÁC HỌA TIẾT TRANG TRÍ (BLOBS) --- */}
                <div className="absolute -top-10 -right-10 w-40 h-40 bg-indigo-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob"></div>
                <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-purple-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-2000"></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. STEPS SECTION: Quy trình hoạt động */}
      <div className="py-16 bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-base text-indigo-600 font-bold tracking-wide uppercase">Quy trình đơn giản</h2>
            <p className="mt-2 text-3xl leading-8 font-extrabold tracking-tight text-gray-900 sm:text-4xl">
              Chỉ mất 3 bước để hoàn thành công việc
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            <div className="relative">
              <div className="w-16 h-16 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4 border-4 border-white shadow-sm z-10 relative">1</div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">Thiết lập thông tin</h3>
              <p className="text-gray-500 px-4">Tạo danh sách phòng, cài đặt đơn giá điện, nước, internet và các loại phí dịch vụ khác.</p>
              {/* Connector line for desktop */}
              <div className="hidden md:block absolute top-8 left-1/2 w-full h-0.5 bg-gray-200 -z-0"></div>
            </div>
            <div className="relative">
              <div className="w-16 h-16 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4 border-4 border-white shadow-sm z-10 relative">2</div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">Chốt số hàng tháng</h3>
              <p className="text-gray-500 px-4">Đến ngày chốt sổ, chỉ cần nhập chỉ số điện/nước mới. Hệ thống sẽ tự động tính toán.</p>
               <div className="hidden md:block absolute top-8 left-1/2 w-full h-0.5 bg-gray-200 -z-0"></div>
            </div>
            <div className="relative">
               <div className="w-16 h-16 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4 border-4 border-white shadow-sm z-10 relative">3</div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">Xuất & Gửi hóa đơn</h3>
              <p className="text-gray-500 px-4">Xuất hóa đơn dạng ảnh sắc nét hoặc file Excel. Gửi ngay cho khách thuê qua Zalo.</p>
            </div>
          </div>
        </div>
      </div>

      {/* 3. FEATURE DEEP DIVE (Zig-Zag Layout) */}
      <div className="py-16 bg-gray-50 overflow-hidden">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* Feature 1: Image Right, Text Left */}
          <div className="relative lg:grid lg:grid-cols-2 lg:gap-16 items-center mb-24">
            <div className="mb-10 lg:mb-0">
               <div className="flex items-center justify-center h-12 w-12 rounded-md bg-indigo-500 text-white mb-4 shadow-lg">
                 <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" /></svg>
               </div>
               <h3 className="text-3xl font-extrabold text-gray-900 tracking-tight sm:text-4xl mb-4">
                 Tính tiền chính xác từng đồng
               </h3>
               <p className="text-lg text-gray-500 mb-6">
                 Loại bỏ hoàn toàn sai sót do tính nhẩm hay bấm máy tính thủ công. Hệ thống tự động ghi nhớ chỉ số cũ, áp dụng đúng đơn giá và cộng dồn các khoản phụ phí.
               </p>
               <ul className="space-y-3">
                 <li className="flex items-center text-gray-600">
                   <svg className="w-5 h-5 text-green-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                   Tự động trừ chỉ số điện/nước cũ
                 </li>
                 <li className="flex items-center text-gray-600">
                   <svg className="w-5 h-5 text-green-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                   Cấu hình giá riêng cho từng phòng
                 </li>
               </ul>
            </div>
            <div className="relative -mx-4 mt-10 lg:mt-0" aria-hidden="true">
               {/* Abstract decorative graphic */}
               <div className="bg-white rounded-xl shadow-xl border border-gray-100 p-8 transform rotate-2 hover:rotate-0 transition duration-500">
                  <div className="flex justify-between border-b pb-4 mb-4">
                    <span className="font-bold text-gray-700">P.101</span>
                    <span className="text-green-600 font-bold">Thành công</span>
                  </div>
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm"><span className="text-gray-500">Tiền phòng</span> <span>2.500.000</span></div>
                    <div className="flex justify-between text-sm"><span className="text-gray-500">Điện (30kWh)</span> <span>105.000</span></div>
                    <div className="flex justify-between text-sm"><span className="text-gray-500">Nước (5m³)</span> <span>100.000</span></div>
                    <div className="flex justify-between font-bold text-lg pt-2 border-t"><span className="text-indigo-700">Tổng</span> <span>2.705.000</span></div>
                  </div>
               </div>
            </div>
          </div>

          {/* Feature 2: Image Left, Text Right (Desktop) */}
          <div className="relative lg:grid lg:grid-cols-2 lg:gap-16 items-center">
            {/* Visual Column */}
            <div className="relative mt-10 lg:mt-0 order-2 lg:order-1">
               <div className="bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl shadow-2xl p-6 text-white transform -rotate-2 hover:rotate-0 transition duration-500">
                 <div className="text-center font-bold text-xl mb-4 border-b border-white/20 pb-4">PHIẾU BÁO TIỀN PHÒNG</div>
                 <div className="space-y-4 opacity-90">
                    <div className="h-4 bg-white/30 rounded w-full"></div>
                    <div className="h-4 bg-white/30 rounded w-full"></div>
                    <div className="h-4 bg-white/30 rounded w-3/4"></div>
                    <div className="flex justify-center mt-6">
                      <div className="w-16 h-16 bg-white rounded p-1">
                        <div className="w-full h-full bg-gray-900"></div> {/* Fake QR */}
                      </div>
                    </div>
                    <div className="text-center text-xs mt-2">Quét mã để thanh toán</div>
                 </div>
               </div>
            </div>

            {/* Text Column */}
            <div className="mb-10 lg:mb-0 order-1 lg:order-2">
               <div className="flex items-center justify-center h-12 w-12 rounded-md bg-indigo-500 text-white mb-4 shadow-lg">
                 <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" /></svg>
               </div>
               <h3 className="text-3xl font-extrabold text-gray-900 tracking-tight sm:text-4xl mb-4">
                 Xuất hóa đơn chuyên nghiệp
               </h3>
               <p className="text-lg text-gray-500 mb-6">
                 Tạo ấn tượng tốt với khách thuê bằng hóa đơn rõ ràng, minh bạch. Tích hợp mã QR giúp việc thanh toán trở nên thuận tiện hơn bao giờ hết.
               </p>
               <ul className="space-y-3">
                 <li className="flex items-center text-gray-600">
                   <svg className="w-5 h-5 text-green-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                   Xuất file ảnh (PNG) gửi Zalo
                 </li>
                 <li className="flex items-center text-gray-600">
                   <svg className="w-5 h-5 text-green-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                   Xuất báo cáo tổng hợp Excel
                 </li>
               </ul>
            </div>
          </div>
        </div>
      </div>

      {/* 4. FAQ SECTION: Câu hỏi thường gặp */}
      <div className="bg-white py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-extrabold text-gray-900 text-center mb-8">Câu hỏi thường gặp</h2>
          <div className="space-y-4">
            
            {/* Question 1 */}
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <button onClick={() => toggleFaq(1)} className="w-full px-6 py-4 text-left bg-gray-50 hover:bg-gray-100 flex justify-between items-center focus:outline-none transition-colors">
                <span className="font-semibold text-gray-800">Phần mềm có miễn phí không?</span>
                <span className="text-indigo-500 text-xl font-bold">{openFaq === 1 ? '−' : '+'}</span>
              </button>
              {openFaq === 1 && (
                <div className="px-6 py-4 text-gray-600 border-t border-gray-100 bg-gray-50 animate-fade-in">
                  Hiện tại phần mềm hoàn toàn miễn phí cho các chức năng cơ bản như tính tiền, xuất hóa đơn và quản lý phòng.
                </div>
              )}
            </div>

            {/* Question 2 */}
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <button onClick={() => toggleFaq(2)} className="w-full px-6 py-4 text-left bg-gray-50 hover:bg-gray-100 flex justify-between items-center focus:outline-none transition-colors">
                <span className="font-semibold text-gray-800">Dữ liệu của tôi có bị mất không?</span>
                <span className="text-indigo-500 text-xl font-bold">{openFaq === 2 ? '−' : '+'}</span>
              </button>
              {openFaq === 2 && (
                <div className="px-6 py-4 text-gray-600 border-t border-gray-100 bg-gray-50 animate-fade-in">
                  Dữ liệu được lưu trữ an toàn trên hệ thống Cloud của Google (Firebase). Bạn có thể truy cập từ bất kỳ thiết bị nào.
                </div>
              )}
            </div>

            {/* Question 3 */}
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <button onClick={() => toggleFaq(3)} className="w-full px-6 py-4 text-left bg-gray-50 hover:bg-gray-100 flex justify-between items-center focus:outline-none transition-colors">
                <span className="font-semibold text-gray-800">Tôi có thể quản lý nhiều nhà trọ cùng lúc không?</span>
                <span className="text-indigo-500 text-xl font-bold">{openFaq === 3 ? '−' : '+'}</span>
              </button>
              {openFaq === 3 && (
                <div className="px-6 py-4 text-gray-600 border-t border-gray-100 bg-gray-50 animate-fade-in">
                  Có. Hệ thống cho phép bạn tạo không giới hạn số lượng nhà trọ và phòng trọ khác nhau.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

{/* 6. FOOTER */}
      <footer className="bg-indigo-900 text-white border-t border-indigo-800">
        {/* Top Footer */}
        <div className="max-w-7xl mx-auto px-4 py-12 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8 border-b border-indigo-800">
          <div className="col-span-1 md:col-span-1">
             <div className="flex items-center gap-2 mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-8 h-8 text-indigo-300">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 21v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21m0 0h4.5V3.545M12.75 21h7.5V10.75M2.25 21h1.5m18 0h-18M2.25 9l4.5-1.636M18.75 3l-1.5.545m0 6.205 3 1m1.5.5-1.5-.5M6.75 7.364V3h-3v18m3-13.636 10.5-3.819" />
                </svg>
                <span className="text-xl font-bold uppercase tracking-wide text-white">Quản Lý Trọ</span>
             </div>
             <p className="text-indigo-200 text-sm">Giải pháp quản lý nhà trọ 4.0. Đơn giản, hiệu quả, miễn phí trọn đời.</p>
          </div>
          
          <div>
            <h4 className="font-bold text-lg mb-4 text-white">Sản phẩm</h4>
            <ul className="space-y-2 text-indigo-200 text-sm">
              <li><Link to="/create-house" className="hover:text-white hover:underline transition">Tạo nhà trọ</Link></li>
              <li><Link to="/calculate" className="hover:text-white hover:underline transition">Tính tiền</Link></li>
              <li><Link to="/invoices" className="hover:text-white hover:underline transition">Hóa đơn</Link></li>
              <li><span className="opacity-50 cursor-not-allowed">Quản lý cọc (Sắp ra mắt)</span></li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-bold text-lg mb-4 text-white">Hỗ trợ</h4>
            <ul className="space-y-2 text-indigo-200 text-sm">
              <li><a href="#" className="hover:text-white hover:underline transition">Hướng dẫn sử dụng</a></li>
              <li><a href="#" className="hover:text-white hover:underline transition">Câu hỏi thường gặp</a></li>
              <li><a href="#" className="hover:text-white hover:underline transition">Liên hệ: contact@example.com</a></li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-bold text-lg mb-4 text-white">Pháp lý</h4>
            <ul className="space-y-2 text-indigo-200 text-sm">
              <li><a href="#" className="hover:text-white hover:underline transition">Điều khoản sử dụng</a></li>
              <li><a href="#" className="hover:text-white hover:underline transition">Chính sách bảo mật</a></li>
            </ul>
          </div>
        </div>
        
        {/* Bottom Footer */}
        <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center text-sm text-indigo-300">
           <p>© 2024 Boarding House Manager. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;