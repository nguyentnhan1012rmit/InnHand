import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import InvoiceImagePreview from "../components/InvoiceImagePreview";

const sampleBill = {
  soPhong: "101",
  thang: 12,
  nam: 2026,
  tienPhong: 3000000,
  tienDien: 175000,
  tienNuoc: 80000,
  tienInternet: 50000,
  tienRac: 30000,
  adjustmentAmount: 0,
  adjustmentNote: "",
  tongTien: 3335000,
  chiSoDienCu: 100,
  chiSoDienMoi: 150,
  chiSoNuocCu: 20,
  chiSoNuocMoi: 24,
  tenKhach: "Phạm Minh Khoa",
};

describe("InvoiceImagePreview per-house bank & QR separation", () => {
  it("renders distinct VietQR codes and recipients for different boarding houses", () => {
    const houseA = {
      id: "house-a",
      tenNhaTro: "Nhà trọ Minh Khang",
      giaDien: 3500,
      giaNuoc: 20000,
      bankBin: "970436",
      bankName: "Vietcombank",
      bankAccount: "0111222333",
      bankHolder: "NGUYEN VAN A",
    };

    const houseB = {
      id: "house-b",
      tenNhaTro: "Nhà trọ Bình An",
      giaDien: 3500,
      giaNuoc: 20000,
      bankBin: "970422",
      bankName: "MBBank",
      bankAccount: "0999888777",
      bankHolder: "TRAN THI B",
    };

    const { unmount } = render(<InvoiceImagePreview bill={sampleBill} houseName={houseA} />);
    const qrImgA = screen.getByAltText("Mã QR chuyển khoản");
    expect(qrImgA.getAttribute("src")).toContain("970436-0111222333-compact2.svg");
    expect(qrImgA.getAttribute("src")).toContain("amount=3335000");
    expect(screen.getByText("Vietcombank")).toBeTruthy();
    expect(screen.getByText("0111222333")).toBeTruthy();
    expect(screen.getByText("NGUYEN VAN A")).toBeTruthy();
    unmount();

    render(<InvoiceImagePreview bill={sampleBill} houseName={houseB} />);
    const qrImgB = screen.getByAltText("Mã QR chuyển khoản");
    expect(qrImgB.getAttribute("src")).toContain("970422-0999888777-compact2.svg");
    expect(qrImgB.getAttribute("src")).toContain("amount=3335000");
    expect(screen.getByText("MBBank")).toBeTruthy();
    expect(screen.getByText("0999888777")).toBeTruthy();
    expect(screen.getByText("TRAN THI B")).toBeTruthy();
  });

  it("hides the QR and transfer section completely when a boarding house has no bank/QR configured", () => {
    const unconfiguredHouse = {
      id: "house-c",
      tenNhaTro: "Nhà trọ Chưa Cài QR",
      giaDien: 3500,
      giaNuoc: 20000,
    };

    render(<InvoiceImagePreview bill={sampleBill} houseName={unconfiguredHouse} />);
    expect(screen.queryByAltText("Mã QR chuyển khoản")).toBeNull();
    expect(screen.queryByText("Thông tin chuyển khoản")).toBeNull();
  });

  it("renders a house's static fallback QR image when dynamic VietQR is not configured", () => {
    const staticQrHouse = {
      id: "house-d",
      tenNhaTro: "Nhà trọ QR Tĩnh",
      giaDien: 3500,
      giaNuoc: 20000,
      qrCodeUrl: "data:image/jpeg;base64,houseDStaticQr",
    };

    render(<InvoiceImagePreview bill={sampleBill} houseName={staticQrHouse} />);
    const qrImg = screen.getByAltText("Mã QR chuyển khoản");
    expect(qrImg.getAttribute("src")).toBe("data:image/jpeg;base64,houseDStaticQr");
    expect(screen.queryByText("Quét VietQR tự điền tiền")).toBeNull();
    expect(screen.queryByText("Quét mã thanh toán")).toBeNull();
  });
});
