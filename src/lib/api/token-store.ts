/**
 * Pure in-memory access token store.
 * Access tokens are NEVER persisted to localStorage, sessionStorage, or non-HttpOnly cookies.
 */

let inMemoryAccessToken: string | null = null;
type SessionExpiredListener = () => void;
const expiredListeners = new Set<SessionExpiredListener>();

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function setAccessToken(token: string | null): void {
  inMemoryAccessToken = token && token.trim().length > 0 ? token.trim() : null;
}

export function clearAccessToken(): void {
  inMemoryAccessToken = null;
}

export function onSessionExpired(listener: SessionExpiredListener): () => void {
  expiredListeners.add(listener);
  return () => {
    expiredListeners.delete(listener);
  };
}

export function notifySessionExpired(): void {
  clearAccessToken();
  for (const listener of expiredListeners) {
    listener();
  }
}
