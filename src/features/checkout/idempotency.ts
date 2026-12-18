function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `chk-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

/**
 * Manages the `Idempotency-Key` for `POST /orders`:
 * - Reuses the SAME UUID when retrying the exact same checkout attempt (identical fingerprint).
 * - Rotates to a NEW UUID whenever checkout inputs change or after `reset()`.
 */
export class IdempotencyKeyManager {
  private currentFingerprint: string | null = null;
  private currentKey: string | null = null;

  getKey(fingerprint: string): string {
    if (this.currentKey && this.currentFingerprint === fingerprint) {
      return this.currentKey;
    }
    this.currentFingerprint = fingerprint;
    this.currentKey = generateUuid();
    return this.currentKey;
  }

  reset(): void {
    this.currentFingerprint = null;
    this.currentKey = null;
  }
}
