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
import { unformatCurrency } from "../utils/formatters";
import { useAuth } from "../context/AuthContext";
import * as XLSX from "xlsx";
import { calculateBillLogic } from "../utils/billingLogic";
import Button from "../components/ui/Button";
import { Link } from "react-router-dom";
import ConfirmModal from "../components/ui/ConfirmModal";
import { useConfirm } from "../hooks/useConfirm";
import { useHouses } from "../hooks/useHouses";

// Sub-components (extracted for maintainability — P2 #16)
import ManualBillingForm from "../components/billing/ManualBillingForm";
import BillPreviewCard from "../components/billing/BillPreviewCard";
import ExcelBillingSection from "../components/billing/ExcelBillingSection";
import QuickGridBilling from "../components/billing/QuickGridBilling";

/**
 * Tải toàn bộ hóa đơn của một nhà trọ trong tháng/năm, trả về map { roomId: bill } (lấy bản mới nhất).
 */
const loadMonthBillsMap = async (houseId, thang, nam) => {
    const q = query(
        collection(db, "bills"),
        where("houseId", "==", houseId),
        where("thang", "==", thang),
        where("nam", "==", nam)
    );
    const snapshot = await getDocs(q);
    const map = {};
    snapshot.docs.forEach((d) => {
        const bill = { id: d.id, ...d.data() };
        const current = map[bill.roomId];
        const billTime = bill.createdAt?.toDate?.() || 0;
        const currentTime = current?.createdAt?.toDate?.() || 0;
        if (!current || billTime > currentTime) {
            map[bill.roomId] = bill;
        }
    });
    return map;
};

// Thông tin khách thuê được lưu kèm hóa đơn (phục vụ gửi Zalo nhanh)
const tenantSnapshot = (room) => ({
    tenKhach: room?.tenKhach || "",
    soDienThoai: room?.soDienThoai || "",
});

