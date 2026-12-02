import { describe, it, expect } from 'vitest';
import { generateVietQrUrl, resolveBankBin, getZaloLink } from '../utils/vietqr';

describe('VietQR helpers', () => {
    it('resolves bank BIN from saved bin or legacy bank name', () => {
        expect(resolveBankBin('970436', '')).toBe('970436');
        expect(resolveBankBin('', 'Vietcombank')).toBe('970436');
        expect(resolveBankBin('', 'tpbank')).toBe('970423');
        expect(resolveBankBin('', 'Ngân hàng lạ')).toBe('');
        expect(resolveBankBin('', '')).toBe('');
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

    it('normalizes phone numbers into Zalo links', () => {
        expect(getZaloLink('0901.234.567')).toBe('https://zalo.me/0901234567');
        expect(getZaloLink('+84 901 234 567')).toBe('https://zalo.me/0901234567');
        expect(getZaloLink('')).toBe('');
        expect(getZaloLink(null)).toBe('');
    });
});
