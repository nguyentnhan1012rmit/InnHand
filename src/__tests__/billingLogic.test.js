import { describe, it, expect } from 'vitest';
import { calculateBillLogic } from '../utils/billingLogic';

describe('Billing Logic Tests', () => {

    // Mock Data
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
        // Điện: 150 - 100 = 50 kWh * 3500 = 175,000
        // Nước:  25 -  20 =   5 m3 * 20000 = 100,000
        // Phòng: 3,000,000
        // Rác: 30,000
        // Internet: 50,000
        // Tổng: 3,355,000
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
        expect(result.data.tongTien).toBe(3305000); // 3,355,000 - 50,000
    });

    it('should successfully apply positive adjustments', () => {
        const result = calculateBillLogic(mockRoom, mockHouse, "150", "25", "50000", "Phạt dọn vệ sinh");

        expect(result.isValid).toBe(true);
        expect(result.data.tongTien).toBe(3405000); // 3355000 + 50000
        expect(result.data.adjustmentAmount).toBe(50000);
        expect(result.data.adjustmentNote).toBe("Phạt dọn vệ sinh");
    });

    it('should successfully apply negative adjustments', () => {
        const result = calculateBillLogic(mockRoom, mockHouse, "150", "25", "-200000", "Giảm giá tháng cọc");

        expect(result.isValid).toBe(true);
        expect(result.data.tongTien).toBe(3155000); // 3355000 - 200000
        expect(result.data.adjustmentAmount).toBe(-200000);
        expect(result.data.adjustmentNote).toBe("Giảm giá tháng cọc");
    });

    it('should return error if new electric index is lower than the old one', () => {
        const result = calculateBillLogic(mockRoom, mockHouse, "90", "25");

        expect(result.isValid).toBe(false);
        expect(result.error).toBe("Điện mới < cũ");
    });

    it('should return error if new water index is lower than the old one', () => {
        const result = calculateBillLogic(mockRoom, mockHouse, "150", "15");

        expect(result.isValid).toBe(false);
        expect(result.error).toBe("Nước mới < cũ");
    });

    it('should return error if adjustment amount is provided but note is missing or empty', () => {
        const result1 = calculateBillLogic(mockRoom, mockHouse, "150", "25", "50000", "");
        expect(result1.isValid).toBe(false);
        expect(result1.error).toBe("Thiếu lý do Đ/C");

        const result2 = calculateBillLogic(mockRoom, mockHouse, "150", "25", "50000", "   ");
        expect(result2.isValid).toBe(false);
        expect(result2.error).toBe("Thiếu lý do Đ/C");
    });

});
