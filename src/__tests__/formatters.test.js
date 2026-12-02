import { describe, it, expect } from 'vitest';
import { formatCurrency, unformatCurrency } from '../utils/formatters';

describe('Currency Formatters', () => {
    it('formats positive, zero, and negative numbers correctly', () => {
        expect(formatCurrency(3000000)).toBe('3,000,000');
        expect(formatCurrency('150000')).toBe('150,000');
        expect(formatCurrency(0)).toBe('0');
        expect(formatCurrency(-200000)).toBe('-200,000');
    });

    it('returns empty string for empty, null, or undefined input', () => {
        expect(formatCurrency('')).toBe('');
        expect(formatCurrency(null)).toBe('');
        expect(formatCurrency(undefined)).toBe('');
    });

    it('strips commas cleanly in unformatCurrency including negative values', () => {
        expect(unformatCurrency('3,000,000')).toBe('3000000');
        expect(unformatCurrency('-250,000')).toBe('-250000');
        expect(unformatCurrency('')).toBe('');
        expect(unformatCurrency(null)).toBe('');
    });
});
