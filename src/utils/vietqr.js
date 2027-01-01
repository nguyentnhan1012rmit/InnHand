// Danh sách đầy đủ các ngân hàng & ngân hàng số tại Việt Nam hỗ trợ chuẩn VietQR (Napas247) — Cập nhật theo NHNN & VietQR mới nhất
export const VIETQR_BANKS = [
  // Ngân hàng TMCP lớn & phổ biến nhất
  { bin: "970436", code: "VCB", shortName: "Vietcombank", name: "Ngân hàng TMCP Ngoại thương Việt Nam", group: "Ngân hàng phổ biến", aliases: ["ngoai thuong"] },
  { bin: "970422", code: "MB", shortName: "MBBank", name: "Ngân hàng TMCP Quân đội", group: "Ngân hàng phổ biến", aliases: ["quan doi", "mb bank"] },
  { bin: "970407", code: "TCB", shortName: "Techcombank", name: "Ngân hàng TMCP Kỹ thương Việt Nam", group: "Ngân hàng phổ biến", aliases: ["ky thuong"] },
  { bin: "970415", code: "ICB", shortName: "VietinBank", name: "Ngân hàng TMCP Công thương Việt Nam", group: "Ngân hàng phổ biến", aliases: ["ctg", "cong thuong"] },
  { bin: "970418", code: "BIDV", shortName: "BIDV", name: "Ngân hàng TMCP Đầu tư và Phát triển Việt Nam", group: "Ngân hàng phổ biến", aliases: ["dau tu va phat trien"] },
  { bin: "970405", code: "VBA", shortName: "Agribank", name: "Ngân hàng Nông nghiệp và Phát triển Nông thôn Việt Nam", group: "Ngân hàng phổ biến", aliases: ["nong nghiep", "nn&ptnt"] },
  { bin: "970416", code: "ACB", shortName: "ACB", name: "Ngân hàng TMCP Á Châu", group: "Ngân hàng phổ biến", aliases: ["a chau"] },
  { bin: "970432", code: "VPB", shortName: "VPBank", name: "Ngân hàng TMCP Việt Nam Thịnh Vượng", group: "Ngân hàng phổ biến", aliases: ["viet nam thinh vuong"] },
  { bin: "970423", code: "TPB", shortName: "TPBank", name: "Ngân hàng TMCP Tiên Phong", group: "Ngân hàng phổ biến", aliases: ["tien phong"] },
  { bin: "970403", code: "STB", shortName: "Sacombank", name: "Ngân hàng TMCP Sài Gòn Tài Lộc", group: "Ngân hàng phổ biến", aliases: ["sai gon tai loc", "sai gon thuong tin", "sgtt"] },
  { bin: "970437", code: "HDB", shortName: "HDBank", name: "Ngân hàng TMCP Phát triển Thành phố Hồ Chí Minh", group: "Ngân hàng phổ biến", aliases: ["hd bank", "phat trien tphcm"] },
  { bin: "970441", code: "VIB", shortName: "VIB", name: "Ngân hàng TMCP Quốc tế Việt Nam", group: "Ngân hàng phổ biến", aliases: ["quoc te"] },
  { bin: "970443", code: "SHB", shortName: "SHB", name: "Ngân hàng TMCP Sài Gòn - Hà Nội", group: "Ngân hàng phổ biến", aliases: ["sai gon ha noi"] },
  { bin: "970426", code: "MSB", shortName: "MSB", name: "Ngân hàng TMCP Hàng Hải Việt Nam", group: "Ngân hàng phổ biến", aliases: ["maritimebank", "hang hai"] },
  { bin: "970448", code: "OCB", shortName: "OCB", name: "Ngân hàng TMCP Phương Đông", group: "Ngân hàng phổ biến", aliases: ["phuong dong"] },
  { bin: "970449", code: "LPB", shortName: "LPBank", name: "Ngân hàng TMCP Lộc Phát Việt Nam", group: "Ngân hàng phổ biến", aliases: ["loc phat", "lienvietpostbank", "lien viet", "buu dien lien viet"] },
  { bin: "970440", code: "SEAB", shortName: "SeABank", name: "Ngân hàng TMCP Đông Nam Á", group: "Ngân hàng phổ biến", aliases: ["dong nam a"] },
  { bin: "970431", code: "EIB", shortName: "Eximbank", name: "Ngân hàng TMCP Xuất Nhập khẩu Việt Nam", group: "Ngân hàng phổ biến", aliases: ["xuat nhap khau"] },

  // Ngân hàng TMCP & Ngân hàng thương mại trong nước khác (đã cập nhật đầy đủ tên mới sau đổi tên / chuyển giao)
  { bin: "970454", code: "VCCB", shortName: "BVBank", name: "Ngân hàng TMCP Bản Việt", group: "Ngân hàng trong nước", aliases: ["ban viet", "vietcapitalbank", "viet capital", "vcab"] },
  { bin: "970428", code: "NAB", shortName: "Nam A Bank", name: "Ngân hàng TMCP Nam Á", group: "Ngân hàng trong nước", aliases: ["namabank", "nam a"] },
  { bin: "970425", code: "ABB", shortName: "ABBank", name: "Ngân hàng TMCP An Bình", group: "Ngân hàng trong nước", aliases: ["an binh", "abbank"] },
  { bin: "970409", code: "BAB", shortName: "Bac A Bank", name: "Ngân hàng TMCP Bắc Á", group: "Ngân hàng trong nước", aliases: ["bacabank", "bac a"] },
  { bin: "970412", code: "PVCB", shortName: "PVcomBank", name: "Ngân hàng TMCP Đại Chúng Việt Nam", group: "Ngân hàng trong nước", aliases: ["dai chung"] },
  { bin: "970429", code: "SCB", shortName: "SCB", name: "Ngân hàng TMCP Sài Gòn", group: "Ngân hàng trong nước", aliases: ["tmcp sai gon"] },
  { bin: "970419", code: "NCB", shortName: "NCB", name: "Ngân hàng TMCP Quốc Dân", group: "Ngân hàng trong nước", aliases: ["quoc dan", "navibank"] },
  { bin: "970452", code: "KLB", shortName: "KienlongBank", name: "Ngân hàng TMCP Kiên Long", group: "Ngân hàng trong nước", aliases: ["kien long"] },
  { bin: "970427", code: "VAB", shortName: "VietABank", name: "Ngân hàng TMCP Việt Á", group: "Ngân hàng trong nước", aliases: ["viet a", "viet a bank"] },
  { bin: "970433", code: "VIETBANK", shortName: "Vietbank", name: "Ngân hàng TMCP Việt Nam Thương Tín", group: "Ngân hàng trong nước", aliases: ["viet nam thuong tin", "viet bank"] },
  { bin: "970430", code: "PGB", shortName: "PGBank", name: "Ngân hàng TMCP Thịnh vượng và Phát triển", group: "Ngân hàng trong nước", aliases: ["thinh vuong va phat trien", "petrolimex", "xang dau petrolimex", "pg bank"] },
  { bin: "970438", code: "BVB", shortName: "BaoViet Bank", name: "Ngân hàng TMCP Bảo Việt", group: "Ngân hàng trong nước", aliases: ["baovietbank", "bao viet"] },
  { bin: "970400", code: "SGICB", shortName: "SaigonBank", name: "Ngân hàng TMCP Sài Gòn Công Thương", group: "Ngân hàng trong nước", aliases: ["sai gon cong thuong", "sgb"] },
  { bin: "970406", code: "VIKKI", shortName: "Vikki Bank", name: "Ngân hàng TNHH MTV Số Vikki", group: "Ngân hàng trong nước", aliases: ["vikki", "ngan hang so vikki", "donga", "dong a", "dongabank", "dab"] },
  { bin: "970414", code: "MBV", shortName: "MBV", name: "Ngân hàng TNHH MTV Việt Nam Hiện Đại", group: "Ngân hàng trong nước", aliases: ["viet nam hien dai", "modern bank", "oceanbank", "ocean bank", "dai duong", "ojb"] },
  { bin: "970444", code: "CBB", shortName: "VCBNeo", name: "Ngân hàng Thương mại TNHH MTV Ngoại thương Công nghệ số", group: "Ngân hàng trong nước", aliases: ["ngoai thuong cong nghe so", "vietcombank neo", "vcb neo", "cbbank", "cb bank", "xay dung"] },
  { bin: "970408", code: "GPB", shortName: "GPBank", name: "Ngân hàng Thương mại TNHH MTV Kỷ Nguyên Thịnh Vượng", group: "Ngân hàng trong nước", aliases: ["ky nguyen thinh vuong", "dau khi toan cau", "global petro"] },
  { bin: "970446", code: "COOPBANK", shortName: "Co-opBank", name: "Ngân hàng Hợp tác xã Việt Nam", group: "Ngân hàng trong nước", aliases: ["hop tac xa", "coop bank"] },
  { bin: "970421", code: "VRB", shortName: "VRB", name: "Ngân hàng Liên doanh Việt - Nga", group: "Ngân hàng trong nước", aliases: ["viet nga"] },
  { bin: "970434", code: "IVB", shortName: "Indovina Bank", name: "Ngân hàng TNHH Indovina", group: "Ngân hàng trong nước", aliases: ["indovinabank"] },
  { bin: "999888", code: "VBSP", shortName: "VBSP", name: "Ngân hàng Chính sách Xã hội Việt Nam", group: "Ngân hàng trong nước", aliases: ["chinh sach xa hoi"] },

  // Ngân hàng số & Ví điện tử hỗ trợ VietQR
  { bin: "546034", code: "CAKE", shortName: "CAKE by VPBank", name: "Ngân hàng số CAKE by VPBank", group: "Ngân hàng số & Ví VietQR", aliases: ["cake"] },
  { bin: "546035", code: "UBANK", shortName: "Ubank by VPBank", name: "Ngân hàng số Ubank by VPBank", group: "Ngân hàng số & Ví VietQR", aliases: ["ubank"] },
  { bin: "963388", code: "TIMO", shortName: "Timo", name: "Ngân hàng số Timo by BVBank", group: "Ngân hàng số & Ví VietQR", aliases: ["timo by bvbank", "timo by ban viet"] },
  { bin: "963326", code: "TNEX", shortName: "TNEX", name: "Ngân hàng số TNEX by MSB", group: "Ngân hàng số & Ví VietQR", aliases: ["tnex by msb"] },
  { bin: "971133", code: "PVDB", shortName: "PVcomBank Pay", name: "Ngân hàng số PVcomBank Pay", group: "Ngân hàng số & Ví VietQR", aliases: ["pvcombank pay"] },
  { bin: "971005", code: "VTLMONEY", shortName: "Viettel Money", name: "Tổng Công ty Dịch vụ số Viettel (Viettel Money)", group: "Ngân hàng số & Ví VietQR", aliases: ["viettelmoney", "viettelpay"] },
  { bin: "971011", code: "VNPTMONEY", shortName: "VNPT Money", name: "Trung tâm Dịch vụ tài chính số VNPT (VNPT Money)", group: "Ngân hàng số & Ví VietQR", aliases: ["vnptmoney", "vnpt pay"] },
  { bin: "971032", code: "MVAS", shortName: "MobiFone Money", name: "Trung tâm Dịch vụ số MobiFone (MobiFone Money)", group: "Ngân hàng số & Ví VietQR", aliases: ["mvas", "mobifone", "mobifone pay"] },
  { bin: "971025", code: "MOMO", shortName: "MoMo", name: "Ví điện tử MoMo", group: "Ngân hàng số & Ví VietQR", aliases: ["vi momo"] },
  { bin: "971101", code: "ZALOPAY", shortName: "Zalopay", name: "Ví điện tử Zalopay", group: "Ngân hàng số & Ví VietQR", aliases: ["vi zalopay", "zalo pay"] },
  { bin: "971022", code: "BAOKIM", shortName: "Bảo Kim", name: "Ví điện tử Bảo Kim (ViCasso)", group: "Ngân hàng số & Ví VietQR", aliases: ["baokim", "vicasso", "vi casso", "casso"] },

  // Ngân hàng Quốc tế, Chi nhánh nước ngoài & Công ty Tài chính tại Việt Nam
  { bin: "970424", code: "SHBVN", shortName: "Shinhan Bank", name: "Ngân hàng TNHH MTV Shinhan Việt Nam", group: "Ngân hàng Quốc tế", aliases: ["shinhanbank"] },
  { bin: "970457", code: "WVN", shortName: "Woori Bank", name: "Ngân hàng TNHH MTV Woori Việt Nam", group: "Ngân hàng Quốc tế", aliases: ["woori"] },
  { bin: "970439", code: "PBVN", shortName: "Public Bank", name: "Ngân hàng TNHH MTV Public Việt Nam", group: "Ngân hàng Quốc tế", aliases: ["publicbank"] },
  { bin: "970442", code: "HLBVN", shortName: "Hong Leong Bank", name: "Ngân hàng TNHH MTV Hong Leong Việt Nam", group: "Ngân hàng Quốc tế", aliases: ["hongleong"] },
  { bin: "970458", code: "UOB", shortName: "UOB", name: "Ngân hàng TNHH MTV United Overseas (Việt Nam)", group: "Ngân hàng Quốc tế", aliases: ["united overseas"] },
  { bin: "970410", code: "SCVN", shortName: "Standard Chartered", name: "Ngân hàng TNHH MTV Standard Chartered Việt Nam", group: "Ngân hàng Quốc tế", aliases: ["standardchartered"] },
  { bin: "458761", code: "HSBC", shortName: "HSBC", name: "Ngân hàng TNHH MTV HSBC (Việt Nam)", group: "Ngân hàng Quốc tế", aliases: ["hsbc viet nam"] },
  { bin: "422589", code: "CIMB", shortName: "CIMB", name: "Ngân hàng TNHH MTV CIMB Việt Nam", group: "Ngân hàng Quốc tế", aliases: ["cimb viet nam"] },
  { bin: "533948", code: "CITIBANK", shortName: "Citibank", name: "Ngân hàng Citibank, N.A. - Chi nhánh Việt Nam", group: "Ngân hàng Quốc tế", aliases: ["citi"] },
  { bin: "796500", code: "DBS", shortName: "DBS Bank", name: "Ngân hàng DBS Bank Ltd - Chi nhánh TP.HCM", group: "Ngân hàng Quốc tế", aliases: ["dbsbank"] },
  { bin: "668888", code: "KBANK", shortName: "KBank", name: "Ngân hàng Đại chúng TNHH Kasikornbank", group: "Ngân hàng Quốc tế", aliases: ["kasikornbank"] },
  { bin: "970462", code: "KBHN", shortName: "Kookmin Bank HN", name: "Ngân hàng Kookmin - Chi nhánh Hà Nội", group: "Ngân hàng Quốc tế", aliases: ["kookminhn"] },
  { bin: "970463", code: "KBHCM", shortName: "Kookmin Bank HCM", name: "Ngân hàng Kookmin - Chi nhánh TP.HCM", group: "Ngân hàng Quốc tế", aliases: ["kookminhcm"] },
  { bin: "970466", code: "KEBHANAHCM", shortName: "KEB Hana HCM", name: "Ngân hàng KEB Hana - Chi nhánh TP.HCM", group: "Ngân hàng Quốc tế", aliases: ["keb hana"] },
  { bin: "970467", code: "KEBHANAHN", shortName: "KEB Hana HN", name: "Ngân hàng KEB Hana - Chi nhánh Hà Nội", group: "Ngân hàng Quốc tế", aliases: ["keb hana ha noi"] },
  { bin: "970455", code: "IBKHN", shortName: "IBK Hà Nội", name: "Ngân hàng Công nghiệp Hàn Quốc - CN Hà Nội", group: "Ngân hàng Quốc tế", aliases: ["ibk - hn", "cong nghiep han quoc"] },
  { bin: "970456", code: "IBKHCM", shortName: "IBK TP.HCM", name: "Ngân hàng Công nghiệp Hàn Quốc - CN TP.HCM", group: "Ngân hàng Quốc tế", aliases: ["ibk - hcm"] },
  { bin: "801011", code: "NHBHN", shortName: "Nonghyup Bank", name: "Ngân hàng Nonghyup - Chi nhánh Hà Nội", group: "Ngân hàng Quốc tế", aliases: ["nhb hn", "nonghyup"] },
  { bin: "963668", code: "BNPHN", shortName: "BNP Paribas HN", name: "Ngân hàng BNP Paribas - Chi nhánh Hà Nội", group: "Ngân hàng Quốc tế", aliases: ["bnp hn", "bnp paribas"] },
  { bin: "963666", code: "BNPHCM", shortName: "BNP Paribas HCM", name: "Ngân hàng BNP Paribas - Chi nhánh TP.HCM", group: "Ngân hàng Quốc tế", aliases: ["bnp hcm", "bnp paribas hcm"] },
  { bin: "970465", code: "BSP", shortName: "SinoPac", name: "Ngân hàng SinoPac - Chi nhánh TP.HCM", group: "Ngân hàng Quốc tế", aliases: ["bank sinopac"] },
  { bin: "168999", code: "CUBHCM", shortName: "Cathay United", name: "Ngân hàng Cathay United - Chi nhánh TP.HCM", group: "Ngân hàng Quốc tế", aliases: ["cathay"] },
  { bin: "963686", code: "ESUN", shortName: "E.SUN Bank", name: "Ngân hàng TM TNHH E.SUN - Chi nhánh Đồng Nai", group: "Ngân hàng Quốc tế", aliases: ["esunbank"] },
  { bin: "963669", code: "ICBC", shortName: "ICBC", name: "Ngân hàng Công thương Trung Quốc - CN Hà Nội", group: "Ngân hàng Quốc tế", aliases: [] },
  { bin: "963688", code: "BOCHK", shortName: "Bank of China (HK)", name: "Ngân hàng Bank of China (HK) - CN TP.HCM", group: "Ngân hàng Quốc tế", aliases: [] },
  { bin: "555666", code: "BIDC", shortName: "BIDC", name: "Ngân hàng Đầu tư và Phát triển Campuchia", group: "Ngân hàng Quốc tế", aliases: [] },
  { bin: "977777", code: "MAFC", shortName: "Mirae Asset (MAFC)", name: "Công ty Tài chính TNHH MTV Mirae Asset (Việt Nam)", group: "Ngân hàng Quốc tế", aliases: ["mirae asset", "mafc"] },
];

