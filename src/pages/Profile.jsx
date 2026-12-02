import React, { useState, useRef, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { db } from "../firebaseConfig";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { toast } from "react-toastify";

// Hàm nén ảnh và chuyển sang Base64 để lưu thẳng vào Firestore (lách luật không cần Firebase Storage)
const compressImageToBase64 = (file, maxWidth = 800, maxHeight = 800, quality = 0.7) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = error => reject(error);
    };
    reader.onerror = error => reject(error);
  });
};
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import ConfirmModal from "../components/ui/ConfirmModal";
import { useConfirm } from "../hooks/useConfirm";
import { VIETQR_BANKS, resolveBankBin, generateVietQrUrl } from "../utils/vietqr";

function Profile() {
  const { currentUser, updateUserProfile, updateUserPassword } = useAuth();
  const { confirmState, showConfirm, hideConfirm } = useConfirm();
  const [displayName, setDisplayName] = useState(currentUser?.displayName || "");
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState(currentUser?.photoURL || "");
  const [loading, setLoading] = useState(false);

  // Bank Info State
  const [bankBin, setBankBin] = useState("");
  const [bankName, setBankName] = useState("");
  const [bankAccount, setBankAccount] = useState("");
  const [bankHolder, setBankHolder] = useState("");
  const [qrCodeUrl, setQrCodeUrl] = useState("");
  const [qrFile, setQrFile] = useState(null);
  const [qrPreviewUrl, setQrPreviewUrl] = useState("");

  // Refs cho mật khẩu
  const passwordRef = useRef();
  const passwordConfirmRef = useRef();

  // Quản lý ObjectURL cho Avatar để tránh rò rỉ bộ nhớ
  useEffect(() => {
    if (!avatarFile) return;
    const objectUrl = URL.createObjectURL(avatarFile);
    setAvatarPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [avatarFile]);

  // Quản lý ObjectURL cho QR Code để tránh rò rỉ bộ nhớ
  useEffect(() => {
    if (!qrFile) {
      setQrPreviewUrl("");
      return;
    }
    const objectUrl = URL.createObjectURL(qrFile);
    setQrPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [qrFile]);

  // Load Data từ Firestore khi mount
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
          const loadedBankName = data.bankName || "";
          const loadedBankBin = data.bankBin || resolveBankBin("", loadedBankName);
          setBankBin(loadedBankBin);
          setBankName(loadedBankName);
          setBankAccount(data.bankAccount || "");
          setBankHolder(data.bankHolder || "");
          setQrCodeUrl(data.qrCodeUrl || "");
        }
      }
    };
    fetchUserData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.uid]);

  // Xử lý cập nhật thông tin cá nhân (Tên + Avatar)
  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    if (!currentUser) return;

    try {
      setLoading(true);
      let newPhotoUrl = currentUser?.photoURL || "";

      if (avatarFile) {
        // Nén ảnh avatar (nhỏ hơn, chất lượng vừa phải) để đỡ tốn dung lượng db
        newPhotoUrl = await compressImageToBase64(avatarFile, 400, 400, 0.7);
      }

      await updateUserProfile(currentUser, {
        displayName: displayName.trim(),
        photoURL: newPhotoUrl,
      });
      setAvatarPreviewUrl(newPhotoUrl);
      setAvatarFile(null); // Reset file
      toast.success("Cập nhật thông tin thành công!");
    } catch (error) {
      console.error(error);
      toast.error("Lỗi cập nhật thông tin: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Xử lý Upload QR và Lưu thông tin Billing
  const handleUpdateBillingInfo = async () => {
    try {
      setLoading(true);
      let newQrUrl = qrCodeUrl;

      // 1. Nếu có file mới -> Nén và chuyển sang Base64
      if (qrFile) {
        if (qrFile.size > 5000 * 1024) { // Tăng lên 5MB vì đằng nào cũng bị nén
          toast.warning("Ảnh quá lớn. Vui lòng chọn ảnh nhỏ hơn 5MB.");
          setLoading(false);
          return;
        }
        // Nén ảnh QR (kích thước lớn hơn chút để đảm bảo độ nét khi quét)
        newQrUrl = await compressImageToBase64(qrFile, 800, 800, 0.8);
      }

      // 2. Lưu thông tin ngân hàng (VietQR) + link ảnh QR tĩnh vào Firestore
      const selectedBank = VIETQR_BANKS.find(b => b.bin === bankBin);
      const finalBankName = selectedBank ? selectedBank.shortName : bankName.trim();
      const userRef = doc(db, "users", currentUser.uid);
      await setDoc(userRef, {
        bankBin: bankBin || "",
        bankName: finalBankName,
        bankAccount: bankAccount.replace(/\s+/g, "").trim(),
        bankHolder: bankHolder.trim().toUpperCase(),
        qrCodeUrl: newQrUrl
      }, { merge: true });
      setBankName(finalBankName);

      setQrCodeUrl(newQrUrl);
      setQrFile(null); // Reset file input
      toast.success("Cập nhật thông tin thanh toán thành công!");

    } catch (error) {
      console.error("Lỗi lưu thông tin:", error);
      toast.error("Có lỗi xảy ra khi lưu thông tin.");
    } finally {
      setLoading(false);
    }
  }

  // Xử lý Xóa thông tin Billing
  const handleDeleteBillingInfo = () => {
    showConfirm({
      title: "Xóa thông tin thanh toán",
      message: "Bạn có chắc chắn muốn xóa toàn bộ thông tin thanh toán (Ngân hàng & QR Code)?",
      confirmText: "Xóa thông tin",
      variant: "danger",
      onConfirm: async () => {
        hideConfirm();
        try {
          setLoading(true);

          const userRef = doc(db, "users", currentUser.uid);
          await setDoc(userRef, {
            bankBin: "",
            bankName: "",
            bankAccount: "",
            bankHolder: "",
            qrCodeUrl: ""
          }, { merge: true });

          setBankBin("");
          setBankName("");
          setBankAccount("");
          setBankHolder("");
          setQrCodeUrl("");
          setQrFile(null);

          toast.success("Đã xóa thông tin thanh toán!");
        } catch (error) {
          console.error("Lỗi xóa:", error);
          toast.error("Có lỗi xảy ra khi xóa.");
        } finally {
          setLoading(false);
        }
      }
    });
  };

  // Mã VietQR mẫu (không kèm số tiền) để người dùng kiểm tra cấu hình
  const dynamicQrPreview = generateVietQrUrl({
    bankBin,
    bankAccount,
    bankHolder,
    addInfo: "InnHand test",
  });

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
    <div className="pb-10">
      <div className="flex items-center gap-3 mb-8">
        <div className="p-3 bg-primary/10 rounded-xl text-primary shadow-sm">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
          </svg>
        </div>
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Thiết lập tài khoản</h2>
          <p className="text-gray-500">Quản lý thông tin cá nhân và cấu hình thanh toán</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* CỘT 1: THÔNG TIN CÁ NHÂN & MẬT KHẨU */}
        <div className="space-y-8">
          {/* Box 1: Profile */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <div className="flex items-center gap-2 mb-6 border-b border-gray-100 pb-3">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
              <h5 className="text-lg font-bold text-gray-800">Thông tin chung</h5>
            </div>
            
            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div className="flex justify-center mb-6">
                 <div className="relative group rounded-full w-24 h-24 bg-slate-200 border-4 border-white shadow-md overflow-hidden flex items-center justify-center">
                    {avatarPreviewUrl ? (
                         <img src={avatarPreviewUrl} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                         <div className="w-full h-full bg-gradient-to-tr from-primary to-primary-light text-white flex items-center justify-center text-3xl font-bold">
                             {displayName ? displayName.charAt(0).toUpperCase() : (currentUser?.email ? currentUser?.email.charAt(0).toUpperCase() : "U")}
                         </div>
                    )}
                    <label className="absolute inset-0 bg-black bg-opacity-50 text-white flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity z-10 w-full h-full hover:bg-opacity-60">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5 mb-1"><path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.774 48.774 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316Z" /><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM18.75 10.5h.008v.008h-.008V10.5Z" /></svg>
                        <span className="text-[10px] font-bold">Đổi ảnh</span>
                        <input type="file" accept="image/*" className="hidden" onChange={(e) => {
                            if (e.target.files[0]) {
                              setAvatarFile(e.target.files[0]);
                            }
                        }} />
                    </label>
                 </div>
              </div>

              <Input label="Email" value={currentUser?.email} disabled className="bg-gray-50 text-gray-500 cursor-not-allowed" />
              <Input label="Tên hiển thị" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Nhập tên..." className="max-w-md" />
              <Button fullWidth disabled={loading}>Lưu Thông Tin</Button>
            </form>
          </div>

          {/* Box 2: Password */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <div className="flex items-center gap-2 mb-6 border-b border-gray-100 pb-3">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
              <h5 className="text-lg font-bold text-gray-800">Đổi mật khẩu</h5>
            </div>
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div>
                <input type="password" ref={passwordRef} className="form-input max-w-md" placeholder="Mật khẩu mới" required />
              </div>
              <div>
                <input type="password" ref={passwordConfirmRef} className="form-input max-w-md" placeholder="Xác nhận mật khẩu" required />
              </div>
              <Button variant="primary" fullWidth disabled={loading}>Cập nhật mật khẩu</Button>
            </form>
          </div>
        </div>

        {/* CỘT 2: CẤU HÌNH THANH TOÁN QR (Chiếm 2 cột) */}
        <div className="lg:col-span-2 space-y-8">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 h-full">
            <div className="flex items-center gap-2 mb-6 border-b border-gray-100 pb-3">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" /></svg>
              <h5 className="text-lg font-bold text-gray-800">Cấu hình Thanh toán & QR Code</h5>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Form Ngân hàng */}
              <div className="space-y-5">
                <h6 className="font-bold text-gray-700 uppercase text-xs tracking-wider border-b pb-1">Thông tin ngân hàng</h6>
                <div className="form-group">
                  <label className="form-label" htmlFor="bank-select">Ngân hàng (chuẩn VietQR)</label>
                  <select
                    id="bank-select"
                    className="form-input max-w-md"
                    value={bankBin}
                    onChange={e => {
                      const bin = e.target.value;
                      setBankBin(bin);
                      const bank = VIETQR_BANKS.find(b => b.bin === bin);
                      if (bank) setBankName(bank.shortName);
                    }}
                  >
                    <option value="">-- Chọn ngân hàng --</option>
                    {VIETQR_BANKS.map(b => (
                      <option key={b.bin} value={b.bin}>{b.shortName} ({b.code}) — {b.name}</option>
                    ))}
                  </select>
                  {!bankBin && bankName && (
                    <p className="text-[11px] text-amber-600 mt-1">Ngân hàng cũ "{bankName}" chưa khớp danh sách VietQR. Hãy chọn lại để bật mã QR động.</p>
                  )}
                </div>
                <Input label="Số tài khoản" value={bankAccount} onChange={e => setBankAccount(e.target.value)} placeholder="VD: 0123xxx..." className="max-w-md" />
                <Input label="Chủ tài khoản" value={bankHolder} onChange={e => setBankHolder(e.target.value.toUpperCase())} placeholder="VD: NGUYEN VAN A" className="max-w-md" />

                {dynamicQrPreview ? (
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center gap-3">
                    <img src={dynamicQrPreview} alt="VietQR mẫu" className="w-20 h-20 object-contain bg-white rounded border" />
                    <p className="text-xs text-emerald-800">
                      <b>VietQR động đã bật.</b> Mỗi hóa đơn sẽ tự sinh mã QR chứa đúng số tiền và nội dung chuyển khoản (VD: <code>P101 T11/2026</code>).
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-gray-500">Chọn ngân hàng và nhập số tài khoản để bật mã VietQR động trên hóa đơn.</p>
                )}
              </div>

              {/* QR Code Upload */}
              <div className="space-y-5">
                <h6 className="font-bold text-gray-700 uppercase text-xs tracking-wider border-b pb-1">Ảnh QR tĩnh (dự phòng)</h6>

                <div className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-gray-300 rounded-lg hover:bg-gray-50 transition bg-gray-50">
                  {qrCodeUrl || qrPreviewUrl ? (
                    <div className="relative group">
                      <img
                        src={qrPreviewUrl || qrCodeUrl}
                        alt="QR Preview"
                        className="w-40 h-40 object-contain mx-auto border bg-white p-2 rounded shadow-sm"
                      />
                      <label className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50 text-white opacity-0 group-hover:opacity-100 cursor-pointer rounded transition font-bold text-sm">
                        Thay đổi ảnh
                        <input type="file" accept="image/*" className="hidden" onChange={(e) => setQrFile(e.target.files[0])} />
                      </label>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center cursor-pointer p-4">
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-10 h-10 text-gray-400 mb-2">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
                      </svg>
                      <span className="text-sm font-medium text-gray-600">Tải lên ảnh QR Code</span>
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => setQrFile(e.target.files[0])} />
                    </label>
                  )}
                </div>

                <p className="text-[11px] text-gray-400 italic text-center mt-2">
                  *Chỉ dùng khi chưa cấu hình VietQR động. Ảnh dung lượng dưới 5MB
                </p>
              </div>
            </div>

            <div className="mt-8 pt-6 flex flex-col sm:flex-row gap-3 justify-center border-t border-gray-100">
              <Button
                onClick={handleUpdateBillingInfo}
                disabled={loading}
              >
                {loading ? "Đang lưu..." : "Lưu Cấu Hình"}
              </Button>

              {(qrCodeUrl || qrFile || bankBin || bankName || bankAccount || bankHolder) && (
                <Button
                  onClick={handleDeleteBillingInfo}
                  disabled={loading}
                  variant="danger"
                >
                  Xóa thông tin
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
      <ConfirmModal {...confirmState} onCancel={hideConfirm} />
    </div>
  );
}

export default Profile;