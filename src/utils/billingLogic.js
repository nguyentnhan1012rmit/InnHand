export const getRoomStatus = (room) =>
    room?.trangThai || (room?.tenKhach && String(room.tenKhach).trim() ? "occupied" : "vacant");

export const calculateBillLogic = (room, hData, dMoi, nMoi, adjAmount = 0, adjNote = "") => {
    const dienCu = parseFloat(room.chiSoDienCu || 0);
    const nuocCu = parseFloat(room.chiSoNuocCu || 0);
    const dienMoi = parseFloat(dMoi);
    const nuocMoi = parseFloat(nMoi);
    const finalAdj = isNaN(Number(adjAmount)) ? 0 : Number(adjAmount);

    let error = null;
    if (isNaN(dienMoi) || isNaN(nuocMoi)) error = "Chỉ số lỗi";
    else if (dienMoi < dienCu) error = "Điện mới < cũ";
    else if (nuocMoi < nuocCu) error = "Nước mới < cũ";
    // Kiểm tra: Có tiền điều chỉnh mà không có lý do -> Lỗi
    else if (finalAdj !== 0 && (!adjNote || String(adjNote).trim() === "")) error = "Thiếu lý do Đ/C";

    const soDien = Math.max(0, dienMoi - dienCu);
    const soNuoc = Math.max(0, nuocMoi - nuocCu);

    const giaDien = Number(hData.giaDien || 3500);
    const giaNuoc = Number(hData.giaNuoc || 20000);
    const tienDien = soDien * giaDien;
    const tienNuoc = soNuoc * giaNuoc;
    const tienInternet = room.khongInternet ? 0 : Number(hData.phiInternet || 0);
    const giaPhong = Number(room.giaPhong || 0);
    const phiRac = Number(hData.phiRac || 0);

    const tong = giaPhong + phiRac + tienInternet + tienDien + tienNuoc + finalAdj;

    return {
        isValid: !error,
        error,
        data: {
            houseId: hData.id,
            roomId: room.id,
            soPhong: room.soPhong,
            chiSoDienCu: dienCu,
            chiSoDienMoi: dienMoi,
            chiSoNuocCu: nuocCu,
            chiSoNuocMoi: nuocMoi,
            tienDien,
            tienNuoc,
            tienPhong: giaPhong,
            tienRac: phiRac,
            tienInternet,
            adjustmentAmount: finalAdj,
            adjustmentNote: adjNote || "",
            tongTien: tong,
        }
    };
};
