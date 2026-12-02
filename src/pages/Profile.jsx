import React, { useState, useRef, useEffect, useMemo } from "react";
import { useAuth } from "../context/AuthContext";
import { db } from "../firebaseConfig";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { toast } from "react-toastify";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import ConfirmModal from "../components/ui/ConfirmModal";
import { useConfirm } from "../hooks/useConfirm";
import { VIETQR_BANKS, resolveBankBin, generateVietQrUrl, searchVietQrBanks } from "../utils/vietqr";

const compressImageToBase64 = (file, maxWidth = 800, maxHeight = 800, quality = 0.7) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement("canvas");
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
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = (error) => reject(error);
    };
    reader.onerror = (error) => reject(error);
  });
};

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

  // Searchable Bank Combobox State
  const [bankSearch, setBankSearch] = useState("");
  const [isBankOpen, setIsBankOpen] = useState(false);
  const bankDropdownRef = useRef(null);

  // Password State
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    function handleClickOutside(e) {
      if (bankDropdownRef.current && !bankDropdownRef.current.contains(e.target)) {
        setIsBankOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!avatarFile) return;
    const objectUrl = URL.createObjectURL(avatarFile);
    setAvatarPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [avatarFile]);

  useEffect(() => {
    if (!qrFile) {
      setQrPreviewUrl("");
      return;
    }
    const objectUrl = URL.createObjectURL(qrFile);
    setQrPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [qrFile]);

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

  const selectedBankObj = useMemo(
    () => VIETQR_BANKS.find((b) => b.bin === bankBin) || null,
    [bankBin]
  );

  const filteredBanks = useMemo(
    () => searchVietQrBanks(bankSearch),
    [bankSearch]
  );

  const groupedBanks = useMemo(() => {
    const groups = {};
    filteredBanks.forEach((bank) => {
      const g = bank.group || "Khác";
      if (!groups[g]) groups[g] = [];
      groups[g].push(bank);
    });
    return Object.entries(groups);
  }, [filteredBanks]);

  const handleSelectBank = (bank) => {
    if (!bank) {
      setBankBin("");
      setBankName("");
    } else {
      setBankBin(bank.bin);
      setBankName(bank.shortName);
    }
    setBankSearch("");
    setIsBankOpen(false);
  };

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

  const handleUpdateBillingInfo = async () => {
    try {
      setLoading(true);
      let newQrUrl = qrCodeUrl;

      if (qrFile) {
        if (qrFile.size > 5000 * 1024) {
          toast.warning("Ảnh quá lớn. Vui lòng chọn ảnh nhỏ hơn 5MB.");
          setLoading(false);
          return;
        }
        newQrUrl = await compressImageToBase64(qrFile, 800, 800, 0.8);
      }

      const selectedBank = VIETQR_BANKS.find((b) => b.bin === bankBin);
      const finalBankName = selectedBank ? selectedBank.shortName : bankName.trim();
      const userRef = doc(db, "users", currentUser.uid);
      await setDoc(
        userRef,
        {
          bankBin: bankBin || "",
          bankName: finalBankName,
          bankAccount: bankAccount.replace(/\s+/g, "").trim(),
          bankHolder: bankHolder.trim().toUpperCase(),
          qrCodeUrl: newQrUrl,
        },
        { merge: true }
      );
      setBankName(finalBankName);
      setQrCodeUrl(newQrUrl);
      setQrFile(null);
      toast.success("Đã lưu cấu hình thanh toán!");
    } catch (error) {
      console.error("Lỗi lưu thông tin:", error);
      toast.error("Có lỗi xảy ra khi lưu thông tin.");
    } finally {
      setLoading(false);
    }
  };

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
          await setDoc(
            userRef,
            {
              bankBin: "",
              bankName: "",
              bankAccount: "",
              bankHolder: "",
              qrCodeUrl: "",
            },
            { merge: true }
          );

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
      },
    });
  };

  const dynamicQrPreview = generateVietQrUrl({
    bankBin,
    bankAccount,
    bankHolder,
    addInfo: "InnHand test",
  });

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
        <p className="text-sm text-slate-600 mt-1">Quản lý hồ sơ cá nhân và tài khoản ngân hàng nhận tiền phòng</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* CỘT 1: THÔNG TIN CÁ NHÂN & MẬT KHẨU */}
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl shadow-xs border border-slate-200">
            <h2 className="text-base font-bold text-slate-900 mb-5 pb-3 border-b border-slate-100">
              Hồ sơ cá nhân
            </h2>

            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div className="flex justify-center mb-5">
                <div className="relative group rounded-full w-24 h-24 bg-slate-200 border-4 border-white shadow-sm overflow-hidden flex items-center justify-center">
                  {avatarPreviewUrl ? (
                    <img src={avatarPreviewUrl} alt="Ảnh đại diện tài khoản" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-primary text-white flex items-center justify-center text-3xl font-bold">
                      {displayName ? displayName.charAt(0).toUpperCase() : currentUser?.email ? currentUser.email.charAt(0).toUpperCase() : "U"}
                    </div>
                  )}
                  <label className="absolute inset-0 bg-slate-900/60 text-white flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 focus-within:opacity-100 cursor-pointer transition-opacity z-10 w-full h-full">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5 mb-1" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.774 48.774 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316Z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM18.75 10.5h.008v.008h-.008V10.5Z" />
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

        {/* CỘT 2: CẤU HÌNH THANH TOÁN QR */}
        <div className="lg:col-span-2">
          <div className="bg-white p-6 rounded-2xl shadow-xs border border-slate-200 h-full flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-6 pb-3 border-b border-slate-100">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Tài khoản nhận tiền & Mã VietQR động</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Hỗ trợ {VIETQR_BANKS.length} ngân hàng và ví điện tử chuẩn Napas247 tại Việt Nam
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Form Ngân hàng */}
                <div className="space-y-4">
                  <div className="form-group relative" ref={bankDropdownRef}>
                    <label className="form-label" htmlFor="bank-combobox-btn">
                      Ngân hàng / Ví nhận tiền
                    </label>
                    <button
                      id="bank-combobox-btn"
                      type="button"
                      aria-haspopup="listbox"
                      aria-expanded={isBankOpen}
                      onClick={() => setIsBankOpen((prev) => !prev)}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") setIsBankOpen(false);
                      }}
                      className="form-input flex items-center justify-between text-left gap-2 cursor-pointer"
                    >
                      {selectedBankObj ? (
                        <span className="flex items-center gap-2 min-w-0">
                          <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-md text-xs font-bold bg-primary/10 text-primary shrink-0">
                            {selectedBankObj.code}
                          </span>
                          <span className="font-semibold text-slate-900 truncate">
                            {selectedBankObj.shortName}
                          </span>
                          <span className="text-xs text-slate-500 truncate hidden sm:inline">
                            — {selectedBankObj.name}
                          </span>
                        </span>
                      ) : (
                        <span className="text-slate-400">-- Chọn hoặc tìm ngân hàng ({VIETQR_BANKS.length} ngân hàng) --</span>
                      )}
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${isBankOpen ? "rotate-180" : ""}`} aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
                      </svg>
                    </button>

                    {isBankOpen && (
                      <div
                        className="absolute z-40 mt-1.5 w-full bg-white rounded-xl shadow-xl border border-slate-200 overflow-hidden animate-fade-in"
                        onKeyDown={(e) => {
                          if (e.key === "Escape") {
                            e.stopPropagation();
                            setIsBankOpen(false);
                          }
                        }}
                      >
                        <div className="p-2.5 border-b border-slate-100 bg-slate-50">
                          <input
                            type="search"
                            autoFocus
                            value={bankSearch}
                            onChange={(e) => setBankSearch(e.target.value)}
                            placeholder="Tìm tên ngân hàng, mã (VD: VCB, MB, Bản Việt, Vikki, MoMo)..."
                            aria-label="Tìm kiếm ngân hàng"
                            className="w-full min-h-[40px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-light/25 focus:border-primary-light"
                          />
                        </div>

                        <div role="listbox" aria-label="Danh sách ngân hàng Việt Nam" className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                          {bankBin && !bankSearch && (
                            <button
                              type="button"
                              onClick={() => handleSelectBank(null)}
                              className="w-full px-3.5 py-2.5 text-left text-xs font-medium text-slate-500 hover:bg-slate-50 cursor-pointer"
                            >
                              Bỏ chọn ngân hàng
                            </button>
                          )}

                          {groupedBanks.length === 0 ? (
                            <div className="px-4 py-6 text-center text-sm text-slate-500">
                              Không tìm thấy ngân hàng phù hợp với &ldquo;{bankSearch}&rdquo;.
                            </div>
                          ) : (
                            groupedBanks.map(([groupName, items]) => (
                              <div key={groupName}>
                                <div className="px-3.5 py-1.5 bg-slate-50/90 text-[11px] font-bold text-slate-500 sticky top-0">
                                  {groupName} ({items.length})
                                </div>
                                {items.map((b) => {
                                  const isSelected = b.bin === bankBin;
                                  return (
                                    <button
                                      key={b.bin}
                                      type="button"
                                      role="option"
                                      aria-selected={isSelected}
                                      onClick={() => handleSelectBank(b)}
                                      className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                        isSelected ? "bg-primary/10 text-primary" : "hover:bg-slate-50 text-slate-800"
                                      }`}
                                    >
                                      <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-2">
                                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-bold bg-slate-100 text-slate-700 shrink-0">
                                            {b.code}
                                          </span>
                                          <span className="text-sm font-semibold truncate">{b.shortName}</span>
                                        </div>
                                        <p className="text-xs text-slate-500 truncate mt-0.5">{b.name}</p>
                                      </div>
                                      {isSelected && (
                                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5 text-primary shrink-0" aria-hidden="true">
                                          <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z" clipRule="evenodd" />
                                        </svg>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    )}

                    {!bankBin && bankName && (
                      <p className="text-xs text-amber-700 mt-1.5">
                        Ngân hàng đã lưu &ldquo;{bankName}&rdquo; chưa khớp mã VietQR. Hãy chọn lại trong danh sách để bật QR động.
                      </p>
                    )}
                  </div>

                  <Input
                    label="Số tài khoản"
                    value={bankAccount}
                    onChange={(e) => setBankAccount(e.target.value)}
                    placeholder="VD: 0123456789"
                    inputClassName="tabular-nums font-medium"
                  />
                  <Input
                    label="Chủ tài khoản (không dấu)"
                    value={bankHolder}
                    onChange={(e) => setBankHolder(e.target.value.toUpperCase())}
                    placeholder="VD: NGUYEN VAN A"
                  />

                  {dynamicQrPreview ? (
                    <div className="p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200 flex items-center gap-3.5">
                      <img
                        src={dynamicQrPreview}
                        alt="Mã VietQR xem trước"
                        className="w-20 h-20 object-contain bg-white rounded-lg border border-emerald-100 p-1 shrink-0"
                      />
                      <div className="text-xs text-emerald-900 leading-relaxed">
                        <p className="font-bold text-emerald-800 mb-0.5">Đã kích hoạt VietQR động</p>
                        <p>
                          Mỗi phiếu thu sẽ tự động nhúng đúng số tiền phòng và nội dung chuyển khoản (VD: <code className="font-mono bg-white px-1 py-0.5 rounded border border-emerald-200">P101 T11/2026</code>).
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Chọn ngân hàng và nhập số tài khoản để hệ thống tự sinh mã VietQR theo số tiền từng phòng.
                    </p>
                  )}
                </div>

                {/* QR Code Upload dự phòng */}
                <div className="space-y-3">
                  <span className="block text-sm font-semibold text-slate-700">
                    Ảnh QR tĩnh dự phòng (tùy chọn)
                  </span>

                  <div className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-300 rounded-xl hover:bg-slate-50 transition bg-slate-50/60 min-h-[210px]">
                    {qrCodeUrl || qrPreviewUrl ? (
                      <div className="relative group">
                        <img
                          src={qrPreviewUrl || qrCodeUrl}
                          alt="Ảnh QR thanh toán tĩnh"
                          className="w-40 h-40 object-contain mx-auto border border-slate-200 bg-white p-2 rounded-xl shadow-xs"
                        />
                        <label className="absolute inset-0 flex items-center justify-center bg-slate-900/60 text-white opacity-0 group-hover:opacity-100 focus-within:opacity-100 cursor-pointer rounded-xl transition font-semibold text-sm">
                          Đổi ảnh QR
                          <input
                            type="file"
                            accept="image/*"
                            aria-label="Đổi ảnh QR tĩnh"
                            className="sr-only"
                            onChange={(e) => e.target.files[0] && setQrFile(e.target.files[0])}
                          />
                        </label>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center cursor-pointer p-4 text-center">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-10 h-10 text-slate-400 mb-2" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
                        </svg>
                        <span className="text-sm font-semibold text-slate-700">Tải lên ảnh QR tĩnh</span>
                        <span className="text-xs text-slate-500 mt-1">Chỉ dùng khi bạn không chọn ngân hàng VietQR (tối đa 5MB)</span>
                        <input
                          type="file"
                          accept="image/*"
                          aria-label="Tải lên ảnh QR tĩnh"
                          className="sr-only"
                          onChange={(e) => e.target.files[0] && setQrFile(e.target.files[0])}
                        />
                      </label>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-5 flex flex-col sm:flex-row gap-3 justify-end border-t border-slate-100">
              {(qrCodeUrl || qrFile || bankBin || bankName || bankAccount || bankHolder) && (
                <Button onClick={handleDeleteBillingInfo} disabled={loading} variant="danger">
                  Xóa thông tin thanh toán
                </Button>
              )}
              <Button onClick={handleUpdateBillingInfo} disabled={loading}>
                {loading ? "Đang lưu..." : "Lưu cấu hình thanh toán"}
              </Button>
            </div>
          </div>
        </div>
      </div>
      <ConfirmModal {...confirmState} onCancel={hideConfirm} />
    </div>
  );
}

export default Profile;
