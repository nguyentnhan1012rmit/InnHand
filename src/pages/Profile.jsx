import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { db } from "../firebaseConfig";
import { doc, getDoc } from "firebase/firestore";
import { toast } from "react-toastify";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import { compressImageToBase64 } from "../utils/imageUtils";

function Profile() {
  const { currentUser, updateUserProfile, updateUserPassword } = useAuth();
  const [displayName, setDisplayName] = useState(currentUser?.displayName || "");
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState(currentUser?.photoURL || "");
  const [loading, setLoading] = useState(false);

  // Password State
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    if (!avatarFile) return;
    const objectUrl = URL.createObjectURL(avatarFile);
    setAvatarPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [avatarFile]);

  useEffect(() => {
    const fetchUserData = async () => {
      if (currentUser?.uid) {
        const docRef = doc(db, "users", currentUser.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setDisplayName(data.displayName || currentUser.displayName || "");
          if (!avatarFile) {
            setAvatarPreviewUrl(data.photoURL || currentUser.photoURL || "");
          }
        }
      }
    };
    fetchUserData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.uid]);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    if (!currentUser) return;

    try {
      setLoading(true);
      let newPhotoUrl = currentUser?.photoURL || "";

      if (avatarFile) {
        newPhotoUrl = await compressImageToBase64(avatarFile, 400, 400, 0.7);
      }

      await updateUserProfile(currentUser, {
        displayName: displayName.trim(),
        photoURL: newPhotoUrl,
      });
      setAvatarPreviewUrl(newPhotoUrl);
      setAvatarFile(null);
      toast.success("Đã lưu thông tin cá nhân!");
    } catch (error) {
      console.error(error);
      toast.error("Lỗi cập nhật thông tin: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      return toast.error("Mật khẩu xác nhận không khớp");
    }

    if (newPassword.length < 6) {
      return toast.warning("Mật khẩu phải có ít nhất 6 ký tự");
    }

    try {
      setLoading(true);
      await updateUserPassword(currentUser, newPassword);
      toast.success("Đổi mật khẩu thành công");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      console.error(error);
      toast.error("Không thể đổi mật khẩu. Hãy đăng nhập lại rồi thử lại.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pb-10 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Thiết lập tài khoản</h1>
        <p className="text-sm text-slate-600 mt-1">
          Quản lý hồ sơ cá nhân và bảo mật mật khẩu đăng nhập
        </p>
      </div>

      {/* Điều hướng nhanh tới cài đặt ngân hàng riêng cho từng nhà trọ */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.6}
              stroke="currentColor"
              className="w-5 h-5"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3.75 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0 1 3.75 9.375v-4.5ZM3.75 14.625c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 0 1-1.125-1.125v-4.5ZM13.5 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0 1 13.5 9.375v-4.5Z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6.75 6.75h.75v.75h-.75v-.75ZM6.75 16.5h.75v.75h-.75v-.75ZM16.5 6.75h.75v.75h-.75v-.75ZM13.5 13.5h.75v.75h-.75v-.75ZM13.5 19.5h.75v.75h-.75v-.75ZM19.5 13.5h.75v.75h-.75v-.75ZM19.5 19.5h.75v.75h-.75v-.75ZM16.5 16.5h.75v.75h-.75v-.75Z"
              />
            </svg>
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Tài khoản ngân hàng & Mã VietQR được tách riêng theo từng nhà trọ
            </h2>
            <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
              Mỗi nhà trọ có thể cấu hình một người nhận và mã QR ngân hàng khác nhau để tránh gộp chung trên phiếu thu.
            </p>
          </div>
        </div>
        <Link to="/manage?tab=bank" className="btn btn-secondary whitespace-nowrap">
          Cài đặt VietQR từng nhà trọ
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* CỘT 1: HỒ SƠ CÁ NHÂN */}
        <div className="bg-white p-6 rounded-2xl shadow-xs border border-slate-200">
          <h2 className="text-base font-bold text-slate-900 mb-5 pb-3 border-b border-slate-100">
            Hồ sơ cá nhân
          </h2>

          <form onSubmit={handleUpdateProfile} className="space-y-4">
            <div className="flex justify-center mb-5">
              <div className="relative group rounded-full w-24 h-24 bg-slate-200 border-4 border-white shadow-sm overflow-hidden flex items-center justify-center">
                {avatarPreviewUrl ? (
                  <img
                    src={avatarPreviewUrl}
                    alt="Ảnh đại diện tài khoản"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-primary text-white flex items-center justify-center text-3xl font-bold">
                    {displayName
                      ? displayName.charAt(0).toUpperCase()
                      : currentUser?.email
                        ? currentUser.email.charAt(0).toUpperCase()
                        : "U"}
                  </div>
                )}
                <label className="absolute inset-0 bg-slate-900/60 text-white flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 focus-within:opacity-100 cursor-pointer transition-opacity z-10 w-full h-full">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                    className="w-5 h-5 mb-1"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.774 48.774 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316Z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M16.5 12.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM18.75 10.5h.008v.008h-.008V10.5Z"
                    />
                  </svg>
                  <span className="text-[11px] font-semibold">Đổi ảnh</span>
                  <input
                    type="file"
                    accept="image/*"
                    aria-label="Chọn ảnh đại diện mới"
                    className="sr-only"
                    onChange={(e) => {
                      if (e.target.files[0]) {
                        setAvatarFile(e.target.files[0]);
                      }
                    }}
                  />
                </label>
              </div>
            </div>

            <Input label="Email đăng nhập" value={currentUser?.email || ""} disabled />
            <Input
              label="Tên hiển thị"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Nhập họ tên của bạn..."
            />
            <Button type="submit" fullWidth disabled={loading}>
              Lưu hồ sơ
            </Button>
          </form>
        </div>

        {/* CỘT 2: ĐỔI MẬT KHẨU */}
        <div className="bg-white p-6 rounded-2xl shadow-xs border border-slate-200">
          <h2 className="text-base font-bold text-slate-900 mb-5 pb-3 border-b border-slate-100">
            Đổi mật khẩu
          </h2>
          <form onSubmit={handleChangePassword} className="space-y-4">
            <Input
              label="Mật khẩu mới"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Ít nhất 6 ký tự"
              required
            />
            <Input
              label="Xác nhận mật khẩu mới"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Nhập lại mật khẩu mới"
              required
            />
            <Button type="submit" variant="secondary" fullWidth disabled={loading}>
              Cập nhật mật khẩu
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default Profile;