/**
 * Bỏ dấu tiếng Việt và chuẩn hóa chuỗi để tìm kiếm ngân hàng chính xác.
 */
export const normalizeVietnamese = (str) => {
  if (!str) return "";
  return String(str)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
};

/**
 * Lọc danh sách ngân hàng theo từ khóa (hỗ trợ tên viết tắt, mã ngân hàng, tên đầy đủ, mã BIN và tên cũ).
 */
export const searchVietQrBanks = (keyword) => {
  const q = normalizeVietnamese(keyword);
  if (!q) return VIETQR_BANKS;
  return VIETQR_BANKS.filter((b) => {
    const haystack = [
      b.shortName,
      b.code,
      b.name,
      b.bin,
      ...(b.aliases || []),
    ]
      .map(normalizeVietnamese)
      .join(" | ");
    return haystack.includes(q);
  });
};

/**
 * Tìm mã BIN ngân hàng từ bankBin đã lưu hoặc dò theo tên ngân hàng (tương thích dữ liệu cũ & ngân hàng đổi tên).
 */
export const resolveBankBin = (bankBin, bankName) => {
  if (bankBin && String(bankBin).trim()) {
    return String(bankBin).trim();
  }
  if (!bankName || !String(bankName).trim()) {
    return "";
  }
  const normalized = normalizeVietnamese(bankName);

  // 1. Khớp chính xác theo BIN, mã code, tên ngắn hoặc bí danh (aliases)
  const exactMatch = VIETQR_BANKS.find((b) => {
    const candidates = [
      b.bin,
      b.code,
      b.shortName,
      b.name,
      ...(b.aliases || []),
    ].map(normalizeVietnamese);
    return candidates.includes(normalized);
  });
  if (exactMatch) return exactMatch.bin;

  // 2. Khớp chứa chuỗi con (ưu tiên từ khóa dài trước để tránh khớp nhầm mã ngắn)
  let bestBin = "";
  let bestLen = 0;
  for (const b of VIETQR_BANKS) {
    const tokens = [b.shortName, ...(b.aliases || []), b.code].map(normalizeVietnamese);
    for (const token of tokens) {
      if (token.length >= 3 && normalized.includes(token) && token.length > bestLen) {
        bestBin = b.bin;
        bestLen = token.length;
      }
    }
  }
  return bestBin;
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

  const baseUrl = `https://img.vietqr.io/image/${encodeURIComponent(bin)}-${encodeURIComponent(cleanAccount)}-${template}.svg`;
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

export const EMPTY_HOUSE_BILLING_INFO = Object.freeze({
  bankBin: "",
  bankName: "",
  bankAccount: "",
  bankHolder: "",
  qrCodeUrl: "",
});

/**
 * Trích xuất thông tin ngân hàng & QR riêng của một nhà trọ (không dùng chung hay fallback từ tài khoản khác).
 */
export const extractHouseBillingInfo = (house) => {
  if (!house || typeof house !== "object") {
    return { ...EMPTY_HOUSE_BILLING_INFO };
  }
  const rawBankName = String(house.bankName || "").trim();
  const resolvedBin = resolveBankBin(house.bankBin, rawBankName);
  const matchedBank = resolvedBin ? VIETQR_BANKS.find((b) => b.bin === resolvedBin) : null;
  const bankName = matchedBank ? matchedBank.shortName : rawBankName;
  const bankAccount = String(house.bankAccount || "").replace(/\s+/g, "").trim();
  const bankHolder = String(house.bankHolder || "").trim().toUpperCase();
  const qrCodeUrl = String(house.qrCodeUrl || "").trim();

  return {
    bankBin: resolvedBin,
    bankName,
    bankAccount,
    bankHolder,
    qrCodeUrl,
  };
};

/**
 * Chuẩn hóa dữ liệu ngân hàng & QR của nhà trọ trước khi lưu lên Firestore.
 */
export const normalizeHouseBillingPayload = (billing = {}) => {
  const rawBin = String(billing.bankBin || "").trim();
  const rawName = String(billing.bankName || "").trim();
  const resolvedBin = resolveBankBin(rawBin, rawName);
  const selectedBank = resolvedBin ? VIETQR_BANKS.find((b) => b.bin === resolvedBin) : null;

  return {
    bankBin: resolvedBin || "",
    bankName: selectedBank ? selectedBank.shortName : rawName,
    bankAccount: String(billing.bankAccount || "").replace(/\s+/g, "").trim(),
    bankHolder: String(billing.bankHolder || "").trim().toUpperCase(),
    qrCodeUrl: String(billing.qrCodeUrl || "").trim(),
  };
};

/**
 * Kiểm tra nhà trọ đã cấu hình thông tin nhận tiền / mã QR riêng hay chưa.
 */
export const hasHouseBillingInfo = (house) => {
  const info = extractHouseBillingInfo(house);
  return Boolean(
    (info.bankBin && info.bankAccount) ||
      info.qrCodeUrl ||
      info.bankName ||
      info.bankAccount
  );
};

