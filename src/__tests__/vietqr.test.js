import { describe, it, expect } from 'vitest';
import {
    VIETQR_BANKS,
    extractHouseBillingInfo,
    generateVietQrUrl,
    hasHouseBillingInfo,
    normalizeHouseBillingPayload,
    resolveBankBin,
    searchVietQrBanks,
} from '../utils/vietqr';

describe('VietQR helpers', () => {
    it('contains comprehensive Vietnamese bank list including recent rebrands', () => {
        expect(VIETQR_BANKS.length).toBeGreaterThanOrEqual(65);
        expect(VIETQR_BANKS.some(b => b.bin === '970454' && b.shortName === 'BVBank')).toBe(true);
        expect(VIETQR_BANKS.some(b => b.bin === '970406' && b.shortName === 'Vikki')).toBe(true);
        expect(VIETQR_BANKS.some(b => b.bin === '970414' && b.shortName === 'MBV')).toBe(true);
        expect(VIETQR_BANKS.some(b => b.bin === '970444' && b.shortName === 'VCBNeo')).toBe(true);
        expect(VIETQR_BANKS.some(b => b.bin === '970449' && b.shortName === 'LPBank')).toBe(true);
        expect(VIETQR_BANKS.some(b => b.bin === '970452' && b.shortName === 'KienlongBank')).toBe(true);
        expect(VIETQR_BANKS.some(b => b.bin === '970424' && b.shortName === 'Shinhan Bank')).toBe(true);
    });

    it('resolves bank BIN from saved bin, current name, or legacy bank names', () => {
        expect(resolveBankBin('970436', '')).toBe('970436');
        expect(resolveBankBin('', 'Vietcombank')).toBe('970436');
        expect(resolveBankBin('', 'tpbank')).toBe('970423');
        expect(resolveBankBin('', 'BVBank')).toBe('970454');
        expect(resolveBankBin('', 'Ngân hàng Bản Việt')).toBe('970454');
        expect(resolveBankBin('', 'BaoViet Bank')).toBe('970438');
        expect(resolveBankBin('', 'OceanBank')).toBe('970414');
        expect(resolveBankBin('', 'DongA Bank')).toBe('970406');
        expect(resolveBankBin('', 'CBBank')).toBe('970444');
        expect(resolveBankBin('', 'LienVietPostBank')).toBe('970449');
        expect(resolveBankBin('', 'Ngân hàng lạ')).toBe('');
        expect(resolveBankBin('', '')).toBe('');
    });

    it('searches banks accent-insensitively across names, codes, and aliases', () => {
        expect(searchVietQrBanks('kien long').some(b => b.bin === '970452')).toBe(true);
        expect(searchVietQrBanks('đông á').some(b => b.bin === '970406')).toBe(true);
        expect(searchVietQrBanks('ocean').some(b => b.bin === '970414')).toBe(true);
        expect(searchVietQrBanks('970422')[0].shortName).toBe('MBBank');
    });

    it('builds a dynamic VietQR URL with amount, note and account name', () => {
        const url = generateVietQrUrl({
            bankBin: '970422',
            bankAccount: '0123 456 789',
            bankHolder: 'nguyen van a',
            amount: 3355000,
            addInfo: 'P101 T11/2026',
        });
        expect(url.startsWith('https://img.vietqr.io/image/970422-0123456789-compact2.png?')).toBe(true);
        const params = new URL(url).searchParams;
        expect(params.get('amount')).toBe('3355000');
        expect(params.get('addInfo')).toBe('P101 T11/2026');
        expect(params.get('accountName')).toBe('NGUYEN VAN A');
    });

    it('returns empty string when bank or account is missing', () => {
        expect(generateVietQrUrl({ bankBin: '', bankAccount: '123' })).toBe('');
        expect(generateVietQrUrl({ bankBin: '970422', bankAccount: '' })).toBe('');
    });

    it('omits amount when it is zero or negative', () => {
        const url = generateVietQrUrl({ bankBin: '970422', bankAccount: '123', amount: -5 });
        expect(new URL(url).searchParams.has('amount')).toBe(false);
    });

    it('extracts and normalizes isolated per-house billing info without cross-house leakage', () => {
        const houseA = {
            tenNhaTro: 'Nhà trọ A',
            bankBin: '970436',
            bankAccount: '0011 2233 44',
            bankHolder: 'nguyen van a',
        };
        const houseB = {
            tenNhaTro: 'Nhà trọ B',
            bankName: 'TPBank',
            bankAccount: '99887766',
            bankHolder: 'tran thi b',
        };
        const houseUnconfigured = {
            tenNhaTro: 'Nhà trọ C',
            giaDien: 3500,
        };

        expect(extractHouseBillingInfo(houseA)).toEqual({
            bankBin: '970436',
            bankName: 'Vietcombank',
            bankAccount: '0011223344',
            bankHolder: 'NGUYEN VAN A',
            qrCodeUrl: '',
        });
        expect(extractHouseBillingInfo(houseB)).toEqual({
            bankBin: '970423',
            bankName: 'TPBank',
            bankAccount: '99887766',
            bankHolder: 'TRAN THI B',
            qrCodeUrl: '',
        });
        expect(extractHouseBillingInfo(houseUnconfigured)).toEqual({
            bankBin: '',
            bankName: '',
            bankAccount: '',
            bankHolder: '',
            qrCodeUrl: '',
        });

        expect(hasHouseBillingInfo(houseA)).toBe(true);
        expect(hasHouseBillingInfo(houseB)).toBe(true);
        expect(hasHouseBillingInfo(houseUnconfigured)).toBe(false);
        expect(hasHouseBillingInfo(null)).toBe(false);
    });

    it('normalizes house billing payload cleanly before writing to Firestore', () => {
        expect(
            normalizeHouseBillingPayload({
                bankBin: '970422',
                bankName: 'MB',
                bankAccount: ' 123 456 789 ',
                bankHolder: '  le van c ',
                qrCodeUrl: 'data:image/jpeg;base64,abc',
            })
        ).toEqual({
            bankBin: '970422',
            bankName: 'MBBank',
            bankAccount: '123456789',
            bankHolder: 'LE VAN C',
            qrCodeUrl: 'data:image/jpeg;base64,abc',
        });
    });
});
