import { describe, expect, it } from 'vitest';
import { compareMoneyStrings, formatBDT, isZeroMoney } from './index';

describe('src/lib/money (decimal-safe BDT utilities)', () => {
  it('formats whole and fractional BDT strings without float math', () => {
    expect(formatBDT('0')).toBe('৳0');
    expect(formatBDT('0.00')).toBe('৳0');
    expect(formatBDT('0.00', { trimZeroDecimals: false })).toBe('৳0.00');
    expect(formatBDT('1250')).toBe('৳1,250');
    expect(formatBDT('1250.00')).toBe('৳1,250');
    expect(formatBDT('1250.50')).toBe('৳1,250.50');
    expect(formatBDT('1000000.5')).toBe('৳1,000,000.50');
    expect(formatBDT('9999999999999999.99')).toBe('৳9,999,999,999,999,999.99');
    expect(formatBDT('-250.5')).toBe('-৳250.50');
  });

  it('supports optional Bangla digits and handles invalid inputs safely', () => {
    expect(formatBDT('1250.50', { banglaDigits: true })).toBe('৳১,২৫০.৫০');
    expect(formatBDT('', { banglaDigits: true })).toBe('৳০');
    expect(formatBDT('not-a-number')).toBe('৳0');
    expect(formatBDT(null)).toBe('৳0');
    expect(formatBDT(undefined)).toBe('৳0');
  });

  it('checks zero money accurately', () => {
    expect(isZeroMoney('0')).toBe(true);
    expect(isZeroMoney('0.00')).toBe(true);
    expect(isZeroMoney('-0.00')).toBe(true);
    expect(isZeroMoney('0.01')).toBe(false);
    expect(isZeroMoney('1250')).toBe(false);
    expect(isZeroMoney('invalid')).toBe(true);
  });

  it('compares Decimal strings with BigInt precision', () => {
    expect(compareMoneyStrings('1250', '1250.00')).toBe(0);
    expect(compareMoneyStrings('999.99', '1000.00')).toBe(-1);
    expect(compareMoneyStrings('1000000.50', '1000000.05')).toBe(1);
    expect(compareMoneyStrings('-50.00', '10.00')).toBe(-1);
  });
});
