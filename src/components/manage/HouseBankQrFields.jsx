import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import Input from "../ui/Input";
import { compressImageToBase64 } from "../../utils/imageUtils";
import {
  EMPTY_HOUSE_BILLING_INFO,
  VIETQR_BANKS,
  generateVietQrUrl,
  resolveBankBin,
  searchVietQrBanks,
} from "../../utils/vietqr";

function HouseBankQrFields({ value = EMPTY_HOUSE_BILLING_INFO, onChange, houseName = "" }) {
  const comboboxBtnId = useId();
  const [bankSearch, setBankSearch] = useState("");
  const [isBankOpen, setIsBankOpen] = useState(false);
  const [compressingQr, setCompressingQr] = useState(false);
  const bankDropdownRef = useRef(null);

  const bankName = value?.bankName || "";
  const effectiveBin = value?.bankBin || resolveBankBin("", bankName);
  const bankAccount = value?.bankAccount || "";
  const bankHolder = value?.bankHolder || "";
  const qrCodeUrl = value?.qrCodeUrl || "";

  useEffect(() => {
    function handleClickOutside(e) {
      if (bankDropdownRef.current && !bankDropdownRef.current.contains(e.target)) {
        setIsBankOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedBankObj = useMemo(
    () => VIETQR_BANKS.find((b) => b.bin === effectiveBin) || null,
    [effectiveBin]
  );

  const filteredBanks = useMemo(() => searchVietQrBanks(bankSearch), [bankSearch]);

  const groupedBanks = useMemo(() => {
    const groups = {};
    filteredBanks.forEach((bank) => {
      const g = bank.group || "Khác";
      if (!groups[g]) groups[g] = [];
      groups[g].push(bank);
    });
    return Object.entries(groups);
  }, [filteredBanks]);

  const updateFields = (patch) => {
    onChange?.({
      bankBin: effectiveBin || "",
      bankName,
      bankAccount,
      bankHolder,
      qrCodeUrl,
      ...patch,
    });
  };

  const handleSelectBank = (bank) => {
    if (!bank) {
      updateFields({ bankBin: "", bankName: "" });
    } else {
      updateFields({ bankBin: bank.bin, bankName: bank.shortName });
    }
    setBankSearch("");
    setIsBankOpen(false);
  };

  const handleQrFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (file.size > 5000 * 1024) {
      toast.warning("Ảnh quá lớn. Vui lòng chọn ảnh nhỏ hơn 5MB.");
      return;
    }

    try {
      setCompressingQr(true);
      const compressedDataUrl = await compressImageToBase64(file, 800, 800, 0.8);
      updateFields({ qrCodeUrl: compressedDataUrl });
    } catch (error) {
      console.error("Lỗi xử lý ảnh QR:", error);
      toast.error("Không thể đọc ảnh QR. Vui lòng chọn ảnh khác.");
    } finally {
      setCompressingQr(false);
    }
  };

  const handleClearAll = () => {
    onChange?.({ ...EMPTY_HOUSE_BILLING_INFO });
    setBankSearch("");
    setIsBankOpen(false);
  };

  const hasAnyValue = Boolean(effectiveBin || bankName || bankAccount || bankHolder || qrCodeUrl);

  const dynamicQrPreview = generateVietQrUrl({
    bankBin: effectiveBin,
    bankName,
    bankAccount,
    bankHolder,
    addInfo: houseName ? `${houseName.slice(0, 18)} P101` : "P101 T12/2026",
  });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Cột trái: Ngân hàng VietQR động */}
        <div className="md:col-span-7 space-y-4">
          <div className="form-group mb-0 relative" ref={bankDropdownRef}>
            <label className="form-label" htmlFor={comboboxBtnId}>
              Ngân hàng / Ví nhận tiền
            </label>
            <button
              id={comboboxBtnId}
              type="button"
              aria-haspopup="listbox"
              aria-expanded={isBankOpen}
              onClick={() => setIsBankOpen((prev) => !prev)}
              onKeyDown={(e) => {
                if (e.key === "Escape" && isBankOpen) {
                  e.stopPropagation();
                  setIsBankOpen(false);
                }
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
                <span className="text-slate-400 truncate">
                  -- Chọn hoặc tìm ngân hàng ({VIETQR_BANKS.length} ngân hàng) --
                </span>
              )}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
                className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                  isBankOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              >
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

                <div
                  role="listbox"
                  aria-label="Danh sách ngân hàng Việt Nam"
                  className="max-h-64 overflow-y-auto divide-y divide-slate-100"
                >
                  {effectiveBin && !bankSearch && (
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
                        <div className="px-3.5 py-1.5 bg-slate-50/95 text-[11px] font-bold text-slate-500 sticky top-0">
                          {groupName} ({items.length})
                        </div>
                        {items.map((b) => {
                          const isSelected = b.bin === effectiveBin;
                          return (
                            <button
                              key={b.bin}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => handleSelectBank(b)}
                              className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                isSelected
                                  ? "bg-primary/10 text-primary"
                                  : "hover:bg-slate-50 text-slate-800"
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-bold bg-slate-100 text-slate-700 shrink-0">
                                    {b.code}
                                  </span>
                                  <span className="text-sm font-semibold truncate">
                                    {b.shortName}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-500 truncate mt-0.5">{b.name}</p>
                              </div>
                              {isSelected && (
                                <svg
                                  xmlns="http://www.w3.org/2000/svg"
                                  viewBox="0 0 20 20"
                                  fill="currentColor"
                                  className="w-5 h-5 text-primary shrink-0"
                                  aria-hidden="true"
                                >
                                  <path
                                    fillRule="evenodd"
                                    d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z"
                                    clipRule="evenodd"
                                  />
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

            {!effectiveBin && bankName && (
              <p className="text-xs text-amber-700 mt-1.5">
                Ngân hàng đã lưu &ldquo;{bankName}&rdquo; chưa khớp mã VietQR. Hãy chọn lại trong danh sách để bật QR động.
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Số tài khoản"
              value={bankAccount}
              onChange={(e) => updateFields({ bankAccount: e.target.value })}
              placeholder="VD: 0123456789"
              className="!mb-0"
              inputClassName="tabular-nums font-medium"
            />
            <Input
              label="Chủ tài khoản (không dấu)"
              value={bankHolder}
              onChange={(e) => updateFields({ bankHolder: e.target.value.toUpperCase() })}
              placeholder="VD: NGUYEN VAN A"
              className="!mb-0"
            />
          </div>

          {dynamicQrPreview ? (
            <div className="p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200 flex items-center gap-3.5">
              <img
                src={dynamicQrPreview}
                alt="Mã VietQR xem trước của nhà trọ"
                className="w-20 h-20 object-contain bg-white rounded-lg border border-emerald-100 p-1 shrink-0"
              />
              <div className="text-xs text-emerald-900 leading-relaxed min-w-0">
                <p className="font-bold text-emerald-800 mb-0.5">
                  Đã kích hoạt VietQR động riêng cho nhà trọ này
                </p>
                <p>
                  Phiếu thu xuất ra sẽ tự động điền sẵn số tiền từng phòng và chuyển đúng về{" "}
                  <b>{selectedBankObj?.shortName || bankName}</b> —{" "}
                  <b className="tabular-nums">{bankAccount.replace(/\s+/g, "")}</b>
                  {bankHolder ? ` (${bankHolder.trim()})` : ""}.
                </p>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500 leading-relaxed">
              Chọn ngân hàng và nhập số tài khoản để tự động sinh mã VietQR theo số tiền từng phòng. Nếu bỏ trống, phiếu thu của nhà trọ này sẽ không hiển thị mã QR.
            </p>
          )}
        </div>

        {/* Cột phải: Ảnh QR tĩnh dự phòng */}
        <div className="md:col-span-5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="block text-sm font-semibold text-slate-700">
              Ảnh QR tĩnh dự phòng (tùy chọn)
            </span>
            {qrCodeUrl && (
              <button
                type="button"
                onClick={() => updateFields({ qrCodeUrl: "" })}
                className="text-xs font-semibold text-red-600 hover:text-red-700 hover:underline cursor-pointer"
              >
                Gỡ ảnh QR
              </button>
            )}
          </div>

          <div className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-slate-300 rounded-xl hover:bg-slate-50 transition bg-slate-50/60 min-h-[196px]">
            {compressingQr ? (
              <p className="text-xs font-medium text-slate-500">Đang xử lý ảnh QR...</p>
            ) : qrCodeUrl ? (
              <div className="relative group">
                <img
                  src={qrCodeUrl}
                  alt="Ảnh QR thanh toán tĩnh của nhà trọ"
                  className="w-36 h-36 object-contain mx-auto border border-slate-200 bg-white p-2 rounded-xl shadow-xs"
                />
                <label className="absolute inset-0 flex items-center justify-center bg-slate-900/60 text-white opacity-0 group-hover:opacity-100 focus-within:opacity-100 cursor-pointer rounded-xl transition font-semibold text-xs">
                  Đổi ảnh QR
                  <input
                    type="file"
                    accept="image/*"
                    aria-label="Đổi ảnh QR tĩnh cho nhà trọ"
                    className="sr-only"
                    onChange={handleQrFileChange}
                  />
                </label>
              </div>
            ) : (
              <label className="flex flex-col items-center cursor-pointer p-3 text-center">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                  className="w-9 h-9 text-slate-400 mb-2"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5"
                  />
                </svg>
                <span className="text-sm font-semibold text-slate-700">Tải lên ảnh QR tĩnh</span>
                <span className="text-xs text-slate-500 mt-1">
                  Chỉ dùng khi không chọn ngân hàng VietQR (tối đa 5MB)
                </span>
                <input
                  type="file"
                  accept="image/*"
                  aria-label="Tải lên ảnh QR tĩnh cho nhà trọ"
                  className="sr-only"
                  onChange={handleQrFileChange}
                />
              </label>
            )}
          </div>
        </div>
      </div>

      {hasAnyValue && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleClearAll}
            className="text-xs font-semibold text-red-600 hover:text-red-700 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
          >
            Xóa thông tin ngân hàng & QR của nhà trọ này
          </button>
        </div>
      )}
    </div>
  );
}

export default HouseBankQrFields;
