import React, { useEffect, useState } from "react";
import { db } from "../firebaseConfig";
import {
    collection,
    getDocs,
    query,
    where,
    addDoc,
    doc,
    updateDoc,
    Timestamp
} from "firebase/firestore";
import { createChunkedBatch } from "../utils/chunkedBatch";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { toast } from "react-toastify";
import { formatCurrency, unformatCurrency } from "../utils/formatters";
import { useAuth } from "../context/AuthContext";
import * as XLSX from "xlsx";
import { calculateBillLogic } from "../utils/billingLogic";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import { Link } from "react-router-dom";

function BillingCalculator() {
    const { currentUser } = useAuth();

    // --- STATE CHUNG ---
    const [houses, setHouses] = useState([]);
    const [selectedHouseId, setSelectedHouseId] = useState("");
    const [houseData, setHouseData] = useState(null);
    const [rooms, setRooms] = useState([]);

    const [selectedDate, setSelectedDate] = useState(new Date());
    const thang = selectedDate.getMonth() + 1;
    const nam = selectedDate.getFullYear();
    const [isProcessing, setIsProcessing] = useState(false);
    const [mode, setMode] = useState("manual"); // 'manual' | 'excel'

    // --- STATE MANUAL (NHẬP TAY) ---
    const [selectedRoom, setSelectedRoom] = useState(null);
    const [chiSoDienCuMoi, setChiSoDienCuMoi] = useState("");
    const [chiSoNuocCuMoi, setChiSoNuocCuMoi] = useState("");
    const [chiSoDienMoi, setChiSoDienMoi] = useState("");
    const [chiSoNuocMoi, setChiSoNuocMoi] = useState("");
    const [tongTien, setTongTien] = useState(null);
    const [adjustmentNote, setAdjustmentNote] = useState("");
    const [adjustmentAmountFormatted, setAdjustmentAmountFormatted] = useState("");
    const [adjustmentAmount, setAdjustmentAmount] = useState(0);
    const [hasAdjustment, setHasAdjustment] = useState(false);

    // --- STATE EXCEL & UI ---
    const [excelPreviewData, setExcelPreviewData] = useState([]);
    const [excelFile, setExcelFile] = useState(null);
    const [isDragging, setIsDragging] = useState(false);
    const [isReadingFile, setIsReadingFile] = useState(false); // Hiệu ứng loading

    // --- 1. LẤY DANH SÁCH NHÀ TRỌ ---
    useEffect(() => {
        const fetchHouses = async () => {
            if (!currentUser) return;
            try {
                const q = query(collection(db, "boarding_houses"), where('ownerId', '==', currentUser.uid));
                const snapshot = await getDocs(q);
                const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
                setHouses(data);
            } catch (error) {
                console.error("Lỗi lấy nhà:", error);
            }
        };
        fetchHouses();
    }, [currentUser]);

    // --- 2. LẤY DANH SÁCH PHÒNG (Sắp xếp theo tên) ---
    useEffect(() => {
        const fetchRooms = async () => {
            if (!selectedHouseId) return;
            try {
                const house = houses.find((h) => h.id === selectedHouseId);
                setHouseData(house);
                const q = query(collection(db, "rooms"), where("houseId", "==", selectedHouseId));
                const snapshot = await getDocs(q);
                const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

                // Sort rooms alphanumeric
                data.sort((a, b) => {
                    const nameA = String(a.soPhong);
                    const nameB = String(b.soPhong);
                    return nameA.localeCompare(nameB, undefined, { numeric: true });
                });

                setRooms(data);
            } catch (error) {
                console.error("Lỗi lấy phòng:", error);
            }
        };
        fetchRooms();
    }, [selectedHouseId, houses]);

    // --- 3. RESET FORM NHẬP TAY ---
    const resetManualForm = () => {
        setChiSoDienCuMoi("");
        setChiSoNuocCuMoi("");
        setChiSoDienMoi("");
        setChiSoNuocMoi("");
        setTongTien(null);
        setHasAdjustment(false);
        setAdjustmentNote("");
        setAdjustmentAmount(0);
        setAdjustmentAmountFormatted("");
    };

    // ==========================================
    // 5. XỬ LÝ NHẬP TAY
    // ==========================================
    const handleFormattedInputChange = (input) => {
        setAdjustmentAmountFormatted(input);
        const raw = unformatCurrency(input);
        const parsed = parseFloat(raw);
        setAdjustmentAmount(isNaN(parsed) ? 0 : parsed);
    };

    const tinhTienThuCong = () => {
        if (!selectedRoom || !houseData) return;
        if (hasAdjustment && !adjustmentNote.trim()) {
            toast.warning("Vui lòng nhập lý do điều chỉnh");
            return;
        }

        const isDienCuChanged = parseFloat(chiSoDienCuMoi) !== parseFloat(selectedRoom.chiSoDienCu);
        const isNuocCuChanged = parseFloat(chiSoNuocCuMoi) !== parseFloat(selectedRoom.chiSoNuocCu);

        if (isDienCuChanged || isNuocCuChanged) {
            const confirmMsg = `Chỉ số cũ đã bị thay đổi!\nĐiện: ${selectedRoom.chiSoDienCu} -> ${chiSoDienCuMoi}\nNước: ${selectedRoom.chiSoNuocCu} -> ${chiSoNuocCuMoi}\nBạn có chắc chắn muốn dùng chỉ số thay đổi này để tính tiền không?`;
            if (!window.confirm(confirmMsg)) return;
        }

        const tempRoom = {
            ...selectedRoom,
            chiSoDienCu: chiSoDienCuMoi !== "" ? parseFloat(chiSoDienCuMoi) : parseFloat(selectedRoom.chiSoDienCu),
            chiSoNuocCu: chiSoNuocCuMoi !== "" ? parseFloat(chiSoNuocCuMoi) : parseFloat(selectedRoom.chiSoNuocCu)
        };

        const result = calculateBillLogic(
            tempRoom, houseData, chiSoDienMoi, chiSoNuocMoi,
            hasAdjustment ? adjustmentAmount : 0, hasAdjustment ? adjustmentNote : ""
        );
        if (!result.isValid) {
            toast.error(result.error);
            return;
        }
        setTongTien(result.data);
    };

    const luuHoaDonThuCong = async () => {
        if (!tongTien) return;
        setIsProcessing(true);
        try {
            const qCheck = query(
                collection(db, "bills"), where("houseId", "==", selectedHouseId),
                where("roomId", "==", selectedRoom.id), where("thang", "==", thang), where("nam", "==", nam)
            );
            const snapshotCheck = await getDocs(qCheck);
            // Fix for luuHoaDonThuCong starts around line 144
            const billPayload = {
                ...tongTien,
                thang,
                nam,
                ownerId: currentUser.uid,
                createdAt: Timestamp.now()
            };

            if (!snapshotCheck.empty) {
                if (!window.confirm(`Phòng ${selectedRoom.soPhong} đã có hóa đơn. Cập nhật đè lên?`)) {
                    setIsProcessing(false); return;
                }
                const oldId = snapshotCheck.docs[0].id;
                await updateDoc(doc(db, "bills", oldId), {
                    ...tongTien,
                    thang,
                    nam,
                    ownerId: currentUser.uid,
                    updatedAt: Timestamp.now()
                });
            } else {
                await addDoc(collection(db, "bills"), billPayload);
            }

            await updateDoc(doc(db, "rooms", selectedRoom.id), {
                chiSoDienCu: parseFloat(chiSoDienMoi),
                chiSoNuocCu: parseFloat(chiSoNuocMoi),
            });

            toast.success("Đã lưu thành công!");
            resetManualForm();
            setSelectedRoom(null);
        } catch (err) {
            toast.error("Lỗi: " + err.message);
        } finally {
            setIsProcessing(false);
        }
    };

    // ==========================================
    // 6. XỬ LÝ NHẬP EXCEL
    // ==========================================

    const downloadTemplate = () => {
        if (!rooms.length) { toast.warning("Chưa có phòng nào."); return; }
        const data = rooms.map(room => ({
            "Số Phòng": room.soPhong,
            "Giá Phòng": room.giaPhong,
            "Điện Cũ": room.chiSoDienCu,
            "Nước Cũ": room.chiSoNuocCu,
            "Điện Mới": "",
            "Nước Mới": "",
            "Điều chỉnh (Thêm/Bớt)": 0,
            "Ghi chú điều chỉnh": ""
        }));

        const worksheet = XLSX.utils.json_to_sheet(data);
        worksheet['!cols'] = [{ wch: 10 }, { wch: 15 }, { wch: 10 }, { wch: 10 }, { wch: 12 }, { wch: 12 }, { wch: 25 }, { wch: 30 }];
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "NhapLieu");
        XLSX.writeFile(workbook, `Mau_Tinh_Tien_${houseData.tenNhaTro}_T${thang}_${nam}.xlsx`);
    };

    const processExcelFile = (file) => {
        if (!file) return;
        setExcelFile(file);
        setIsReadingFile(true); // START LOADING

        // Fake delay để hiện spinner cho mượt
        setTimeout(() => {
            const reader = new FileReader();
            reader.onload = (evt) => {
                const bstr = evt.target.result;
                const workbook = XLSX.read(bstr, { type: "binary" });
                const wsname = workbook.SheetNames[0];
                const ws = workbook.Sheets[wsname];
                const excelData = XLSX.utils.sheet_to_json(ws);

                // QUÉT TOÀN BỘ PHÒNG TRONG HỆ THỐNG
                const processed = rooms.map((room) => {
                    const roomNameSystem = String(room.soPhong).trim();

                    // Tìm dòng tương ứng trong Excel
                    const row = excelData.find(r => String(r["Số Phòng"] || "").trim() === roomNameSystem);

                    // TH1: Không có trong Excel -> Missing (Vàng)
                    if (!row) {
                        return {
                            status: "missing",
                            data: { ...room, soPhong: room.soPhong }
                        };
                    }

                    const dienCuExcel = row["Điện Cũ"] !== undefined && row["Điện Cũ"] !== "" ? parseFloat(row["Điện Cũ"]) : parseFloat(room.chiSoDienCu);
                    const nuocCuExcel = row["Nước Cũ"] !== undefined && row["Nước Cũ"] !== "" ? parseFloat(row["Nước Cũ"]) : parseFloat(room.chiSoNuocCu);

                    const dienMoi = row["Điện Mới"];
                    const nuocMoi = row["Nước Mới"];
                    const adjAmount = row["Điều chỉnh (Thêm/Bớt)"];
                    const adjNote = row["Ghi chú điều chỉnh"];

                    // TH2: Có dòng nhưng để trống chỉ số -> Missing (Vàng)
                    if (dienMoi === undefined || nuocMoi === undefined || String(dienMoi).trim() === "") {
                        return {
                            status: "missing",
                            data: { ...room, soPhong: room.soPhong }
                        };
                    }

                    const tempRoom = {
                        ...room,
                        chiSoDienCu: dienCuExcel,
                        chiSoNuocCu: nuocCuExcel
                    };
                    const isDienCuDeviated = dienCuExcel !== parseFloat(room.chiSoDienCu);
                    const isNuocCuDeviated = nuocCuExcel !== parseFloat(room.chiSoNuocCu);
                    const hasDeviation = isDienCuDeviated || isNuocCuDeviated;

                    // TH3: Tính toán -> Valid (Xanh) hoặc Error (Đỏ)
                    const result = calculateBillLogic(tempRoom, houseData, dienMoi, nuocMoi, adjAmount, adjNote);

                    if (result.isValid) {
                        return { status: "valid", hasDeviation, ...result, data: { ...result.data, originalChiSoDienCu: room.chiSoDienCu, originalChiSoNuocCu: room.chiSoNuocCu } };
                    } else {
                        return { status: "error", hasDeviation, ...result, data: { ...result.data, originalChiSoDienCu: room.chiSoDienCu, originalChiSoNuocCu: room.chiSoNuocCu } };
                    }
                });

                setExcelPreviewData(processed);
                setIsReadingFile(false); // END LOADING
            };
            reader.readAsBinaryString(file);
        }, 600);
    };

    const onDragOver = (e) => { e.preventDefault(); setIsDragging(true); };
    const onDragLeave = (e) => { e.preventDefault(); setIsDragging(false); };
    const onDrop = (e) => {
        e.preventDefault(); setIsDragging(false);
        const file = e.dataTransfer.files[0];
        if (file && (file.name.endsWith('.xlsx') || file.name.endsWith('.xls'))) {
            processExcelFile(file);
        } else {
            toast.error("Vui lòng chỉ thả file Excel (.xlsx, .xls)");
        }
    };

    const saveBulkData = async () => {
        // Chỉ lưu các dòng hợp lệ
        const validItems = excelPreviewData.filter(i => i.status === "valid");
        if (validItems.length === 0) {
            toast.warning("Không có dữ liệu hợp lệ để lưu."); return;
        }

        const deviatedItems = validItems.filter(i => i.hasDeviation);
        if (deviatedItems.length > 0) {
            if (!window.confirm(`Phát hiện ${deviatedItems.length} phòng có chỉ số cũ (Điện/Nước) bị thay đổi so với hệ thống.\nBạn có chắc chắn muốn dùng các chỉ số này và lưu hóa đơn không?`)) return;
        } else {
            if (!window.confirm(`Xác nhận lưu ${validItems.length} hóa đơn hợp lệ?`)) return;
        }

        setIsProcessing(true);

        try {
            const qExisting = query(
                collection(db, "bills"), where("houseId", "==", selectedHouseId),
                where("thang", "==", thang), where("nam", "==", nam)
            );
            const existingDocs = await getDocs(qExisting);
            const existingMap = {};
            existingDocs.forEach(d => { existingMap[d.data().roomId] = d.id; });

            // Use chunked batch to avoid Firestore 500-operation limit
            const batch = createChunkedBatch();

            validItems.forEach(({ data }) => {
                const existingBillId = existingMap[data.roomId];
                const billRef = existingBillId ? doc(db, "bills", existingBillId) : doc(collection(db, "bills"));
                const payload = {
                    ...data,
                    thang,
                    nam,
                    ownerId: currentUser.uid,
                    updatedAt: Timestamp.now()
                };
                if (!existingBillId) {
                    payload.createdAt = Timestamp.now();
                }

                batch.set(billRef, payload, { merge: true });

                const roomRef = doc(db, "rooms", data.roomId);
                batch.update(roomRef, { chiSoDienCu: data.chiSoDienMoi, chiSoNuocCu: data.chiSoNuocMoi });
            });

            await batch.commit();
            toast.success(`Đã xử lý xong ${validItems.length} phòng!`);

            setExcelPreviewData([]); setExcelFile(null);
            // Refresh Rooms
            const q = query(collection(db, "rooms"), where("houseId", "==", selectedHouseId));
            const snapshot = await getDocs(q);
            const newData = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
            newData.sort((a, b) => String(a.soPhong).localeCompare(String(b.soPhong), undefined, { numeric: true }));
            setRooms(newData);
        } catch (error) {
            console.error(error); toast.error("Lỗi: " + error.message);
        } finally {
            setIsProcessing(false);
        }
    };

    // ==========================================
    // 7. RENDER GIAO DIỆN
    // ==========================================
    return (
        <div className="section-card">
            <div className="relative flex flex-col md:flex-row items-center justify-center mb-6">
                <h2 className="page-title border-none mb-0">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 text-primary inline-block mr-2">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                    </svg>
                    Tính tiền phòng
                </h2>
            </div>

            {/* FILTER CHUNG */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div className="form-group">
                    <label className="form-label">Tháng & Năm</label>
                    <div className="relative">
                        <DatePicker selected={selectedDate} onChange={(date) => setSelectedDate(date)} dateFormat="MM/yyyy" showMonthYearPicker showFullMonthYearPicker className="form-input max-w-xs" wrapperClassName="w-full" />
                    </div>
                </div>

                <div className="form-group">
                    <label className="form-label">Chọn nhà trọ</label>
                    <select className="form-input max-w-md" value={selectedHouseId} onChange={(e) => { setSelectedHouseId(e.target.value); setSelectedRoom(null); setTongTien(null); setExcelPreviewData([]); setExcelFile(null); }}>
                        <option value="">-- Chọn nhà trọ --</option>
                        {houses.map((house) => (<option key={house.id} value={house.id}>{house.tenNhaTro}</option>))}
                    </select>
                </div>
            </div>

            {!selectedHouseId ? (
                <div className="text-center text-gray-500 py-10 bg-gray-50 rounded-lg border border-dashed">Vui lòng chọn nhà trọ để bắt đầu tính tiền</div>
            ) : (
                <>
                    {/* ================= LỰA CHỌN PHƯƠNG THỨC NHẬP ================= */}
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
                        <div className="flex bg-gray-100 p-1.5 rounded-xl w-fit">
                            <button onClick={() => setMode("manual")} className={`flex items-center gap-2 text-sm px-4 sm:px-6 py-2.5 rounded-lg font-bold transition-all ${mode === 'manual' ? 'shadow-sm bg-white text-primary' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-200'}`}>
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
                                </svg>
                                Nhập tay
                            </button>
                            <button onClick={() => setMode("excel")} className={`flex items-center gap-2 text-sm px-4 sm:px-6 py-2.5 rounded-lg font-bold transition-all ${mode === 'excel' ? 'shadow-sm bg-emerald-600 text-white' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-200'}`}>
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m3.75 9v6m3-3H9m1.5-12H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
                                </svg>
                                Nhập Excel
                            </button>
                        </div>
                        <Link to="/invoices" className="text-primary hover:text-primary-dark hover:underline font-medium text-sm flex items-center gap-1 bg-primary/5 px-4 py-2 rounded-lg transition-colors hover:bg-primary/10">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                            </svg>
                            Quản lý & Xem lịch sử
                        </Link>
                    </div>

                    {/* ================= MODE MANUAL ================= */}
                    {mode === 'manual' && (
                        <div className="animate-fade-in">
                            <div className="form-group mb-6">
                                <label className="form-label">Chọn phòng cần tính</label>
                                <select className="form-input max-w-md" value={selectedRoom?.id || ""} onChange={(e) => {
                                    const room = rooms.find((r) => r.id === e.target.value);
                                    resetManualForm();
                                    setSelectedRoom(room);
                                    setChiSoDienCuMoi(room?.chiSoDienCu ?? "");
                                    setChiSoNuocCuMoi(room?.chiSoNuocCu ?? "");
                                }}>
                                    <option value="">-- Chọn phòng --</option>
                                    {rooms.map((room) => (<option key={room.id} value={room.id}>Phòng {room.soPhong} (Cũ: {room.chiSoDienCu} - {room.chiSoNuocCu})</option>))}
                                </select>
                            </div>

                            {selectedRoom && (
                                <div className="bg-white rounded-lg">
                                    <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 mb-6 grid grid-cols-1 md:grid-cols-3 gap-4 text-center items-center">
                                        <div>
                                            <span className="block text-xs text-primary font-bold uppercase mb-1">Giá thuê</span>
                                            <span className="font-bold text-gray-800">{formatCurrency(selectedRoom.giaPhong)}</span>
                                        </div>
                                        <div className="text-left w-full flex flex-col items-center">
                                            <Input label="Điện cũ (Sửa)" type="number" value={chiSoDienCuMoi} onChange={(e) => setChiSoDienCuMoi(e.target.value)} placeholder="Nhập số..." className="w-full max-w-[150px]" />
                                        </div>
                                        <div className="text-left w-full flex flex-col items-center">
                                            <Input label="Nước cũ (Sửa)" type="number" value={chiSoNuocCuMoi} onChange={(e) => setChiSoNuocCuMoi(e.target.value)} placeholder="Nhập số..." className="w-full max-w-[150px]" />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
                                        <Input label="Điện mới" type="number" value={chiSoDienMoi} onChange={(e) => setChiSoDienMoi(e.target.value)} placeholder="Nhập số mới..." className="max-w-xs" />
                                        <Input label="Nước mới" type="number" value={chiSoNuocMoi} onChange={(e) => setChiSoNuocMoi(e.target.value)} placeholder="Nhập số mới..." className="max-w-xs" />
                                    </div>
                                    <div className="mb-6 p-4 border rounded-lg bg-gray-50">
                                        <div className="flex items-center mb-3">
                                            <input type="checkbox" id="manualAdj" checked={hasAdjustment} onChange={() => setHasAdjustment(!hasAdjustment)} className="w-4 h-4 text-primary rounded cursor-pointer" />
                                            <label htmlFor="manualAdj" className="ml-2 text-sm font-medium text-gray-700 cursor-pointer">Điều chỉnh (Thêm / Bớt tiền)</label>
                                        </div>
                                        {hasAdjustment && (
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in">
                                                <Input placeholder="Lý do" value={adjustmentNote} onChange={e => setAdjustmentNote(e.target.value)} />
                                                <Input placeholder="Số tiền" value={adjustmentAmountFormatted} onChange={e => handleFormattedInputChange(e.target.value)} onBlur={() => setAdjustmentAmountFormatted(formatCurrency(adjustmentAmount))} />
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex justify-center mt-6">
                                        <Button onClick={tinhTienThuCong} className="w-full max-w-sm">Tính tiền ngay</Button>
                                    </div>
                                </div>
                            )}

                            {tongTien && (
                                <div className="border-t-2 border-dashed border-gray-200 pt-6 mt-6 animate-fade-in-up">
                                    <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm relative overflow-hidden">
                                        <h4 className="font-bold text-center text-gray-800 text-lg mb-6 pb-2 border-b">HÓA ĐƠN TẠM TÍNH</h4>
                                        <div className="space-y-3 text-sm text-gray-600">
                                            <div className="flex justify-between"><span>Tiền phòng</span><b className="text-gray-900">{formatCurrency(tongTien.tienPhong)}</b></div>
                                            <div className="flex justify-between"><span>Điện ({tongTien.chiSoDienMoi - tongTien.chiSoDienCu} số)</span><b className="text-gray-900">{formatCurrency(tongTien.tienDien)}</b></div>
                                            <div className="flex justify-between"><span>Nước ({tongTien.chiSoNuocMoi - tongTien.chiSoNuocCu} khối)</span><b className="text-gray-900">{formatCurrency(tongTien.tienNuoc)}</b></div>
                                            <div className="flex justify-between"><span>Dịch vụ</span><b className="text-gray-900">{formatCurrency(tongTien.tienRac + tongTien.tienInternet)}</b></div>
                                            {tongTien.adjustmentAmount !== 0 && (
                                                <div className={`flex justify-between font-bold ${tongTien.adjustmentAmount > 0 ? 'text-orange-600' : 'text-green-600'}`}>
                                                    <span>{tongTien.adjustmentNote}</span><span>{formatCurrency(tongTien.adjustmentAmount)}</span>
                                                </div>
                                            )}
                                            <div className="flex justify-between text-xl font-bold text-primary-dark border-t pt-3 mt-3"><span>TỔNG CỘNG</span><span>{formatCurrency(tongTien.tongTien)} đ</span></div>
                                        </div>
                                        <div className="flex justify-center mt-6">
                                            <Button onClick={luuHoaDonThuCong} variant="success" className="w-full max-w-sm" disabled={isProcessing}>
                                                {isProcessing ? "Đang xử lý..." : "Lưu & Cập nhật"}
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* ================= MODE EXCEL ================= */}
                    {mode === 'excel' && (
                        <div className="animate-fade-in space-y-6">
                            <div className="bg-emerald-50 border border-emerald-100 p-5 rounded-xl flex items-center justify-between">
                                <div>
                                    <h4 className="font-bold text-emerald-900 mb-1">Bước 1: Tải file mẫu</h4>
                                    <p className="text-sm text-emerald-700">Điền chỉ số mới vào file này.</p>
                                </div>
                                <Button onClick={downloadTemplate} variant="secondary" className="border-emerald-200 text-emerald-700 hover:bg-emerald-100">
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" /></svg>
                                    Tải file mẫu
                                </Button>
                            </div>

                            <div
                                className={`border-2 border-dashed rounded-2xl p-10 transition-all duration-300 flex flex-col items-center justify-center text-center cursor-pointer relative min-h-[200px] shadow-sm hover:shadow-md
                            ${isDragging ? "border-emerald-500 bg-emerald-50 scale-[1.02] ring-4 ring-emerald-500/20" : "border-gray-300 bg-white hover:border-emerald-400 hover:bg-emerald-50/30"}
                        `}
                                onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop}
                            >
                                {isReadingFile ? (
                                    <div className="flex flex-col items-center animate-fade-in">
                                        <svg className="animate-spin h-10 w-10 text-primary mb-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        <span className="text-primary font-bold">Đang đọc file...</span>
                                    </div>
                                ) : (
                                    <>
                                        <input type="file" accept=".xlsx, .xls" onChange={(e) => processExcelFile(e.target.files[0])} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                                        <div className="pointer-events-none">
                                            <div className="bg-primary/20 text-primary w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" /></svg>
                                            </div>
                                            <h4 className="font-bold text-gray-800 text-lg">{excelFile ? excelFile.name : "Kéo thả file Excel vào đây"}</h4>
                                            <p className="text-sm text-gray-500 mt-1">{excelFile ? "Thả file khác để thay đổi" : "Hoặc bấm vào để chọn file từ máy tính"}</p>
                                        </div>
                                    </>
                                )}
                            </div>

                            {excelPreviewData.length > 0 && (
                                <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden animate-fade-in-up">
                                    <div className="p-5 border-b bg-gray-50 flex flex-col md:flex-row justify-between items-center gap-4">
                                        <div className="flex items-center gap-3">
                                            <div className="bg-primary text-white font-bold w-8 h-8 flex items-center justify-center rounded-full">3</div>
                                            <h4 className="font-bold text-gray-800">Kiểm tra & Xác nhận</h4>
                                        </div>
                                        <div className="flex gap-2 text-sm">
                                            <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full font-medium">Hợp lệ: {excelPreviewData.filter(i => i.status === 'valid').length}</span>
                                            <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full font-medium">Chưa nhập: {excelPreviewData.filter(i => i.status === 'missing').length}</span>
                                            <span className="px-3 py-1 bg-red-100 text-red-800 rounded-full font-medium">Lỗi: {excelPreviewData.filter(i => i.status === 'error').length}</span>
                                        </div>
                                    </div>

                                    <div className="overflow-x-auto">
                                        <table className="w-full text-sm text-left text-gray-600">
                                            <thead className="text-xs text-gray-500 uppercase bg-gray-50 border-b">
                                                <tr>
                                                    <th className="px-6 py-4 font-bold text-center">Phòng</th>
                                                    <th className="px-6 py-4 font-bold">Điện (Cũ → Mới)</th>
                                                    <th className="px-6 py-4 font-bold">Nước (Cũ → Mới)</th>
                                                    <th className="px-6 py-4 font-bold">Điều chỉnh & Lý do</th>
                                                    <th className="px-6 py-4 font-bold">Tổng Cộng</th>
                                                    <th className="px-6 py-4 font-bold text-center">Trạng thái</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-100">
                                                {excelPreviewData.map((item, index) => (
                                                    <tr key={index} className={`hover:bg-gray-50 transition-colors ${item.status === 'error' ? 'bg-red-50' : item.status === 'missing' ? 'bg-yellow-50' : ''}`}>

                                                        {/* CỘT PHÒNG: Canh giữa, style Badge */}
                                                        <td className="px-6 py-4 font-bold text-gray-900 text-center">
                                                            <span className="inline-block bg-white text-primary px-3 py-1 rounded-lg border border-primary/20 shadow-sm">
                                                                {item.data.soPhong}
                                                            </span>
                                                        </td>

                                                        {item.status === 'valid' ? (
                                                            <>
                                                                <td className="px-6 py-4">
                                                                    <div className="flex flex-col gap-1">
                                                                        <div className="flex items-center gap-2 text-xs text-gray-500">
                                                                            <span>Điện:</span>
                                                                            <span className="font-medium text-gray-700">
                                                                                <span className={item.data.originalChiSoDienCu !== undefined && item.data.chiSoDienCu !== parseFloat(item.data.originalChiSoDienCu) ? "text-orange-500 font-bold" : ""}>{item.data.chiSoDienCu}</span>
                                                                                → <b className="text-primary">{item.data.chiSoDienMoi}</b>
                                                                            </span>
                                                                            {item.data.originalChiSoDienCu !== undefined && item.data.chiSoDienCu !== parseFloat(item.data.originalChiSoDienCu) && (
                                                                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 text-orange-500" title={`Chỉ số hệ thống gốc: ${item.data.originalChiSoDienCu}`}>
                                                                                    <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                                                                                </svg>
                                                                            )}
                                                                        </div>
                                                                        <span className="text-xs text-gray-400">Tiêu thụ: {item.data.chiSoDienMoi - item.data.chiSoDienCu} kWh</span>
                                                                    </div>
                                                                </td>
                                                                <td className="px-6 py-4">
                                                                    <div className="flex flex-col gap-1">
                                                                        <div className="flex items-center gap-2 text-xs text-gray-500">
                                                                            <span>Nước:</span>
                                                                            <span className="font-medium text-gray-700">
                                                                                <span className={item.data.originalChiSoNuocCu !== undefined && item.data.chiSoNuocCu !== parseFloat(item.data.originalChiSoNuocCu) ? "text-orange-500 font-bold" : ""}>{item.data.chiSoNuocCu}</span>
                                                                                → <b className="text-primary">{item.data.chiSoNuocMoi}</b>
                                                                            </span>
                                                                            {item.data.originalChiSoNuocCu !== undefined && item.data.chiSoNuocCu !== parseFloat(item.data.originalChiSoNuocCu) && (
                                                                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 text-orange-500" title={`Chỉ số hệ thống gốc: ${item.data.originalChiSoNuocCu}`}>
                                                                                    <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                                                                                </svg>
                                                                            )}
                                                                        </div>
                                                                        <span className="text-xs text-gray-400">Tiêu thụ: {item.data.chiSoNuocMoi - item.data.chiSoNuocCu} m³</span>
                                                                    </div>
                                                                </td>
                                                                <td className="px-6 py-4">
                                                                    {item.data.adjustmentAmount !== 0 ? (
                                                                        <div className="flex flex-col">
                                                                            <span className={`font-bold ${item.data.adjustmentAmount > 0 ? "text-orange-600" : "text-emerald-600"}`}>
                                                                                {formatCurrency(item.data.adjustmentAmount)}
                                                                            </span>
                                                                            <span className="text-xs text-gray-500 italic">{item.data.adjustmentNote}</span>
                                                                        </div>
                                                                    ) : <span className="text-gray-400">-</span>}
                                                                </td>
                                                                <td className="px-6 py-4 font-bold text-primary-dark text-base">
                                                                    {formatCurrency(item.data.tongTien)}
                                                                </td>
                                                            </>
                                                        ) : (
                                                            <td colSpan="4" className="px-6 py-4 italic text-sm">
                                                                {item.status === 'missing' ? (
                                                                    <span className="text-yellow-600">Chưa có dữ liệu trong file Excel</span>
                                                                ) : (
                                                                    <span className="text-red-600 font-medium">Lỗi logic: {item.error}</span>
                                                                )}
                                                            </td>
                                                        )}

                                                        <td className="px-6 py-4 text-center">
                                                            {item.status === 'valid' && <span className="inline-flex px-2 py-1 rounded-md text-xs font-bold bg-green-100 text-green-700 border border-green-200">HỢP LỆ</span>}
                                                            {item.status === 'missing' && <span className="inline-flex px-2 py-1 rounded-md text-xs font-bold bg-yellow-100 text-yellow-700 border border-yellow-200">CHƯA NHẬP</span>}
                                                            {item.status === 'error' && <span className="inline-flex px-2 py-1 rounded-md text-xs font-bold bg-red-100 text-red-700 border border-red-200">LỖI</span>}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                    <div className="p-4 bg-gray-50 border-t flex justify-end">
                                        <Button onClick={saveBulkData} variant="success" disabled={isProcessing || excelPreviewData.filter(i => i.status === 'valid').length === 0}>
                                            {isProcessing ? "Đang lưu..." : `Lưu ${excelPreviewData.filter(i => i.status === 'valid').length} hóa đơn hợp lệ`}
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </>
            )}
        </div>
    );
}

export default BillingCalculator;