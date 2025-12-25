import React, { useState, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-toastify";

function Profile() {
  const { currentUser, updateUserProfile, updateUserPassword } = useAuth();
  const [displayName, setDisplayName] = useState(currentUser?.displayName || "");
  const [loading, setLoading] = useState(false);

  // Refs cho mật khẩu
  const passwordRef = useRef();
  const passwordConfirmRef = useRef();

  // Xử lý cập nhật thông tin (Tên)
  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    if (!currentUser) return;
    
    try {
      setLoading(true);
      await updateUserProfile(currentUser, displayName);
      toast.success("Cập nhật thông tin thành công");
    } catch (error) {
      console.error(error);
      toast.error("Lỗi cập nhật thông tin");
    } finally {
      setLoading(false);
    }
  };

  // Xử lý đổi mật khẩu
  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwordRef.current.value !== passwordConfirmRef.current.value) {
      return toast.error("Mật khẩu xác nhận không khớp");
    }
    
    if (passwordRef.current.value.length < 6) {
        return toast.warning("Mật khẩu phải có ít nhất 6 ký tự");
    }

    try {
      setLoading(true);
      await updateUserPassword(currentUser, passwordRef.current.value);
      toast.success("Đổi mật khẩu thành công");
      passwordRef.current.value = "";
      passwordConfirmRef.current.value = "";
    } catch (error) {
      console.error(error);
      toast.error("Lỗi đổi mật khẩu. Hãy đăng nhập lại và thử lại.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-indigo-100 rounded-lg text-indigo-600">
           <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
            </svg>
        </div>
        <h2 className="text-2xl font-bold text-gray-900">Thông tin tài khoản</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* CỘT 1: THÔNG TIN CÁ NHÂN */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <div className="flex items-center gap-2 mb-6 border-b border-gray-100 pb-3">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-gray-500">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 9h3.75M15 12h3.75M15 15h3.75M4.5 19.5h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Zm6-10.125a1.875 1.875 0 1 1-3.75 0 1.875 1.875 0 0 1 3.75 0Zm1.294 6.336a6.721 6.721 0 0 1-3.17.789 6.721 6.721 0 0 1-3.168-.789 3.376 3.376 0 0 1 6.338 0Z" />
            </svg>
            <h5 className="text-lg font-bold text-gray-800">Hồ sơ cá nhân</h5>
          </div>

          <form onSubmit={handleUpdateProfile} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email đăng nhập</label>
              <input 
                type="email" 
                value={currentUser?.email} 
                disabled 
                className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-500 cursor-not-allowed sm:text-sm" 
              />
              <p className="text-xs text-gray-400 mt-1 italic">Email không thể thay đổi</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tên hiển thị</label>
              <input 
                type="text" 
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="appearance-none block w-full px-4 py-2 border border-gray-300 rounded-lg placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm transition duration-200" 
                placeholder="Nhập tên của bạn..."
              />
            </div>
            <button 
              disabled={loading} 
              className="w-full flex justify-center py-2 px-4 border border-transparent text-sm font-bold rounded-lg text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none transition shadow-sm"
            >
              Lưu thay đổi
            </button>
          </form>
        </div>

        {/* CỘT 2: ĐỔI MẬT KHẨU */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <div className="flex items-center gap-2 mb-6 border-b border-gray-100 pb-3">
             <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-gray-500">
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
            </svg>
            <h5 className="text-lg font-bold text-gray-800">Bảo mật</h5>
          </div>

          <form onSubmit={handleChangePassword} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Mật khẩu mới</label>
              <input 
                type="password" 
                ref={passwordRef}
                className="appearance-none block w-full px-4 py-2 border border-gray-300 rounded-lg placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm transition duration-200" 
                placeholder="••••••"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Xác nhận mật khẩu mới</label>
              <input 
                type="password" 
                ref={passwordConfirmRef}
                className="appearance-none block w-full px-4 py-2 border border-gray-300 rounded-lg placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm transition duration-200" 
                placeholder="••••••"
                required
              />
            </div>
            <button 
              disabled={loading} 
              className="w-full flex justify-center py-2 px-4 border border-gray-300 text-sm font-bold rounded-lg text-gray-700 bg-white hover:bg-gray-50 focus:outline-none transition shadow-sm"
            >
              Cập nhật mật khẩu
            </button>
          </form>
        </div>

      </div>
    </div>
  );
}

export default Profile;