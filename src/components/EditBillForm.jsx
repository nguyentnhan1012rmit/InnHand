import React, { useState } from "react";
import { doc, updateDoc } from "firebase/firestore";
import db from "../firebaseConfig";

function EditBillForm({ bill, onClose }) {
  const [chiSoDienMoi, setChiSoDienMoi] = useState(bill.chiSoDienMoi);
  const [chiSoNuocMoi, setChiSoNuocMoi] = useState(bill.chiSoNuocMoi);
  const [adjustmentAmount, setAdjustmentAmount] = useState(bill.adjustmentAmount || 0);
  const [adjustmentNote, setAdjustmentNote] = useState(bill.adjustmentNote || "");

  const handleSave = async () => {
    try {
      await updateDoc(doc(db, "bills", bill.id), {
        chiSoDienMoi: parseFloat(chiSoDienMoi),
        chiSoNuocMoi: parseFloat(chiSoNuocMoi),
        adjustmentAmount: parseFloat(adjustmentAmount),
        adjustmentNote: adjustmentNote.trim(),
      });

      alert("✅ Đã cập nhật hóa đơn.");
      onClose(); // đóng form
    } catch (error) {
      console.error(error);
      alert("❌ Lỗi khi cập nhật.");
    }
  };

  return (
    <div className="border rounded p-3 mt-2 bg-light">
      <h5>🖉 Sửa hóa đơn phòng {bill.soPhong}</h5>

      <div className="mb-2">
        <label>Chỉ số điện mới</label>
        <input type="number" className="form-control" value={chiSoDienMoi}
               onChange={(e) => setChiSoDienMoi(e.target.value)} />
      </div>

      <div className="mb-2">
        <label>Chỉ số nước mới</label>
        <input type="number" className="form-control" value={chiSoNuocMoi}
               onChange={(e) => setChiSoNuocMoi(e.target.value)} />
      </div>

      <div className="mb-2">
        <label>Số tiền điều chỉnh</label>
        <input type="number" className="form-control" value={adjustmentAmount}
               onChange={(e) => setAdjustmentAmount(e.target.value)} />
      </div>

      <div className="mb-2">
        <label>Lý do điều chỉnh</label>
        <input type="text" className="form-control" value={adjustmentNote}
               onChange={(e) => setAdjustmentNote(e.target.value)} />
      </div>

      <button className="btn btn-success me-2" onClick={handleSave}>💾 Lưu</button>
      <button className="btn btn-secondary" onClick={onClose}>❌ Hủy</button>
    </div>
  );
}

export default EditBillForm;
