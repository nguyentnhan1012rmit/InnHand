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
    it('contains comprehensive Vietnamese bank list including latest 2025-2026 official rebrands', () => {
        expect(VIETQR_BANKS.length).toBeGreaterThanOrEqual(75);
        // Unique BINs (no duplicate React keys)
        const bins = VIETQR_BANKS.map(b => b.bin);
        expect(new Set(bins).size).toBe(bins.length);

        expect(VIETQR_BANKS.some(b => b.bin === '970403' && b.shortName === 'Sacombank' && b.name === 'Ngân hàng TMCP Sài Gòn Tài Lộc')).toBe(true);
        expect(VIETQR_BANKS.some(b => b.bin === '970408' && b.shortName === 'GPBank' && b.name === 'Ngân hàng Thương mại TNHH MTV Kỷ Nguyên Thịnh Vượng')).toBe(true);
        expect(VIETQR_BANKS.some(b => b.bin === '970406' && b.shortName === 'Vikki Bank' && b.name === 'Ngân hàng TNHH MTV Số Vikki')).toBe(true);
        expect(VIETQR_BANKS.some(b => b.bin === '970414' && b.shortName === 'MBV' && b.name === 'Ngân hàng TNHH MTV Việt Nam Hiện Đại')).toBe(true);
        expect(VIETQR_BANKS.some(b => b.bin === '970444' && b.shortName === 'VCBNeo' && b.name === 'Ngân hàng Thương mại TNHH MTV Ngoại thương Công nghệ số')).toBe(true);
        expect(VIETQR_BANKS.some(b => b.bin === '970449' && b.shortName === 'LPBank' && b.name === 'Ngân hàng TMCP Lộc Phát Việt Nam')).toBe(true);
        expect(VIETQR_BANKS.some(b => b.bin === '970430' && b.shortName === 'PGBank' && b.name === 'Ngân hàng TMCP Thịnh vượng và Phát triển')).toBe(true);
        expect(VIETQR_BANKS.some(b => b.bin === '970454' && b.shortName === 'BVBank')).toBe(true);
        expect(VIETQR_BANKS.some(b => b.bin === '970452' && b.shortName === 'KienlongBank')).toBe(true);
        expect(VIETQR_BANKS.some(b => b.bin === '971032' && b.shortName === 'MobiFone Money')).toBe(true);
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
        expect(resolveBankBin('', 'Vikki')).toBe('970406');
        expect(resolveBankBin('', 'Vikki Bank')).toBe('970406');
        expect(resolveBankBin('', 'CBBank')).toBe('970444');
        expect(resolveBankBin('', 'LienVietPostBank')).toBe('970449');
        expect(resolveBankBin('', 'Ngân hàng Sài Gòn Tài Lộc')).toBe('970403');
        expect(resolveBankBin('', 'Sài Gòn Thương Tín')).toBe('970403');
        expect(resolveBankBin('', 'Kỷ Nguyên Thịnh Vượng')).toBe('970408');
        expect(resolveBankBin('', 'Dầu Khí Toàn Cầu')).toBe('970408');
        expect(resolveBankBin('', 'Ngân hàng lạ')).toBe('');
        expect(resolveBankBin('', '')).toBe('');
    });

    it('searches banks accent-insensitively across latest names, codes, and legacy aliases', () => {
        expect(searchVietQrBanks('kien long').some(b => b.bin === '970452')).toBe(true);
        expect(searchVietQrBanks('đông á').some(b => b.bin === '970406')).toBe(true);
        expect(searchVietQrBanks('vikki bank').some(b => b.bin === '970406')).toBe(true);
        expect(searchVietQrBanks('ocean').some(b => b.bin === '970414')).toBe(true);
        expect(searchVietQrBanks('sài gòn tài lộc').some(b => b.bin === '970403')).toBe(true);
        expect(searchVietQrBanks('kỷ nguyên thịnh vượng').some(b => b.bin === '970408')).toBe(true);
        expect(searchVietQrBanks('970422')[0].shortName).toBe('MBBank');
    });

    it('builds a dynamic VietQR SVG URL with amount, note and account name', () => {
        const url = generateVietQrUrl({
            bankBin: '970422',
            bankAccount: '0123 456 789',
            bankHolder: 'nguyen van a',
            amount: 3355000,
            addInfo: 'P101 T11/2026',
        });
        expect(url.startsWith('https://img.vietqr.io/image/970422-0123456789-compact2.svg?')).toBe(true);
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

    it('extracts and normalizes isolated per-house billing info and upgrades legacy bank names to latest shortName', () => {
        const houseA = {
            tenNhaTro: 'Nhà trọ A',
            bankBin: '970436',
            bankAccount: '0011 2233 44',
            bankHolder: 'nguyen van a',
        };
        const houseLegacyName = {
            tenNhaTro: 'Nhà trọ B',
            bankName: 'DongA Bank',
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
        expect(extractHouseBillingInfo(houseLegacyName)).toEqual({
            bankBin: '970406',
            bankName: 'Vikki Bank',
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
        expect(hasHouseBillingInfo(houseLegacyName)).toBe(true);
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
