'use client';

import axios from 'axios';
import { create } from 'zustand';
import {
  clearAccessToken,
  onSessionExpired,
  setAccessToken,
} from '@/lib/api/token-store';

export type AuthStatus = 'unknown' | 'authenticated' | 'guest';

export interface AuthUserSummary {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
}

interface AuthState {
  status: AuthStatus;
  accessToken: string | null;
  user: AuthUserSummary | null;
  setSession: (accessToken: string, user: AuthUserSummary) => void;
  clearSession: () => void;
  restoreSession: () => Promise<void>;
}

interface RefreshPayload {
  success?: boolean;
  data?: {
    accessToken?: string;
    user?: AuthUserSummary;
  };
}

let restorePromise: Promise<void> | null = null;

/**
 * In-memory authentication store (NO persist middleware — tokens never touch Web Storage).
 */
export const useAuthStore = create<AuthState>((set) => ({
  status: 'unknown',
  accessToken: null,
  user: null,

  setSession: (accessToken, user) => {
    setAccessToken(accessToken);
    set({ status: 'authenticated', accessToken, user });
  },

  clearSession: () => {
    clearAccessToken();
    set({ status: 'guest', accessToken: null, user: null });
  },

  restoreSession: async () => {
    if (restorePromise) return restorePromise;

    restorePromise = (async () => {
      try {
        const res = await axios.post<RefreshPayload>(
          '/api/auth/refresh',
          {},
          { withCredentials: true, timeout: 10_000 }
        );
        const token = res.data?.data?.accessToken;
        const user = res.data?.data?.user;

        if (token && user) {
          setAccessToken(token);
          set({ status: 'authenticated', accessToken: token, user });
          return;
        }
        clearAccessToken();
        set({ status: 'guest', accessToken: null, user: null });
      } catch {
        clearAccessToken();
        set({ status: 'guest', accessToken: null, user: null });
      } finally {
        restorePromise = null;
      }
    })();

    return restorePromise;
  },
}));

// Automatically clear Zustand auth state whenever Axios single-flight refresh fails
if (typeof window !== 'undefined') {
  onSessionExpired(() => {
    useAuthStore.getState().clearSession();
  });
}
