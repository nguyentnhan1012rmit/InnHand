import { describe, it, expect } from 'vitest';
import { calculateBillLogic } from '../utils/billingLogic';

describe('Billing Logic Tests', () => {
    const mockHouse = {
        id: "house123",
        tenNhaTro: "Nhà Trọ A",
        giaDien: "3500",
        giaNuoc: "20000",
        phiRac: "30000",
        phiInternet: "50000",
    };

    const mockRoom = {
        id: "room1",
        soPhong: "101",
        giaPhong: "3000000",
        chiSoDienCu: "100",
        chiSoNuocCu: "20",
        khongInternet: false,
    };

    it('should calculate the standard bill correctly without adjustments', () => {
        const result = calculateBillLogic(mockRoom, mockHouse, "150", "25");

        expect(result.isValid).toBe(true);
        expect(result.error).toBeNull();
        expect(result.data.tienDien).toBe(175000);
        expect(result.data.tienNuoc).toBe(100000);
        expect(result.data.tienPhong).toBe(3000000);
        expect(result.data.tienRac).toBe(30000);
        expect(result.data.tienInternet).toBe(50000);
        expect(result.data.tongTien).toBe(3355000);
    });

    it('should calculate the bill correctly without Internet fee if khongInternet is true', () => {
        const noInternetRoom = { ...mockRoom, khongInternet: true };
        const result = calculateBillLogic(noInternetRoom, mockHouse, "150", "25");

        expect(result.isValid).toBe(true);
        expect(result.data.tienInternet).toBe(0);
        expect(result.data.tongTien).toBe(3305000);
    });

    it('should handle free garbage and internet fees when house sets them to 0', () => {
        const freeServiceHouse = { ...mockHouse, phiRac: 0, phiInternet: 0 };
        const result = calculateBillLogic(mockRoom, freeServiceHouse, "110", "22");

        expect(result.isValid).toBe(true);
        expect(result.data.tienRac).toBe(0);
        expect(result.data.tienInternet).toBe(0);
        expect(result.data.tongTien).toBe(3000000 + 35000 + 40000);
    });

    it('should support decimal meter readings accurately', () => {
        const result = calculateBillLogic(mockRoom, mockHouse, "102.5", "21.5");

        expect(result.isValid).toBe(true);
        expect(result.data.tienDien).toBe(8750); // 2.5 * 3500
        expect(result.data.tienNuoc).toBe(30000); // 1.5 * 20000
    });

    it('should return error when new meter readings are empty or invalid', () => {
        expect(calculateBillLogic(mockRoom, mockHouse, "", "25").isValid).toBe(false);
        expect(calculateBillLogic(mockRoom, mockHouse, "150", "").isValid).toBe(false);
        expect(calculateBillLogic(mockRoom, mockHouse, "abc", "25").error).toBe("Chỉ số lỗi");
    });

    it('should successfully apply positive and large negative adjustments', () => {
        const pos = calculateBillLogic(mockRoom, mockHouse, "150", "25", "50000", "Phạt dọn vệ sinh");
        expect(pos.isValid).toBe(true);
        expect(pos.data.tongTien).toBe(3405000);

        const neg = calculateBillLogic(mockRoom, mockHouse, "100", "20", "-3500000", "Hoàn tiền cọc");
        expect(neg.isValid).toBe(true);
        expect(neg.data.tongTien).toBe(3080000 - 3500000);
    });

    it('should return error if new electric or water index is lower than old one', () => {
        expect(calculateBillLogic(mockRoom, mockHouse, "90", "25").error).toBe("Điện mới < cũ");
        expect(calculateBillLogic(mockRoom, mockHouse, "150", "15").error).toBe("Nước mới < cũ");
    });

    it('should return error if adjustment amount is provided without a note', () => {
        expect(calculateBillLogic(mockRoom, mockHouse, "150", "25", "50000", "").error).toBe("Thiếu lý do Đ/C");
        expect(calculateBillLogic(mockRoom, mockHouse, "150", "25", "-50000", "   ").error).toBe("Thiếu lý do Đ/C");
    });
});
