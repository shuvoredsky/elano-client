/**
 * Decimal-string safe BDT (৳) money display helpers.
 *
 * CRITICAL RULE: NEVER compute payable totals, discounts, shipping, or taxes on the client.
 * All money values come from `diano-server` as Decimal strings and are formatted for display only.
 */

const DECIMAL_PATTERN = /^([+-])?(\d+)(?:\.(\d+))?$/;

const BANGLA_DIGITS: Record<string, string> = {
  '0': '০',
  '1': '১',
  '2': '২',
  '3': '৩',
  '4': '৪',
  '5': '৫',
  '6': '৬',
  '7': '৭',
  '8': '৮',
  '9': '৯',
};

interface ParsedDecimal {
  negative: boolean;
  intPart: string;
  fracPart: string;
}

function parseDecimalString(raw: string | null | undefined): ParsedDecimal | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  const match = DECIMAL_PATTERN.exec(trimmed);
  if (!match) return null;

  const sign = match[1];
  const rawInt = match[2] ?? '0';
  const rawFrac = match[3] ?? '';

  const intPart = rawInt.replace(/^0+(?=\d)/, '');
  const isAllZero = /^0+$/.test(intPart) && /^0*$/.test(rawFrac);

  return {
    negative: sign === '-' && !isAllZero,
    intPart,
    fracPart: rawFrac,
  };
}

function addThousandsCommas(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function toBanglaDigits(text: string): string {
  return text.replace(/\d/g, (d) => BANGLA_DIGITS[d] ?? d);
}

export interface FormatBDTOptions {
  /** Convert ASCII digits 0-9 to Bangla digits ০-৯ */
  banglaDigits?: boolean;
  /** When true (default), hides ".00" on whole-taka amounts (e.g. "1250.00" -> "৳1,250"). */
  trimZeroDecimals?: boolean;
}

/**
 * Formats a server Decimal string as BDT (৳) using pure string manipulation (zero float math).
 * Examples:
 * - "1250.00" -> "৳1,250" (or "৳1,250.00" when trimZeroDecimals: false)
 * - "1250.5"  -> "৳1,250.50"
 * - "1000000.5" -> "৳1,000,000.50"
 * - Invalid input -> "৳0"
 */
export function formatBDT(
  value: string | null | undefined,
  options: FormatBDTOptions = {}
): string {
  const { banglaDigits = false, trimZeroDecimals = true } = options;
  const parsed = parseDecimalString(value);

  if (!parsed) {
    return banglaDigits ? '৳০' : '৳0';
  }

  const groupedInt = addThousandsCommas(parsed.intPart);
  const paddedFrac = (parsed.fracPart + '00').slice(0, 2);
  const hasNonZeroFrac = paddedFrac !== '00';

  const numberText =
    hasNonZeroFrac || !trimZeroDecimals ? `${groupedInt}.${paddedFrac}` : groupedInt;
  const formatted = `${parsed.negative ? '-' : ''}৳${numberText}`;

  return banglaDigits ? toBanglaDigits(formatted) : formatted;
}

/**
 * Returns true if the Decimal string represents zero (e.g. "0", "0.00", "-0.00") or is invalid.
 */
export function isZeroMoney(value: string | null | undefined): boolean {
  const parsed = parseDecimalString(value);
  if (!parsed) return true;
  return /^0+$/.test(parsed.intPart) && /^0*$/.test(parsed.fracPart);
}

/**
 * Compares two Decimal money strings accurately using BigInt (zero floating-point drift).
 * Strictly for display/sorting decisions (e.g. showing compare-at price) — never for payable math.
 * Returns -1 if a < b, 0 if a === b, 1 if a > b.
 */
export function compareMoneyStrings(a: string, b: string): -1 | 0 | 1 {
  const pa = parseDecimalString(a);
  const pb = parseDecimalString(b);
  if (!pa || !pb) return 0;

  const scale = Math.max(pa.fracPart.length, pb.fracPart.length);
  const normA = BigInt(pa.intPart + pa.fracPart.padEnd(scale, '0')) * BigInt(pa.negative ? -1 : 1);
  const normB = BigInt(pb.intPart + pb.fracPart.padEnd(scale, '0')) * BigInt(pb.negative ? -1 : 1);

  if (normA < normB) return -1;
  if (normA > normB) return 1;
  return 0;
}
