import React from "react";

function InvoiceImagePreview({ bill, houseName }) {
  const {
    soPhong,
    thang,
    nam,
    tienPhong,
    tienDien,
    tienNuoc,
    tienInternet,
    tienRac,
    adjustmentAmount,
    adjustmentNote,
    tongTien,
    chiSoDienCu,
    chiSoDienMoi,
    chiSoNuocCu,
    chiSoNuocMoi,
  } = bill;

  // Lấy đơn giá điện và nước từ houseName
  const giaDien = houseName ? houseName.giaDien : 0;
  const giaNuoc = houseName ? houseName.giaNuoc : 0;

  const format = (v) => {
    // Định dạng lại với dấu phẩy
    return Number(v || 0).toLocaleString("vi-VN") + " đ";
  };

  return (
    <div id="hoa-don-preview">
      <h3 className="text-center">PHIẾU TÍNH TIỀN {thang}/{nam}</h3>
      <p><strong>Nhà trọ:</strong> {houseName?.tenNhaTro}</p>
      <p><strong>Phòng số:</strong> {soPhong}</p>

      <table>
        <tbody>
          <tr><td>1. Tiền nhà</td><td>{format(tienPhong)}</td></tr>
          <tr><td>2. Tiền rác</td><td>{format(tienRac)}</td></tr>
          <tr><td>3. Internet</td><td>{format(tienInternet)}</td></tr>

          <tr>
            <td>4. Điện ({giaDien}đ/kWh)</td>
            <td>
              ({chiSoDienMoi} - {chiSoDienCu}) = {chiSoDienMoi - chiSoDienCu} kWh → {format(tienDien)}
            </td>
          </tr>

          <tr>
            <td>5. Nước ({giaNuoc}đ/m³)</td>
            <td>
              ({chiSoNuocMoi} - {chiSoNuocCu}) = {chiSoNuocMoi - chiSoNuocCu} m³ → {format(tienNuoc)}
            </td>
          </tr>

          {adjustmentAmount !== 0 && (
            <tr>
              <td>6. Điều chỉnh</td>
              <td>{format(adjustmentAmount)} ({adjustmentNote})</td>
            </tr>
          )}
        </tbody>
      </table>

      <hr />
      <h4 className="text-end">Tổng cộng: {format(tongTien)}</h4>
    </div>
  );
}

export default InvoiceImagePreview;
