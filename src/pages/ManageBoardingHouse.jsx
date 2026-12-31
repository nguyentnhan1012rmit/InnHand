import React, { useEffect, useState } from "react";
import { db } from "../firebaseConfig";
import {
  collection,
  getDocs,
  doc,
  updateDoc,
  query,
  where,
  addDoc,
} from "firebase/firestore";
import { createChunkedBatch } from "../utils/chunkedBatch";
import { toast } from "react-toastify";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { formatCurrency, unformatCurrency } from "../utils/formatters";
import {
  EMPTY_HOUSE_BILLING_INFO,
  extractHouseBillingInfo,
  normalizeHouseBillingPayload,
} from "../utils/vietqr";
import ConfirmModal from "../components/ui/ConfirmModal";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import CurrencyInput from "../components/ui/CurrencyInput";
import Skeleton from "../components/ui/Skeleton";
import { useConfirm } from "../hooks/useConfirm";
import { useHouses } from "../hooks/useHouses";

import HouseSettingsForm from "../components/manage/HouseSettingsForm";
import RoomList from "../components/manage/RoomList";
import RoomForm from "../components/manage/RoomForm";

const buildHouseFormFromDoc = (house) => ({
  tenNhaTro: house?.tenNhaTro || "",
  phiRac: house?.phiRac ?? "",
  phiInternet: house?.phiInternet ?? "",
  giaDien: house?.giaDien ?? "",
  giaNuoc: house?.giaNuoc ?? "",
  ngayTinhTien: house?.ngayTinhTien ?? "",
  ...extractHouseBillingInfo(house),
});

