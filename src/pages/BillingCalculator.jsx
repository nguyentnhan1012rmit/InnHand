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
import { Link } from "react-router-dom";
import ConfirmModal from "../components/ui/ConfirmModal";
import { useConfirm } from "../hooks/useConfirm";

// Sub-components (extracted for maintainability — P2 #16)
import ManualBillingForm from "../components/billing/ManualBillingForm";
import BillPreviewCard from "../components/billing/BillPreviewCard";
import ExcelBillingSection from "../components/billing/ExcelBillingSection";

function BillingCalculator() {
    const { currentUser } = useAuth();
    const { confirmState, showConfirm, hideConfirm } = useConfirm();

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
    const [isReadingFile, setIsReadingFile] = useState(false);

    // ==========================================
    // 1. DATA FETCHING
    // ==========================================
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

    useEffect(() => {
        const fetchRooms = async () => {
            if (!selectedHouseId) return;
            try {
                const house = houses.find((h) => h.id === selectedHouseId);
                setHouseData(house);
                const q = query(collection(db, "rooms"), where("houseId", "==", selectedHouseId));
                const snapshot = await getDocs(q);
                const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
                data.sort((a, b) => String(a.soPhong).localeCompare(String(b.soPhong), undefined, { numeric: true }));
                setRooms(data);
            } catch (error) {
                console.error("Lỗi lấy phòng:", error);
            }
        };
        fetchRooms();
    }, [selectedHouseId, houses]);

    // ==========================================
    // 2. MANUAL BILLING LOGIC
    // ==========================================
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

        const doCalculation = () => {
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

        if (isDienCuChanged || isNuocCuChanged) {
            showConfirm({
                title: "Chỉ số cũ đã thay đổi",
                message: `Điện: ${selectedRoom.chiSoDienCu} -> ${chiSoDienCuMoi}\nNước: ${selectedRoom.chiSoNuocCu} -> ${chiSoNuocCuMoi}\nBạn có chắc chắn muốn dùng chỉ số thay đổi này?`,
                confirmText: "Tiếp tục tính",
                variant: "warning",
                onConfirm: () => { hideConfirm(); doCalculation(); }
            });
        } else {
            doCalculation();
        }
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
            const billPayload = {
                ...tongTien,
                thang,
                nam,
                ownerId: currentUser.uid,
                createdAt: Timestamp.now()
            };

            if (!snapshotCheck.empty) {
                showConfirm({
                    title: "Hóa đơn đã tồn tại",
                    message: `Phòng ${selectedRoom.soPhong} đã có hóa đơn tháng ${thang}/${nam}. Cập nhật đè lên?`,
                    confirmText: "Cập nhật đè",
                    variant: "warning",
                    onConfirm: async () => {
                        hideConfirm();
                        try {
                            const oldId = snapshotCheck.docs[0].id;
                            await updateDoc(doc(db, "bills", oldId), {
                                ...tongTien, thang, nam,
                                ownerId: currentUser.uid,
                                updatedAt: Timestamp.now()
                            });
                            await updateDoc(doc(db, "rooms", selectedRoom.id), {
                                chiSoDienCu: parseFloat(chiSoDienMoi),
                                chiSoNuocCu: parseFloat(chiSoNuocMoi),
                            });
                            toast.success("Đã cập nhật hóa đơn!");
                            resetManualForm();
                            setSelectedRoom(null);
                        } catch (err) {
                            toast.error("Lỗi: " + err.message);
                        } finally {
                            setIsProcessing(false);
                        }
                    }
                });
                setIsProcessing(false);
                return;
            }

            await addDoc(collection(db, "bills"), billPayload);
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
    // 3. EXCEL BILLING LOGIC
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
        setIsReadingFile(true);
        setTimeout(() => {
            const reader = new FileReader();
            reader.onload = (evt) => {
                const bstr = evt.target.result;
                const workbook = XLSX.read(bstr, { type: "binary" });
                const wsname = workbook.SheetNames[0];
                const ws = workbook.Sheets[wsname];
                const excelData = XLSX.utils.sheet_to_json(ws);

                const processed = rooms.map((room) => {
                    const roomNameSystem = String(room.soPhong).trim();
                    const row = excelData.find(r => String(r["Số Phòng"] || "").trim() === roomNameSystem);
                    if (!row) return { status: "missing", data: { ...room, soPhong: room.soPhong } };

                    const dienCuExcel = row["Điện Cũ"] !== undefined && row["Điện Cũ"] !== "" ? parseFloat(row["Điện Cũ"]) : parseFloat(room.chiSoDienCu);
                    const nuocCuExcel = row["Nước Cũ"] !== undefined && row["Nước Cũ"] !== "" ? parseFloat(row["Nước Cũ"]) : parseFloat(room.chiSoNuocCu);
                    const dienMoi = row["Điện Mới"];
                    const nuocMoi = row["Nước Mới"];
                    const adjAmount = row["Điều chỉnh (Thêm/Bớt)"];
                    const adjNote = row["Ghi chú điều chỉnh"];

                    if (dienMoi === undefined || nuocMoi === undefined || String(dienMoi).trim() === "") {
                        return { status: "missing", data: { ...room, soPhong: room.soPhong } };
                    }

                    const tempRoom = { ...room, chiSoDienCu: dienCuExcel, chiSoNuocCu: nuocCuExcel };
                    const isDienCuDeviated = dienCuExcel !== parseFloat(room.chiSoDienCu);
                    const isNuocCuDeviated = nuocCuExcel !== parseFloat(room.chiSoNuocCu);
                    const hasDeviation = isDienCuDeviated || isNuocCuDeviated;
                    const result = calculateBillLogic(tempRoom, houseData, dienMoi, nuocMoi, adjAmount, adjNote);

                    if (result.isValid) {
                        return { status: "valid", hasDeviation, ...result, data: { ...result.data, originalChiSoDienCu: room.chiSoDienCu, originalChiSoNuocCu: room.chiSoNuocCu } };
                    } else {
                        return { status: "error", hasDeviation, ...result, data: { ...result.data, originalChiSoDienCu: room.chiSoDienCu, originalChiSoNuocCu: room.chiSoNuocCu } };
                    }
                });

                setExcelPreviewData(processed);
                setIsReadingFile(false);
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
        const validItems = excelPreviewData.filter(i => i.status === "valid");
        if (validItems.length === 0) { toast.warning("Không có dữ liệu hợp lệ để lưu."); return; }

        const deviatedItems = validItems.filter(i => i.hasDeviation);
        const confirmMessage = deviatedItems.length > 0
            ? `Phát hiện ${deviatedItems.length} phòng có chỉ số cũ bị thay đổi so với hệ thống.\nBạn có chắc chắn muốn lưu?`
            : `Xác nhận lưu ${validItems.length} hóa đơn hợp lệ?`;

        showConfirm({
            title: deviatedItems.length > 0 ? "Chỉ số cũ đã thay đổi" : "Xác nhận lưu hóa đơn",
            message: confirmMessage,
            confirmText: `Lưu ${validItems.length} hóa đơn`,
            variant: deviatedItems.length > 0 ? "warning" : "primary",
            onConfirm: async () => {
                hideConfirm();
                setIsProcessing(true);
                try {
                    const qExisting = query(
                        collection(db, "bills"), where("houseId", "==", selectedHouseId),
                        where("thang", "==", thang), where("nam", "==", nam)
                    );
                    const existingDocs = await getDocs(qExisting);
                    const existingMap = {};
                    existingDocs.forEach(d => { existingMap[d.data().roomId] = d.id; });

                    const batch = createChunkedBatch();
                    validItems.forEach(({ data }) => {
                        const existingBillId = existingMap[data.roomId];
                        const billRef = existingBillId ? doc(db, "bills", existingBillId) : doc(collection(db, "bills"));
                        const payload = {
                            ...data, thang, nam,
                            ownerId: currentUser.uid,
                            updatedAt: Timestamp.now()
                        };
                        if (!existingBillId) payload.createdAt = Timestamp.now();
                        batch.set(billRef, payload, { merge: true });
                        batch.update(doc(db, "rooms", data.roomId), { chiSoDienCu: data.chiSoDienMoi, chiSoNuocCu: data.chiSoNuocMoi });
                    });

                    await batch.commit();
                    toast.success(`Đã xử lý xong ${validItems.length} phòng!`);
                    setExcelPreviewData([]); setExcelFile(null);

                    // Refresh rooms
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
            }
        });
    };

    // ==========================================
    // 4. RENDER
    // ==========================================
    return (
        <>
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
                    <label className="form-label">Tháng &amp; Năm</label>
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
                    {/* MODE TOGGLE */}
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
                            Quản lý &amp; Xem lịch sử
                        </Link>
                    </div>

                    {/* MODE: MANUAL */}
                    {mode === 'manual' && (
                        <>
                            <ManualBillingForm
                                rooms={rooms}
                                selectedRoom={selectedRoom}
                                setSelectedRoom={setSelectedRoom}
                                resetManualForm={resetManualForm}
                                chiSoDienCuMoi={chiSoDienCuMoi}
                                setChiSoDienCuMoi={setChiSoDienCuMoi}
                                chiSoNuocCuMoi={chiSoNuocCuMoi}
                                setChiSoNuocCuMoi={setChiSoNuocCuMoi}
                                chiSoDienMoi={chiSoDienMoi}
                                setChiSoDienMoi={setChiSoDienMoi}
                                chiSoNuocMoi={chiSoNuocMoi}
                                setChiSoNuocMoi={setChiSoNuocMoi}
                                hasAdjustment={hasAdjustment}
                                setHasAdjustment={setHasAdjustment}
                                adjustmentNote={adjustmentNote}
                                setAdjustmentNote={setAdjustmentNote}
                                adjustmentAmountFormatted={adjustmentAmountFormatted}
                                handleFormattedInputChange={handleFormattedInputChange}
                                adjustmentAmount={adjustmentAmount}
                                onFormatBlur={() => setAdjustmentAmountFormatted(formatCurrency(adjustmentAmount))}
                                onCalculate={tinhTienThuCong}
                            />
                            <BillPreviewCard
                                tongTien={tongTien}
                                onSave={luuHoaDonThuCong}
                                isProcessing={isProcessing}
                            />
                        </>
                    )}

                    {/* MODE: EXCEL */}
                    {mode === 'excel' && (
                        <ExcelBillingSection
                            downloadTemplate={downloadTemplate}
                            processExcelFile={processExcelFile}
                            excelFile={excelFile}
                            isDragging={isDragging}
                            isReadingFile={isReadingFile}
                            onDragOver={onDragOver}
                            onDragLeave={onDragLeave}
                            onDrop={onDrop}
                            excelPreviewData={excelPreviewData}
                            saveBulkData={saveBulkData}
                            isProcessing={isProcessing}
                        />
                    )}
                </>
            )}
        </div>

        {/* Confirm Modal */}
        <ConfirmModal {...confirmState} onCancel={hideConfirm} />
        </>
    );
}

export default BillingCalculator;