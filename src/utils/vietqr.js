// Danh sách các ngân hàng phổ biến tại Việt Nam hỗ trợ chuẩn VietQR (Napas247)
export const VIETQR_BANKS = [
  { bin: "970436", code: "VCB", shortName: "Vietcombank", name: "Ngân hàng TMCP Ngoại thương Việt Nam" },
  { bin: "970422", code: "MB", shortName: "MBBank", name: "Ngân hàng TMCP Quân đội" },
  { bin: "970407", code: "TCB", shortName: "Techcombank", name: "Ngân hàng TMCP Kỹ thương Việt Nam" },
  { bin: "970415", code: "ICB", shortName: "VietinBank", name: "Ngân hàng TMCP Công thương Việt Nam" },
  { bin: "970418", code: "BIDV", shortName: "BIDV", name: "Ngân hàng TMCP Đầu tư và Phát triển Việt Nam" },
  { bin: "970405", code: "VBA", shortName: "Agribank", name: "Ngân hàng NN&PTNT Việt Nam" },
  { bin: "970416", code: "ACB", shortName: "ACB", name: "Ngân hàng TMCP Á Châu" },
  { bin: "970432", code: "VPB", shortName: "VPBank", name: "Ngân hàng TMCP Việt Nam Thịnh Vượng" },
  { bin: "970423", code: "TPB", shortName: "TPBank", name: "Ngân hàng TMCP Tiên Phong" },
  { bin: "970403", code: "STB", shortName: "Sacombank", name: "Ngân hàng TMCP Sài Gòn Thương Tín" },
  { bin: "970437", code: "HDB", shortName: "HDBank", name: "Ngân hàng TMCP Phát triển TP.HCM" },
  { bin: "970441", code: "VIB", shortName: "VIB", name: "Ngân hàng TMCP Quốc tế Việt Nam" },
  { bin: "970443", code: "SHB", shortName: "SHB", name: "Ngân hàng TMCP Sài Gòn - Hà Nội" },
  { bin: "970431", code: "EIB", shortName: "Eximbank", name: "Ngân hàng TMCP Xuất Nhập khẩu Việt Nam" },
  { bin: "970426", code: "MSB", shortName: "MSB", name: "Ngân hàng TMCP Hàng Hải Việt Nam" },
  { bin: "970448", code: "OCB", shortName: "OCB", name: "Ngân hàng TMCP Phương Đông" },
  { bin: "970449", code: "LPB", shortName: "LPBank", name: "Ngân hàng TMCP Lộc Phát Việt Nam" },
  { bin: "970440", code: "SEAB", shortName: "SeABank", name: "Ngân hàng TMCP Đông Nam Á" },
  { bin: "970425", code: "ABB", shortName: "ABBank", name: "Ngân hàng TMCP An Bình" },
  { bin: "970409", code: "BAB", shortName: "Bac A Bank", name: "Ngân hàng TMCP Bắc Á" },
  { bin: "970428", code: "NAB", shortName: "Nam A Bank", name: "Ngân hàng TMCP Nam Á" },
  { bin: "970430", code: "PGB", shortName: "PGBank", name: "Ngân hàng TMCP Thịnh vượng và Phát triển" },
  { bin: "970433", code: "VIETBANK", shortName: "VietBank", name: "Ngân hàng TMCP Việt Nam Thương Tín" },
  { bin: "970438", code: "BVB", shortName: "BaoViet Bank", name: "Ngân hàng TMCP Bảo Việt" },
  { bin: "546034", code: "CAKE", shortName: "CAKE by VPBank", name: "Ngân hàng số CAKE by VPBank" },
  { bin: "963388", code: "TIMO", shortName: "Timo", name: "Ngân hàng số Timo by Ban Viet Bank" },
];

/**
 * Tìm mã BIN ngân hàng từ bankBin đã lưu hoặc dò theo tên ngân hàng (tương thích dữ liệu cũ).
 */
export const resolveBankBin = (bankBin, bankName) => {
  if (bankBin && String(bankBin).trim()) {
    return String(bankBin).trim();
  }
  if (!bankName || !String(bankName).trim()) {
    return "";
  }
  const normalized = String(bankName).trim().toLowerCase();
  const found = VIETQR_BANKS.find(
    (b) =>
      b.bin === normalized ||
      b.code.toLowerCase() === normalized ||
      b.shortName.toLowerCase() === normalized ||
      normalized.includes(b.shortName.toLowerCase()) ||
      normalized.includes(b.code.toLowerCase())
  );
  return found ? found.bin : "";
};

/**
 * Sinh URL ảnh mã VietQR động chuẩn Napas247.
 * Trả về chuỗi rỗng nếu thiếu mã ngân hàng (BIN) hoặc số tài khoản.
 */
export const generateVietQrUrl = ({
  bankBin,
  bankName,
  bankAccount,
  bankHolder,
  amount,
  addInfo,
  template = "compact2",
}) => {
  const bin = resolveBankBin(bankBin, bankName);
  const cleanAccount = String(bankAccount || "").replace(/\s+/g, "").trim();

  if (!bin || !cleanAccount) {
    return "";
  }

  const baseUrl = `https://img.vietqr.io/image/${encodeURIComponent(bin)}-${encodeURIComponent(cleanAccount)}-${template}.png`;
  const params = new URLSearchParams();

  const numericAmount = Number(amount);
  if (!isNaN(numericAmount) && numericAmount > 0) {
    params.set("amount", String(Math.round(numericAmount)));
  }

  if (addInfo && String(addInfo).trim()) {
    params.set("addInfo", String(addInfo).trim());
  }

  if (bankHolder && String(bankHolder).trim()) {
    params.set("accountName", String(bankHolder).trim().toUpperCase());
  }

  const queryString = params.toString();
  return queryString ? `${baseUrl}?${queryString}` : baseUrl;
};

/**
 * Chuẩn hóa số điện thoại để tạo link Zalo (https://zalo.me/...)
 */
export const getZaloLink = (phone) => {
  if (!phone) return "";
  let digits = String(phone).replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("84") && digits.length >= 11) {
    digits = "0" + digits.slice(2);
  }
  return `https://zalo.me/${digits}`;
};
