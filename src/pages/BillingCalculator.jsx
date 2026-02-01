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
    writeBatch,
    Timestamp
} from "firebase/firestore";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { toast } from "react-toastify";
import { formatCurrency, unformatCurrency } from "../utils/formatters";
import { useAuth } from "../context/AuthContext";
import * as XLSX from "xlsx";
import { calculateBillLogic } from "../utils/billingLogic";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";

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
        const result = calculateBillLogic(
            selectedRoom, houseData, chiSoDienMoi, chiSoNuocMoi,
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
                createdAt: new Date()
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
                    updatedAt: new Date()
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

                    // TH3: Tính toán -> Valid (Xanh) hoặc Error (Đỏ)
                    const result = calculateBillLogic(room, houseData, dienMoi, nuocMoi, adjAmount, adjNote);

                    if (result.isValid) {
                        return { status: "valid", ...result };
                    } else {
                        return { status: "error", ...result };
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

        if (!window.confirm(`Xác nhận lưu ${validItems.length} hóa đơn hợp lệ?`)) return;

        setIsProcessing(true);
        const batch = writeBatch(db);

        try {
            const qExisting = query(
                collection(db, "bills"), where("houseId", "==", selectedHouseId),
                where("thang", "==", thang), where("nam", "==", nam)
            );
            const existingDocs = await getDocs(qExisting);
            const existingMap = {};
            existingDocs.forEach(d => { existingMap[d.data().roomId] = d.id; });

            validItems.forEach(({ data }) => {
                const existingBillId = existingMap[data.roomId];
                const billRef = existingBillId ? doc(db, "bills", existingBillId) : doc(collection(db, "bills"));
                // Fix: Không được pass undefined vào Firestore.
                const payload = {
                    ...data,
                    thang,
                    nam,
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

                {selectedHouseId && (
                    <div className="flex bg-gray-100 p-1 rounded-lg mt-4 md:mt-0 md:absolute md:right-0">
                        <Button onClick={() => setMode("manual")} variant={mode === 'manual' ? 'primary' : 'ghost'} className="text-sm">Nhập tay</Button>
                        <Button onClick={() => setMode("excel")} variant={mode === 'excel' ? 'success' : 'ghost'} className="text-sm">Nhập Excel</Button>
                    </div>
                )}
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
                    {/* ================= MODE MANUAL ================= */}
                    {mode === 'manual' && (
                        <div className="animate-fade-in">
                            <div className="form-group mb-6">
                                <label className="form-label">Chọn phòng cần tính</label>
                                <select className="form-input max-w-md" value={selectedRoom?.id || ""} onChange={(e) => { const room = rooms.find((r) => r.id === e.target.value); resetManualForm(); setSelectedRoom(room); }}>
                                    <option value="">-- Chọn phòng --</option>
                                    {rooms.map((room) => (<option key={room.id} value={room.id}>Phòng {room.soPhong} (Cũ: {room.chiSoDienCu} - {room.chiSoNuocCu})</option>))}
                                </select>
                            </div>

                            {selectedRoom && (
                                <div className="bg-white rounded-lg">
                                    <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 mb-6 grid grid-cols-3 gap-4 text-center">
                                        <div><span className="block text-xs text-primary font-bold uppercase mb-1">Giá thuê</span><span className="font-bold text-gray-800">{formatCurrency(selectedRoom.giaPhong)}</span></div>
                                        <div><span className="block text-xs text-primary font-bold uppercase mb-1">Điện cũ</span><span className="font-bold text-gray-800">{selectedRoom.chiSoDienCu}</span></div>
                                        <div><span className="block text-xs text-primary font-bold uppercase mb-1">Nước cũ</span><span className="font-bold text-gray-800">{selectedRoom.chiSoNuocCu}</span></div>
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
                                    <Button onClick={tinhTienThuCong} fullWidth>Tính tiền ngay</Button>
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
                                        <Button onClick={luuHoaDonThuCong} variant="success" fullWidth className="mt-6" disabled={isProcessing}>
                                            {isProcessing ? "Đang xử lý..." : "Lưu & Cập nhật"}
                                        </Button>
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
                                className={`border-2 border-dashed rounded-xl p-8 transition-all duration-200 flex flex-col items-center justify-center text-center cursor-pointer relative min-h-[160px]
                            ${isDragging ? "border-primary bg-primary/5 scale-[1.01]" : "border-gray-300 bg-white hover:bg-gray-50"}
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
                                                                            <span>Điện:</span> <span className="font-medium text-gray-700">{item.data.chiSoDienCu} → <b className="text-primary">{item.data.chiSoDienMoi}</b></span>
                                                                        </div>
                                                                        <span className="text-xs text-gray-400">Tiêu thụ: {item.data.chiSoDienMoi - item.data.chiSoDienCu} kWh</span>
                                                                    </div>
                                                                </td>
                                                                <td className="px-6 py-4">
                                                                    <div className="flex flex-col gap-1">
                                                                        <div className="flex items-center gap-2 text-xs text-gray-500">
                                                                            <span>Nước:</span> <span className="font-medium text-gray-700">{item.data.chiSoNuocCu} → <b className="text-primary">{item.data.chiSoNuocMoi}</b></span>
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