import { describe, it, expect } from 'vitest';
import { VIETQR_BANKS, generateVietQrUrl, resolveBankBin, searchVietQrBanks } from '../utils/vietqr';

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
});