function ManageBoardingHouse() {
  const { currentUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const { houses, setHouses, loadingHouses, refetchHouses } = useHouses();
  const [selectedHouseId, setSelectedHouseId] = useState("");
  const [houseForm, setHouseForm] = useState({
    tenNhaTro: "",
    phiRac: "",
    phiInternet: "",
    giaDien: "",
    giaNuoc: "",
    ngayTinhTien: "",
    ...EMPTY_HOUSE_BILLING_INFO,
  });

  const [rooms, setRooms] = useState([]);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [selectedRoomId, setSelectedRoomId] = useState("");
  const [roomForm, setRoomForm] = useState({
    giaPhong: "",
    chiSoDienCu: "",
    chiSoNuocCu: "",
    khongInternet: false,
    soPhong: "",
    tenKhach: "",
    soDienThoai: "",
    cccd: "",
    ghiChu: "",
    ngayVaoO: "",
    trangThai: "vacant",
    tienCoc: "",
    soNguoi: "",
  });

  const [isEditingHouse, setIsEditingHouse] = useState(false);
  const [houseModalTab, setHouseModalTab] = useState("pricing");
  const pendingOpenTabRef = React.useRef(null);
  const [isAddingRoom, setIsAddingRoom] = useState(false);
  const [newRoomForm, setNewRoomForm] = useState({
    soPhong: "",
    giaPhong: "",
    chiSoDien: "",
    chiSoNuoc: "",
  });

  const [loadingHouse, setLoadingHouse] = useState(false);
  const [loadingRoom, setLoadingRoom] = useState(false);
  const { confirmState, showConfirm, hideConfirm } = useConfirm();

  // Tự động chọn nhà trọ (hỗ trợ deep-link ?houseId=...&tab=bank từ Dashboard / Hóa đơn / Hồ sơ)
  useEffect(() => {
    if (houses.length === 0) return;
    const paramHouseId = searchParams.get("houseId");
    const paramTab = searchParams.get("tab");

    const targetHouseId =
      paramHouseId && houses.some((h) => h.id === paramHouseId)
        ? paramHouseId
        : selectedHouseId || houses[0].id;

    if (paramTab === "bank" || paramTab === "pricing") {
      if (targetHouseId === selectedHouseId) {
        const currentHouse = houses.find((h) => h.id === targetHouseId);
        if (currentHouse) setHouseForm(buildHouseFormFromDoc(currentHouse));
        setSelectedRoomId("");
        setIsAddingRoom(false);
        setHouseModalTab(paramTab);
        setIsEditingHouse(true);
      } else {
        pendingOpenTabRef.current = paramTab;
      }
    }

    if (targetHouseId !== selectedHouseId) {
      setSelectedHouseId(targetHouseId);
    }

    if (paramHouseId || paramTab) {
      setSearchParams({}, { replace: true });
    }
  }, [houses, searchParams, selectedHouseId, setSearchParams]);

  // Đóng các hộp thoại chỉnh sửa khi nhấn phím Escape (khi không có ConfirmModal đang mở)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== "Escape" || confirmState.isOpen) return;
      if (selectedRoomId) setSelectedRoomId("");
      else if (isAddingRoom) setIsAddingRoom(false);
      else if (isEditingHouse) setIsEditingHouse(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedRoomId, isAddingRoom, isEditingHouse, confirmState.isOpen]);

  const fetchRooms = async (houseId) => {
    if (!houseId) return;
    setLoadingRooms(true);
    try {
      const q = query(collection(db, "rooms"), where("houseId", "==", houseId));
      const snapshot = await getDocs(q);
      const data = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      setRooms(data);
    } catch (error) {
      console.error("Lỗi tải danh sách phòng:", error);
    } finally {
      setLoadingRooms(false);
    }
  };

  useEffect(() => {
    if (!selectedHouseId) return;
    const house = houses.find((h) => h.id === selectedHouseId);
    if (house) {
      setHouseForm(buildHouseFormFromDoc(house));
    }
    fetchRooms(selectedHouseId);
    setSelectedRoomId("");
    setIsAddingRoom(false);
    if (pendingOpenTabRef.current) {
      setHouseModalTab(pendingOpenTabRef.current);
      setIsEditingHouse(true);
      pendingOpenTabRef.current = null;
    } else {
      setIsEditingHouse(false);
    }
  }, [selectedHouseId, houses]);

  const selectedHouse = houses.find((h) => h.id === selectedHouseId) || null;
  const selectedHouseBilling = extractHouseBillingInfo(selectedHouse);

  const openHouseSettings = (tab = "pricing") => {
    if (selectedHouse) {
      setHouseForm(buildHouseFormFromDoc(selectedHouse));
    }
    setSelectedRoomId("");
    setIsAddingRoom(false);
    setHouseModalTab(tab);
    setIsEditingHouse(true);
  };

  const handleSelectRoom = (roomId) => {
    setSelectedRoomId(roomId);
    setIsAddingRoom(false);
    setIsEditingHouse(false);
    const room = rooms.find((r) => r.id === roomId);
    if (room) {
      setRoomForm({
        soPhong: room.soPhong ?? "",
        giaPhong: room.giaPhong ?? "",
        chiSoDienCu: room.chiSoDienCu ?? "",
        chiSoNuocCu: room.chiSoNuocCu ?? "",
        khongInternet: room.khongInternet || false,
        tenKhach: room.tenKhach || "",
        soDienThoai: room.soDienThoai || "",
        cccd: room.cccd || "",
        ghiChu: room.ghiChu || "",
        ngayVaoO: room.ngayVaoO || "",
        trangThai: room.trangThai || (room.tenKhach ? "occupied" : "vacant"),
        tienCoc: room.tienCoc ?? "",
        soNguoi: room.soNguoi ?? "",
      });
    }
  };

  const handleUpdateHouse = async () => {
    if (!houseForm.tenNhaTro.trim()) {
      toast.warning("Vui lòng nhập tên nhà trọ.");
      return;
    }
    try {
      setLoadingHouse(true);
      await updateDoc(doc(db, "boarding_houses", selectedHouseId), {
        tenNhaTro: houseForm.tenNhaTro.trim(),
        phiRac: Number(unformatCurrency(houseForm.phiRac)) || 0,
        phiInternet: Number(unformatCurrency(houseForm.phiInternet)) || 0,
        giaDien: Number(unformatCurrency(houseForm.giaDien)) || 0,
        giaNuoc: Number(unformatCurrency(houseForm.giaNuoc)) || 0,
        ngayTinhTien: parseInt(houseForm.ngayTinhTien, 10) || 1,
        ...normalizeHouseBillingPayload(houseForm),
      });
      toast.success("Đã lưu cấu hình nhà trọ!");
      setIsEditingHouse(false);
      refetchHouses();
    } catch (error) {
      toast.error("Lỗi khi lưu cấu hình.");
      console.error(error);
    } finally {
      setLoadingHouse(false);
    }
  };

  const handleDeleteHouse = async () => {
    showConfirm({
      title: "Xóa nhà trọ",
      message:
        "Xóa nhà trọ sẽ xóa vĩnh viễn toàn bộ danh sách phòng và lịch sử hóa đơn thuộc nhà trọ này. Bạn có chắc chắn muốn xóa?",
      confirmText: "Xóa vĩnh viễn",
      variant: "danger",
      onConfirm: async () => {
        hideConfirm();
        try {
          setLoadingHouse(true);
          const batch = createChunkedBatch();

          const qRooms = query(collection(db, "rooms"), where("houseId", "==", selectedHouseId));
          const roomSnapshot = await getDocs(qRooms);
          roomSnapshot.forEach((d) => batch.delete(d.ref));

          const qBills = query(collection(db, "bills"), where("houseId", "==", selectedHouseId));
          const billSnapshot = await getDocs(qBills);
          billSnapshot.forEach((d) => batch.delete(d.ref));

          batch.delete(doc(db, "boarding_houses", selectedHouseId));

          await batch.commit();
          const remaining = houses.filter((h) => h.id !== selectedHouseId);
          setHouses(remaining);
          setSelectedHouseId(remaining[0]?.id || "");
          setRooms([]);
          setIsEditingHouse(false);
          toast.success("Đã xóa nhà trọ!");
        } catch (err) {
          toast.error("Lỗi khi xóa nhà trọ.");
          console.error(err);
        } finally {
          setLoadingHouse(false);
        }
      },
    });
  };

  const handleUpdateRoom = async () => {
    try {
      setLoadingRoom(true);
      await updateDoc(doc(db, "rooms", selectedRoomId), {
        ...roomForm,
        giaPhong: Number(unformatCurrency(roomForm.giaPhong)) || 0,
        chiSoDienCu: parseFloat(roomForm.chiSoDienCu) || 0,
        chiSoNuocCu: parseFloat(roomForm.chiSoNuocCu) || 0,
        tienCoc: Number(unformatCurrency(roomForm.tienCoc)) || 0,
        soNguoi: parseInt(roomForm.soNguoi, 10) || 0,
        trangThai: ["occupied", "vacant", "maintenance"].includes(roomForm.trangThai)
          ? roomForm.trangThai
          : "vacant",
        tenKhach: (roomForm.tenKhach || "").trim(),
        soDienThoai: (roomForm.soDienThoai || "").trim(),
        cccd: (roomForm.cccd || "").trim(),
        ghiChu: (roomForm.ghiChu || "").trim(),
      });
      toast.success(`Đã cập nhật phòng ${roomForm.soPhong}!`);
      setSelectedRoomId("");
      fetchRooms(selectedHouseId);
    } catch (error) {
      toast.error("Lỗi khi lưu thông tin phòng.");
      console.error(error);
    } finally {
      setLoadingRoom(false);
    }
  };

  const handleDeleteSingleRoom = async () => {
    showConfirm({
      title: `Xóa phòng ${roomForm.soPhong}`,
      message:
        "Xóa phòng sẽ xóa toàn bộ lịch sử hóa đơn của phòng này và không thể hoàn tác. Bạn có chắc chắn muốn xóa?",
      confirmText: "Xóa phòng",
      variant: "danger",
      onConfirm: async () => {
        hideConfirm();
        try {
          setLoadingRoom(true);
          const batch = createChunkedBatch();
          const qBills = query(collection(db, "bills"), where("roomId", "==", selectedRoomId));
          const billSnapshot = await getDocs(qBills);
          billSnapshot.forEach((d) => batch.delete(d.ref));
          batch.delete(doc(db, "rooms", selectedRoomId));
          await batch.commit();

          toast.success(`Đã xóa phòng ${roomForm.soPhong}!`);
          setSelectedRoomId("");
          fetchRooms(selectedHouseId);
        } catch (error) {
          console.error(error);
          toast.error("Lỗi khi xóa phòng.");
        } finally {
          setLoadingRoom(false);
        }
      },
    });
  };

  const handleAddRoom = async (e) => {
    e.preventDefault();
    if (!newRoomForm.soPhong || !newRoomForm.giaPhong) {
      toast.warning("Vui lòng nhập số phòng và giá phòng.");
      return;
    }

    const cleanRoomNo = String(newRoomForm.soPhong).trim();
    const isDuplicate = rooms.some((r) => String(r.soPhong).trim() === cleanRoomNo);
    if (isDuplicate) {
      toast.error(`Phòng ${cleanRoomNo} đã tồn tại trong nhà trọ này!`);
      return;
    }

    try {
      setLoadingRoom(true);
      await addDoc(collection(db, "rooms"), {
        houseId: selectedHouseId,
        ownerId: currentUser.uid,
        soPhong: cleanRoomNo,
        giaPhong: Number(unformatCurrency(newRoomForm.giaPhong)) || 0,
        chiSoDienCu: parseFloat(newRoomForm.chiSoDien) || 0,
        chiSoNuocCu: parseFloat(newRoomForm.chiSoNuoc) || 0,
        khongInternet: false,
        tenKhach: "",
        soDienThoai: "",
        cccd: "",
        ghiChu: "",
        ngayVaoO: "",
        trangThai: "vacant",
        tienCoc: 0,
        soNguoi: 0,
        createdAt: new Date(),
      });

      toast.success(`Đã thêm phòng ${cleanRoomNo}!`);
      setIsAddingRoom(false);
      setNewRoomForm({ soPhong: "", giaPhong: "", chiSoDien: "", chiSoNuoc: "" });
      fetchRooms(selectedHouseId);
    } catch (error) {
      console.error(error);
      toast.error("Lỗi khi thêm phòng.");
    } finally {
      setLoadingRoom(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header trang */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Quản lý nhà trọ & Phòng</h1>
          <p className="text-sm text-slate-600 mt-1">
            Theo dõi tình trạng phòng, khách thuê, bảng giá dịch vụ và mã VietQR riêng từng nhà trọ
          </p>
        </div>
      </div>

      {/* Thanh chọn nhà trọ & Cấu hình nhanh */}
      <div className="section-card mb-0">
        {loadingHouses ? (
          <Skeleton.Table rows={2} cols={3} />
        ) : houses.length === 0 ? (
          <div className="text-center py-10">
            <p className="text-sm font-medium text-slate-700 mb-3">
              Bạn chưa tạo nhà trọ nào trong hệ thống.
            </p>
            <Link to="/create-house" className="btn btn-primary">
              + Tạo nhà trọ đầu tiên
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="w-full md:max-w-sm">
                <label className="form-label" htmlFor="manage-house-select">
                  Nhà trọ đang xem
                </label>
                <select
                  id="manage-house-select"
                  className="form-input font-semibold"
                  onChange={(e) => setSelectedHouseId(e.target.value)}
                  value={selectedHouseId}
                >
                  <option value="">-- Chọn nhà trọ --</option>
                  {houses.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.tenNhaTro}
                    </option>
                  ))}
                </select>
              </div>

              {selectedHouseId && (
                <div className="flex flex-wrap items-center gap-2.5">
                  <Button
                    variant="secondary"
                    onClick={() => openHouseSettings("pricing")}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.6} stroke="currentColor" className="w-4 h-4" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 0 1 0-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28Z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                    </svg>
                    Cấu hình đơn giá
                  </Button>

                  <Button
                    variant="secondary"
                    onClick={() => openHouseSettings("bank")}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.6} stroke="currentColor" className="w-4 h-4 text-primary" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0 1 3.75 9.375v-4.5ZM3.75 14.625c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 0 1-1.125-1.125v-4.5ZM13.5 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0 1 13.5 9.375v-4.5Z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 6.75h.75v.75h-.75v-.75ZM6.75 16.5h.75v.75h-.75v-.75ZM16.5 6.75h.75v.75h-.75v-.75ZM13.5 13.5h.75v.75h-.75v-.75ZM13.5 19.5h.75v.75h-.75v-.75ZM19.5 13.5h.75v.75h-.75v-.75ZM19.5 19.5h.75v.75h-.75v-.75ZM16.5 16.5h.75v.75h-.75v-.75Z" />
                    </svg>
                    Ngân hàng & VietQR
                  </Button>

                  <Button
                    variant="success"
                    onClick={() => {
                      setSelectedRoomId("");
                      setIsEditingHouse(false);
                      setIsAddingRoom(true);
                    }}
                  >
                    + Thêm phòng mới
                  </Button>
                </div>
              )}
            </div>

            {/* Tóm tắt đơn giá & tài khoản nhận tiền riêng của nhà trọ đang chọn */}
            {selectedHouse && (
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 pt-3.5 border-t border-slate-100 text-xs text-slate-600 tabular-nums">
                <span>
                  Điện: <b className="text-slate-900">{formatCurrency(selectedHouse.giaDien || 0)} đ/kWh</b>
                </span>
                <span>
                  Nước: <b className="text-slate-900">{formatCurrency(selectedHouse.giaNuoc || 0)} đ/m³</b>
                </span>
                <span>
                  Rác: <b className="text-slate-900">{formatCurrency(selectedHouse.phiRac || 0)} đ</b>
                </span>
                <span>
                  Internet: <b className="text-slate-900">{formatCurrency(selectedHouse.phiInternet || 0)} đ</b>
                </span>
                <span>
                  Ngày chốt sổ: <b className="text-slate-900">Ngày {selectedHouse.ngayTinhTien || 1}</b>
                </span>

                <button
                  type="button"
                  onClick={() => openHouseSettings("bank")}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-sans font-semibold transition-colors cursor-pointer ${
                    selectedHouseBilling.bankBin && selectedHouseBilling.bankAccount
                      ? "bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100/80"
                      : selectedHouseBilling.qrCodeUrl ||
                          selectedHouseBilling.bankName ||
                          selectedHouseBilling.bankAccount
                        ? "bg-blue-50 border-blue-200 text-blue-800 hover:bg-blue-100/80"
                        : "bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100/80"
                  }`}
                >
                  {selectedHouseBilling.bankBin && selectedHouseBilling.bankAccount ? (
                    <>
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0" />
                      <span>
                        VietQR: <b>{selectedHouseBilling.bankName}</b> ·{" "}
                        <span className="tabular-nums">{selectedHouseBilling.bankAccount}</span>
                        {selectedHouseBilling.bankHolder
                          ? ` (${selectedHouseBilling.bankHolder})`
                          : ""}
                      </span>
                    </>
                  ) : selectedHouseBilling.qrCodeUrl ||
                    selectedHouseBilling.bankName ||
                    selectedHouseBilling.bankAccount ? (
                    <>
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0" />
                      <span>
                        Nhận tiền:{" "}
                        <b>
                          {[selectedHouseBilling.bankName, selectedHouseBilling.bankAccount]
                            .filter(Boolean)
                            .join(" · ") || "Ảnh QR tĩnh"}
                        </b>
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                      <span>Chưa cài ngân hàng / QR — Cài đặt ngay</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Lưới thẻ phòng */}
      {selectedHouseId && (
        loadingRooms ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <Skeleton.Table rows={4} cols={4} />
          </div>
        ) : (
          <RoomList
            rooms={rooms}
            selectedRoomId={selectedRoomId}
            handleSelectRoom={handleSelectRoom}
            onOpenAddRoom={() => setIsAddingRoom(true)}
          />
        )
      )}

      {/* Modal: Cấu hình nhà trọ */}
      {isEditingHouse && selectedHouseId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="house-settings-modal-title"
        >
          <div
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setIsEditingHouse(false)}
          />
          <div className="relative bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-100">
              <div>
                <h2 id="house-settings-modal-title" className="text-lg font-bold text-slate-900">
                  Cấu hình nhà trọ — {selectedHouse?.tenNhaTro}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Đơn giá dịch vụ và tài khoản ngân hàng / mã VietQR riêng của nhà trọ này
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsEditingHouse(false)}
                aria-label="Đóng cấu hình nhà trọ"
                className="btn-icon-hover"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <HouseSettingsForm
              houseForm={houseForm}
              setHouseForm={setHouseForm}
              handleUpdateHouse={handleUpdateHouse}
              handleDeleteHouse={handleDeleteHouse}
              loadingHouse={loadingHouse}
              onClose={() => setIsEditingHouse(false)}
              activeTab={houseModalTab}
              setActiveTab={setHouseModalTab}
            />
          </div>
        </div>
      )}

      {/* Modal: Thêm phòng mới */}
      {isAddingRoom && selectedHouseId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-room-modal-title"
        >
          <div
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setIsAddingRoom(false)}
          />
          <div className="relative bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-6">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-100">
              <h2 id="add-room-modal-title" className="text-lg font-bold text-slate-900">
                Thêm phòng mới
              </h2>
              <button
                type="button"
                onClick={() => setIsAddingRoom(false)}
                aria-label="Đóng hộp thoại thêm phòng"
                className="btn-icon-hover"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleAddRoom} className="space-y-4">
              <Input
                label="Số / Tên phòng"
                placeholder="VD: 101"
                value={newRoomForm.soPhong}
                onChange={(e) => setNewRoomForm({ ...newRoomForm, soPhong: e.target.value })}
                required
              />

              <CurrencyInput
                label="Giá phòng (VNĐ/tháng)"
                placeholder="VD: 3,000,000"
                value={newRoomForm.giaPhong}
                onChange={(e) => setNewRoomForm({ ...newRoomForm, giaPhong: e.target.value })}
                required
              />

              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Điện đầu vào (kWh)"
                  type="number"
                  inputMode="decimal"
                  placeholder="0"
                  value={newRoomForm.chiSoDien}
                  onChange={(e) => setNewRoomForm({ ...newRoomForm, chiSoDien: e.target.value })}
                  className="!mb-0"
                />
                <Input
                  label="Nước đầu vào (m³)"
                  type="number"
                  inputMode="decimal"
                  placeholder="0"
                  value={newRoomForm.chiSoNuoc}
                  onChange={(e) => setNewRoomForm({ ...newRoomForm, chiSoNuoc: e.target.value })}
                  className="!mb-0"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
                <Button variant="secondary" onClick={() => setIsAddingRoom(false)}>
                  Hủy
                </Button>
                <Button type="submit" variant="success" disabled={loadingRoom}>
                  {loadingRoom ? "Đang thêm..." : "Tạo phòng"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal / Drawer: Chỉnh sửa chi tiết phòng & khách thuê */}
      {selectedRoomId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-end sm:justify-center p-0 sm:p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-room-modal-title"
        >
          <div
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setSelectedRoomId("")}
          />
          <div className="relative bg-white sm:rounded-2xl shadow-2xl border border-slate-200 max-w-xl w-full h-full sm:h-auto sm:max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center justify-center bg-primary/10 text-primary font-extrabold px-3 py-1 rounded-xl text-base tabular-nums">
                  P.{roomForm.soPhong}
                </span>
                <div>
                  <h2 id="edit-room-modal-title" className="text-lg font-bold text-slate-900">
                    Chi tiết phòng & Khách thuê
                  </h2>
                  <p className="text-xs text-slate-500">{selectedHouse?.tenNhaTro}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRoomId("")}
                aria-label="Đóng cửa sổ chỉnh sửa phòng"
                className="btn-icon-hover"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <RoomForm
              roomForm={roomForm}
              setRoomForm={setRoomForm}
              handleUpdateRoom={handleUpdateRoom}
              handleDeleteSingleRoom={handleDeleteSingleRoom}
              loadingRoom={loadingRoom}
              onClose={() => setSelectedRoomId("")}
            />
          </div>
        </div>
      )}

      <ConfirmModal {...confirmState} onCancel={hideConfirm} />
    </div>
  );
}

export default ManageBoardingHouse;
