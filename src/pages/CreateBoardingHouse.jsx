import React, { useState } from "react";
import { db } from "../firebaseConfig";
import { collection, addDoc } from "firebase/firestore";
import { toast } from "react-toastify";
import { formatCurrency, unformatCurrency } from "../utils/formatters";
import { EMPTY_HOUSE_BILLING_INFO, normalizeHouseBillingPayload } from "../utils/vietqr";
import CurrencyInput from "../components/ui/CurrencyInput";
import ConfirmModal from "../components/ui/ConfirmModal";
import HouseBankQrFields from "../components/manage/HouseBankQrFields";
import { useConfirm } from "../hooks/useConfirm";
import { useAuth } from "../context/AuthContext";

function CreateBoardingHouse() {
  const { currentUser } = useAuth();
  const { confirmState, showConfirm, hideConfirm } = useConfirm();
  const [tenNhaTro, setTenNhaTro] = useState("");
  const [soPhong, setSoPhong] = useState(0);
  const [phiRac, setPhiRac] = useState("");
  const [phiInternet, setPhiInternet] = useState("");
  const [giaDien, setGiaDien] = useState("");
  const [giaNuoc, setGiaNuoc] = useState("");
  const [ngayTinhTien, setNgayTinhTien] = useState("");
  const [bankInfo, setBankInfo] = useState({ ...EMPTY_HOUSE_BILLING_INFO });
  const [phongData, setPhongData] = useState([]);
  const [loading, setLoading] = useState(false);

  // Xử lý khi nhập số lượng phòng
  const handleSoPhongChange = (e) => {
    const val = e.target.value;
    if (val === "") {
      setSoPhong("");
      setPhongData([]);
      return;
    }

    const count = parseInt(val);
    if (count < 0) return;

    setSoPhong(count);

    // Tự động sinh danh sách phòng (bỏ qua số 13, đánh lại số)
    const danhSachPhong = [];
    let roomNumber = 1;
    for (let i = 0; i < count; i++) {
      // Skip room number 13
      if (roomNumber === 13) roomNumber++;
      danhSachPhong.push({
        soPhong: roomNumber,
        gia: "",
        khongInternet: false,
        chiSoDien: "",
        chiSoNuoc: ""
      });
      roomNumber++;
    }
    setPhongData(danhSachPhong);
  };

  const updateRoomData = (index, field, value) => {
    const newData = [...phongData];
    newData[index][field] = value;
    setPhongData(newData);
  };

  const handleToggleInternet = (index) => {
    const newData = [...phongData];
    newData[index].khongInternet = !newData[index].khongInternet;
    setPhongData(newData);
  };

  const handleReset = () => {
    showConfirm({
      title: "Nhập lại dữ liệu",
      message: "Bạn có chắc muốn xóa hết dữ liệu đang nhập?",
      confirmText: "Xóa dữ liệu",
      variant: "warning",
      onConfirm: () => {
        hideConfirm();
        setTenNhaTro("");
        setSoPhong(0);
        setPhiRac("");
        setPhiInternet("");
        setGiaDien("");
        setGiaNuoc("");
        setNgayTinhTien("");
        setBankInfo({ ...EMPTY_HOUSE_BILLING_INFO });
        setPhongData([]);
      }
    });
  };

  const applyPriceToAll = () => {
    const firstPrice = phongData[0]?.gia;
    if (!firstPrice) {
      toast.info("Vui lòng nhập giá phòng đầu tiên để áp dụng cho các phòng còn lại.");
      return;
    }
    const newData = phongData.map(p => ({ ...p, gia: firstPrice }));
    setPhongData(newData);
    toast.success("Đã áp dụng giá cho tất cả phòng!");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!currentUser) {
      toast.error("Bạn cần đăng nhập để thực hiện chức năng này.");
      return;
    }

    if (!tenNhaTro.trim()) {
      toast.warning("Vui lòng nhập tên nhà trọ.");
      return;
    }
    if (!soPhong || soPhong <= 0) {
      toast.warning("Số lượng phòng phải lớn hơn 0.");
      return;
    }
    if (!giaDien || !giaNuoc) {
      toast.warning("Vui lòng nhập đơn giá điện và nước.");
      return;
    }

    setLoading(true);
    try {
      // 1. Tạo Nhà Trọ có gắn ownerId và thông tin ngân hàng/QR riêng
      const houseRef = await addDoc(collection(db, "boarding_houses"), {
        tenNhaTro: tenNhaTro.trim(),
        phiRac: parseInt(unformatCurrency(phiRac)) || 0,
        phiInternet: parseInt(unformatCurrency(phiInternet)) || 0,
        giaDien: parseInt(unformatCurrency(giaDien)) || 0,
        giaNuoc: parseInt(unformatCurrency(giaNuoc)) || 0,
        ngayTinhTien: parseInt(ngayTinhTien) || 1,
        soPhong: parseInt(soPhong),
        ...normalizeHouseBillingPayload(bankInfo),
        ownerId: currentUser.uid,
        createdAt: new Date(),
      });

      // 2. Tạo các phòng (Rooms)
      const roomsRef = collection(db, "rooms");
      const roomPromises = phongData.map((phong) =>
        addDoc(roomsRef, {
          houseId: houseRef.id,
          ownerId: currentUser.uid,
          soPhong: phong.soPhong,
          giaPhong: parseInt(unformatCurrency(phong.gia)) || 0,
          chiSoDienCu: parseFloat(phong.chiSoDien) || 0,
          chiSoNuocCu: parseFloat(phong.chiSoNuoc) || 0,
          khongInternet: phong.khongInternet || false,
          createdAt: new Date(),
          tenKhach: '',
          soDienThoai: '',
          ngayVaoO: '',
          trangThai: 'vacant',
          tienCoc: 0,
          soNguoi: 0
        })
      );

      await Promise.all(roomPromises);

      toast.success("Tạo nhà trọ mới thành công!");

      // Reset form
      setTenNhaTro("");
      setSoPhong(0);
      setPhiRac("");
      setPhiInternet("");
      setGiaDien("");
      setGiaNuoc("");
      setNgayTinhTien("");
      setBankInfo({ ...EMPTY_HOUSE_BILLING_INFO });
      setPhongData([]);

    } catch (err) {
      console.error("Lỗi khi lưu:", err);
      toast.error("Có lỗi xảy ra: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="section-card">
      <div className="relative flex flex-col md:flex-row items-center justify-center mb-6">
        <h2 className="page-title mb-0">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 text-primary">
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
          </svg>
          Thêm nhà trọ mới
        </h2>

        <button
          type="button"
          onClick={handleReset}
          className="mt-4 md:mt-0 md:absolute md:right-0 bg-gray-100 hover:bg-gray-200 text-gray-600 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          Nhập lại
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="form-group">
            <label htmlFor="house-name-input" className="form-label">Tên nhà trọ <span className="text-red-500">*</span></label>
            <input
              id="house-name-input"
              type="text"
              value={tenNhaTro}
              onChange={(e) => setTenNhaTro(e.target.value)}
              className="form-input max-w-md"
              placeholder="VD: Nhà trọ Xanh"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="room-count-input" className="form-label">Số lượng phòng <span className="text-red-500">*</span></label>
            <input
              id="room-count-input"
              type="number"
              value={soPhong || ""}
              onChange={handleSoPhongChange}
              min="1"
              max="200"
              className="form-input max-w-[160px] tabular-nums"
              placeholder="Nhập số phòng..."
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="form-group">
            <label className="form-label">Tiền rác (VNĐ/tháng)</label>
            <CurrencyInput
              value={phiRac}
              onChange={(e) => setPhiRac(e.target.value)}
              placeholder="0"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Tiền Internet (VNĐ/tháng)</label>
            <CurrencyInput
              value={phiInternet}
              onChange={(e) => setPhiInternet(e.target.value)}
              placeholder="0"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div className="form-group">
            <label className="form-label">Đơn giá điện (VNĐ/kWh) <span className="text-red-500">*</span></label>
            <CurrencyInput
              value={giaDien}
              onChange={(e) => setGiaDien(e.target.value)}
              placeholder="VD: 3,500"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Đơn giá nước (VNĐ/m³) <span className="text-red-500">*</span></label>
            <CurrencyInput
              value={giaNuoc}
              onChange={(e) => setGiaNuoc(e.target.value)}
              placeholder="VD: 20,000"
            />
          </div>

          <div className="form-group">
            <label htmlFor="billing-day-input" className="form-label">Ngày chốt tiền</label>
            <input
              id="billing-day-input"
              type="number"
              value={ngayTinhTien}
              onChange={(e) => setNgayTinhTien(e.target.value)}
              min="1"
              max="31"
              className="form-input max-w-[120px] tabular-nums"
              placeholder="VD: 15"
            />
          </div>
        </div>

        <div className="bg-slate-50/70 p-5 sm:p-6 rounded-2xl border border-slate-200 mb-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-200/80">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Tài khoản nhận tiền & Mã VietQR riêng của nhà trọ
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Mỗi nhà trọ sử dụng tài khoản ngân hàng / mã QR người nhận riêng biệt trên phiếu thu
              </p>
            </div>
            <span className="text-xs font-semibold text-slate-600 bg-white border border-slate-200 px-2.5 py-1 rounded-lg">
              Tùy chọn (có thể cài đặt sau)
            </span>
          </div>

          <HouseBankQrFields
            value={bankInfo}
            onChange={setBankInfo}
            houseName={tenNhaTro}
          />
        </div>

        {phongData.length > 0 && (
          <div className="bg-gray-50 p-6 rounded-xl border border-gray-200 mb-6 animate-fade-in">
            <div className="flex justify-between items-center mb-4">
              <h4 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                Danh sách phòng ({phongData.length})
              </h4>

              <button
                type="button"
                onClick={applyPriceToAll}
                className="text-xs bg-primary/10 text-primary-dark px-3 py-1.5 rounded hover:bg-primary/20 font-medium transition"
              >
                Áp dụng giá phòng đầu tiên cho tất cả
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {phongData.map((phong, index) => (
                <div key={index} className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm hover:border-primary/40 transition-colors">

                  <div className="flex justify-between items-center mb-2">
                    <span className="font-bold text-gray-700 bg-gray-100 px-2 py-0.5 rounded text-xs">P.{phong.soPhong}</span>
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        id={`no-internet-${index}`}
                        checked={phong.khongInternet}
                        onChange={() => handleToggleInternet(index)}
                        className="w-3.5 h-3.5 text-primary rounded border-gray-300"
                      />
                      <label htmlFor={`no-internet-${index}`} className="ml-1 text-[10px] text-gray-500 cursor-pointer select-none">
                        Không Internet
                      </label>
                    </div>
                  </div>

                  <div className="mb-2">
                    <label htmlFor={`room-price-${index}`} className="block text-[11px] text-slate-500 font-medium mb-0.5">Giá thuê</label>
                    <input
                      id={`room-price-${index}`}
                      type="text"
                      value={formatCurrency(phong.gia)}
                      onChange={(e) => updateRoomData(index, 'gia', unformatCurrency(e.target.value))}
                      className="form-input !min-h-[38px] !py-1.5 text-sm w-full tabular-nums"
                      placeholder="Giá..."
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label htmlFor={`room-elec-${index}`} className="block text-[11px] text-slate-500 font-medium mb-0.5">Điện đầu vào</label>
                      <input
                        id={`room-elec-${index}`}
                        type="number"
                        value={phong.chiSoDien}
                        onChange={(e) => updateRoomData(index, 'chiSoDien', e.target.value)}
                        className="form-input !min-h-[36px] !py-1 text-xs w-full !px-2 tabular-nums"
                        placeholder="0"
                      />
                    </div>
                    <div>
                      <label htmlFor={`room-water-${index}`} className="block text-[11px] text-slate-500 font-medium mb-0.5">Nước đầu vào</label>
                      <input
                        id={`room-water-${index}`}
                        type="number"
                        value={phong.chiSoNuoc}
                        onChange={(e) => updateRoomData(index, 'chiSoNuoc', e.target.value)}
                        className="form-input !min-h-[36px] !py-1 text-xs w-full !px-2 tabular-nums"
                        placeholder="0"
                      />
                    </div>
                  </div>

                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-center mt-8">
          <button
            type="submit"
            className="btn btn-primary w-full max-w-sm py-3 text-base shadow-lg hover:shadow-xl transform transition hover:-translate-y-0.5 disabled:opacity-70 disabled:cursor-not-allowed"
            disabled={loading}
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Đang lưu dữ liệu...
              </span>
            ) : (
              "Lưu Nhà Trọ"
            )}
          </button>
        </div>
      </form>
      <ConfirmModal {...confirmState} onCancel={hideConfirm} />
    </div>
  );
}

export default CreateBoardingHouse;