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

  const format = (v) => Number(v || 0).toLocaleString("vi-VN") + " đ";

  return (
    <div id="hoa-don-preview">
      <h3 className="text-center">PHIẾU TÍNH TIỀN {thang}/{nam}</h3>
      <p><strong>Nhà trọ:</strong> {houseName}</p>
      <p><strong>Phòng số:</strong> {soPhong}</p>

      <table>
        <tbody>
          <tr><td>1. Tiền nhà</td><td>{format(tienPhong)}</td></tr>
          <tr><td>2. Tiền rác</td><td>{format(tienRac)}</td></tr>
          <tr><td>3. Internet</td><td>{format(tienInternet)}</td></tr>

          <tr>
            <td>4. Điện (3.500đ/kWh)</td>
            <td>
              ({chiSoDienMoi} - {chiSoDienCu}) = {chiSoDienMoi - chiSoDienCu} kWh → {format(tienDien)}
            </td>
          </tr>

          <tr>
            <td>5. Nước (20.000đ/m³)</td>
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