function BillingCalculator() {
    const { currentUser } = useAuth();
    const { confirmState, showConfirm, hideConfirm } = useConfirm();
    const { houses } = useHouses();

    // --- STATE CHUNG ---
    const [selectedHouseId, setSelectedHouseId] = useState("");
    const [houseData, setHouseData] = useState(null);
    const [rooms, setRooms] = useState([]);

    const [selectedDate, setSelectedDate] = useState(new Date());
    const thang = selectedDate.getMonth() + 1;
    const nam = selectedDate.getFullYear();
    const [isProcessing, setIsProcessing] = useState(false);
    const [mode, setMode] = useState("grid"); // 'grid' | 'manual' | 'excel'

    // --- HÓA ĐƠN ĐÃ CÓ TRONG THÁNG ---
    const [monthBillsMap, setMonthBillsMap] = useState({});
    const [loadingMonthBills, setLoadingMonthBills] = useState(false);
    const [gridVersion, setGridVersion] = useState(0);

    // --- STATE MANUAL (NHẬP TAY) ---
    const [selectedRoom, setSelectedRoom] = useState(null);
    const [editingBill, setEditingBill] = useState(null);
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

    useEffect(() => {
        let cancelled = false;
        const run = async () => {
            if (!selectedHouseId) {
                setMonthBillsMap({});
                return;
            }
            setLoadingMonthBills(true);
            try {
                const map = await loadMonthBillsMap(selectedHouseId, thang, nam);
                if (!cancelled) {
                    setMonthBillsMap(map);
                    setGridVersion((v) => v + 1);
                }
            } catch (error) {
                console.error("Lỗi tải hóa đơn tháng:", error);
            } finally {
                if (!cancelled) setLoadingMonthBills(false);
            }
        };
        run();
        return () => { cancelled = true; };
    }, [selectedHouseId, thang, nam]);

    const refreshAfterSave = async () => {
        const [roomSnap, map] = await Promise.all([
            getDocs(query(collection(db, "rooms"), where("houseId", "==", selectedHouseId))),
            loadMonthBillsMap(selectedHouseId, thang, nam),
        ]);
        const newRooms = roomSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
        newRooms.sort((a, b) => String(a.soPhong).localeCompare(String(b.soPhong), undefined, { numeric: true }));
        setRooms(newRooms);
        setMonthBillsMap(map);
        setGridVersion((v) => v + 1);
    };

    // ==========================================
    // 2. MANUAL BILLING LOGIC
    // ==========================================
    const resetManualForm = () => {
        setEditingBill(null);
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
        const raw = unformatCurrency(input);
        setAdjustmentAmountFormatted(raw);
        const parsed = parseFloat(raw);
        setAdjustmentAmount(isNaN(parsed) ? 0 : parsed);
    };

    // Chọn phòng ở chế độ Nhập tay: nếu đã có hóa đơn tháng này -> nạp lại dữ liệu (chế độ cập nhật)
    const handleSelectManualRoom = (room) => {
        resetManualForm();
        setSelectedRoom(room || null);
        if (!room) return;
        const existing = monthBillsMap[room.id];
        if (existing) {
            setEditingBill(existing);
            setChiSoDienCuMoi(existing.chiSoDienCu ?? "");
            setChiSoNuocCuMoi(existing.chiSoNuocCu ?? "");
            setChiSoDienMoi(existing.chiSoDienMoi ?? "");
            setChiSoNuocMoi(existing.chiSoNuocMoi ?? "");
            const adj = Number(existing.adjustmentAmount) || 0;
            if (adj !== 0) {
                setHasAdjustment(true);
                setAdjustmentAmount(adj);
                setAdjustmentAmountFormatted(String(adj));
                setAdjustmentNote(existing.adjustmentNote || "");
            }
        } else {
            setChiSoDienCuMoi(room.chiSoDienCu ?? "");
            setChiSoNuocCuMoi(room.chiSoNuocCu ?? "");
        }
    };

    const tinhTienThuCong = () => {
        if (!selectedRoom || !houseData) return;
        if (hasAdjustment && !adjustmentNote.trim()) {
            toast.warning("Vui lòng nhập lý do điều chỉnh");
            return;
        }

        // Mốc so sánh: hóa đơn đã có trong tháng (chế độ cập nhật) hoặc chỉ số hiện tại của phòng
        const baseline = editingBill || selectedRoom;
        const isDienCuChanged = parseFloat(chiSoDienCuMoi) !== parseFloat(baseline.chiSoDienCu);
        const isNuocCuChanged = parseFloat(chiSoNuocCuMoi) !== parseFloat(baseline.chiSoNuocCu);

        const doCalculation = () => {
            const tempRoom = {
                ...selectedRoom,
                chiSoDienCu: chiSoDienCuMoi !== "" ? parseFloat(chiSoDienCuMoi) : parseFloat(baseline.chiSoDienCu),
                chiSoNuocCu: chiSoNuocCuMoi !== "" ? parseFloat(chiSoNuocCuMoi) : parseFloat(baseline.chiSoNuocCu)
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
                message: `Điện: ${baseline.chiSoDienCu} -> ${chiSoDienCuMoi}\nNước: ${baseline.chiSoNuocCu} -> ${chiSoNuocCuMoi}\nBạn có chắc chắn muốn dùng chỉ số thay đổi này?`,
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
                ...tenantSnapshot(selectedRoom),
                thang,
                nam,
                ownerId: currentUser.uid,
                status: "unpaid",
                paidAt: null,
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
                                ...tenantSnapshot(selectedRoom),
                                ownerId: currentUser.uid,
                                updatedAt: Timestamp.now()
                            });
                            const newDienCu = parseFloat(chiSoDienMoi);
                            const newNuocCu = parseFloat(chiSoNuocMoi);
                            await updateDoc(doc(db, "rooms", selectedRoom.id), {
                                chiSoDienCu: newDienCu,
                                chiSoNuocCu: newNuocCu,
                            });
                            toast.success("Đã cập nhật hóa đơn!");
                            resetManualForm();
                            setSelectedRoom(null);
                            await refreshAfterSave();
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

            const newDienCu = parseFloat(chiSoDienMoi);
            const newNuocCu = parseFloat(chiSoNuocMoi);
            await addDoc(collection(db, "bills"), billPayload);
            await updateDoc(doc(db, "rooms", selectedRoom.id), {
                chiSoDienCu: newDienCu,
                chiSoNuocCu: newNuocCu,
            });
            toast.success("Đã lưu thành công!");
            resetManualForm();
            setSelectedRoom(null);
            await refreshAfterSave();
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
        const data = rooms.map(room => {
            const existing = monthBillsMap[room.id];
            return {
                "Số Phòng": room.soPhong,
                "Giá Phòng": room.giaPhong,
                "Điện Cũ": existing ? existing.chiSoDienCu : room.chiSoDienCu,
                "Nước Cũ": existing ? existing.chiSoNuocCu : room.chiSoNuocCu,
                "Điện Mới": existing ? existing.chiSoDienMoi : "",
                "Nước Mới": existing ? existing.chiSoNuocMoi : "",
                "Điều chỉnh (Thêm/Bớt)": existing ? (existing.adjustmentAmount || 0) : 0,
                "Ghi chú điều chỉnh": existing ? (existing.adjustmentNote || "") : ""
            };
        });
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

                    // Mốc chỉ số cũ: ưu tiên hóa đơn đã có trong tháng (tránh lấy nhầm chỉ số mới làm chỉ số cũ)
                    const existing = monthBillsMap[room.id];
                    const baseDienCu = existing ? existing.chiSoDienCu : room.chiSoDienCu;
                    const baseNuocCu = existing ? existing.chiSoNuocCu : room.chiSoNuocCu;

                    const dienCuExcel = row["Điện Cũ"] !== undefined && row["Điện Cũ"] !== "" ? parseFloat(row["Điện Cũ"]) : parseFloat(baseDienCu);
                    const nuocCuExcel = row["Nước Cũ"] !== undefined && row["Nước Cũ"] !== "" ? parseFloat(row["Nước Cũ"]) : parseFloat(baseNuocCu);
                    const dienMoi = row["Điện Mới"];
                    const nuocMoi = row["Nước Mới"];
                    const adjAmount = row["Điều chỉnh (Thêm/Bớt)"];
                    const adjNote = row["Ghi chú điều chỉnh"];

                    if (dienMoi === undefined || nuocMoi === undefined || String(dienMoi).trim() === "") {
                        return { status: "missing", data: { ...room, soPhong: room.soPhong } };
                    }

                    const tempRoom = { ...room, chiSoDienCu: dienCuExcel, chiSoNuocCu: nuocCuExcel };
                    const isDienCuDeviated = dienCuExcel !== parseFloat(baseDienCu);
                    const isNuocCuDeviated = nuocCuExcel !== parseFloat(baseNuocCu);
                    const hasDeviation = isDienCuDeviated || isNuocCuDeviated;
                    const result = calculateBillLogic(tempRoom, houseData, dienMoi, nuocMoi, adjAmount, adjNote);
                    const extra = { ...tenantSnapshot(room), originalChiSoDienCu: baseDienCu, originalChiSoNuocCu: baseNuocCu };

                    if (result.isValid) {
                        return { status: "valid", hasDeviation, ...result, data: { ...result.data, ...extra } };
                    } else {
                        return { status: "error", hasDeviation, ...result, data: { ...result.data, ...extra } };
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
                        // eslint-disable-next-line no-unused-vars
                        const { originalChiSoDienCu, originalChiSoNuocCu, ...billData } = data;
                        const payload = {
                            ...billData, thang, nam,
                            ownerId: currentUser.uid,
                            updatedAt: Timestamp.now()
                        };
                        if (!existingBillId) {
                            payload.createdAt = Timestamp.now();
                            payload.status = "unpaid";
                            payload.paidAt = null;
                        }
                        batch.set(billRef, payload, { merge: true });
                        batch.update(doc(db, "rooms", data.roomId), { chiSoDienCu: data.chiSoDienMoi, chiSoNuocCu: data.chiSoNuocMoi });
                    });

                    await batch.commit();
                    toast.success(`Đã xử lý xong ${validItems.length} phòng!`);
                    setExcelPreviewData([]); setExcelFile(null);
                    await refreshAfterSave();
                } catch (error) {
                    console.error(error); toast.error("Lỗi: " + error.message);
                } finally {
                    setIsProcessing(false);
                }
            }
        });
    };

    // ==========================================
    // 3b. QUICK GRID (BẢNG NHẬP NHANH)
    // ==========================================
    const saveQuickGrid = (items) => {
        if (!items.length) { toast.warning("Không có dòng nào cần lưu."); return; }
        const updateCount = items.filter(i => i.existingBillId).length;
        const newCount = items.length - updateCount;

        showConfirm({
            title: "Lưu bảng nhập nhanh",
            message: `Tạo mới ${newCount} hóa đơn${updateCount ? ` và cập nhật ${updateCount} hóa đơn đã có` : ""} cho tháng ${thang}/${nam}?`,
            confirmText: `Lưu ${items.length} hóa đơn`,
            variant: "primary",
            onConfirm: async () => {
                hideConfirm();
                setIsProcessing(true);
                try {
                    const batch = createChunkedBatch();
                    items.forEach(({ data, room, existingBillId }) => {
                        const billRef = existingBillId ? doc(db, "bills", existingBillId) : doc(collection(db, "bills"));
                        const payload = {
                            ...data,
                            ...tenantSnapshot(room),
                            thang, nam,
                            ownerId: currentUser.uid,
                            updatedAt: Timestamp.now()
                        };
                        if (!existingBillId) {
                            payload.createdAt = Timestamp.now();
                            payload.status = "unpaid";
                            payload.paidAt = null;
                        }
                        batch.set(billRef, payload, { merge: true });
                        batch.update(doc(db, "rooms", data.roomId), { chiSoDienCu: data.chiSoDienMoi, chiSoNuocCu: data.chiSoNuocMoi });
                    });
                    await batch.commit();
                    toast.success(`Đã lưu ${items.length} hóa đơn!`);
                    await refreshAfterSave();
                } catch (error) {
                    console.error(error);
                    toast.error("Lỗi: " + error.message);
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
                        <DatePicker selected={selectedDate} onChange={(date) => { if (!date) return; setSelectedDate(date); setSelectedRoom(null); resetManualForm(); setExcelPreviewData([]); setExcelFile(null); }} dateFormat="MM/yyyy" showMonthYearPicker showFullMonthYearPicker className="form-input max-w-xs" wrapperClassName="w-full" />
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
                        <div className="flex flex-wrap bg-gray-100 p-1.5 rounded-xl w-fit">
                            <button onClick={() => setMode("grid")} className={`flex items-center gap-2 text-sm px-4 sm:px-5 py-2.5 rounded-lg font-bold transition-all ${mode === 'grid' ? 'shadow-sm bg-primary text-white' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-200'}`}>
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.375 19.5h17.25m-17.25 0a1.125 1.125 0 0 1-1.125-1.125M3.375 19.5h7.5c.621 0 1.125-.504 1.125-1.125m-9.75 0V5.625m0 12.75v-1.5c0-.621.504-1.125 1.125-1.125m18.375 2.625V5.625m0 12.75c0 .621-.504 1.125-1.125 1.125m1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125m0 3.75h-7.5A1.125 1.125 0 0 1 12 18.375m9.75-12.75c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125m19.5 0v1.5c0 .621-.504 1.125-1.125 1.125M2.25 5.625v1.5c0 .621.504 1.125 1.125 1.125m0 0h17.25m-17.25 0h7.5c.621 0 1.125.504 1.125 1.125M3.375 8.25c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125m17.25-3.75h-7.5c-.621 0-1.125.504-1.125 1.125m8.625-1.125c.621 0 1.125.504 1.125 1.125v1.5c0 .621-.504 1.125-1.125 1.125m-17.25 0h7.5m-7.5 0c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125M12 10.875v-1.5m0 1.5c0 .621-.504 1.125-1.125 1.125M12 10.875c0 .621.504 1.125 1.125 1.125m-2.25 0c.621 0 1.125.504 1.125 1.125M13.125 12h7.5m-7.5 0c-.621 0-1.125.504-1.125 1.125M20.625 12c.621 0 1.125.504 1.125 1.125v1.5c0 .621-.504 1.125-1.125 1.125m-17.25 0h7.5M12 14.625v-1.5m0 1.5c0 .621-.504 1.125-1.125 1.125M12 14.625c0 .621.504 1.125 1.125 1.125m-2.25 0c.621 0 1.125.504 1.125 1.125m0 1.5v-1.5m0 0c0-.621.504-1.125 1.125-1.125m0 0h7.5" />
                                </svg>
                                Bảng nhập nhanh
                            </button>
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

                    {/* MODE: QUICK GRID */}
                    {mode === 'grid' && (
                        loadingMonthBills || !houseData ? (
                            <div className="text-center text-gray-500 py-10">Đang tải dữ liệu phòng & hóa đơn...</div>
                        ) : (
                            <QuickGridBilling
                                key={`${selectedHouseId}-${thang}-${nam}-${gridVersion}-${rooms.length}`}
                                rooms={rooms}
                                houseData={houseData}
                                existingBillsMap={monthBillsMap}
                                onSaveAll={saveQuickGrid}
                                isProcessing={isProcessing}
                                thang={thang}
                                nam={nam}
                            />
                        )
                    )}

                    {/* MODE: MANUAL */}
                    {mode === 'manual' && (
                        <>
                            <ManualBillingForm
                                rooms={rooms}
                                selectedRoom={selectedRoom}
                                onSelectRoom={handleSelectManualRoom}
                                existingBillsMap={monthBillsMap}
                                isEditingExisting={Boolean(editingBill)}
                                thang={thang}
                                nam={nam}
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