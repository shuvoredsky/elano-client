'use client';

import { create } from 'zustand';

interface UiState {
  miniCartOpen: boolean;
  mobileMenuOpen: boolean;
  setMiniCartOpen: (open: boolean) => void;
  openMiniCart: () => void;
  closeMiniCart: () => void;
  setMobileMenuOpen: (open: boolean) => void;
  openMobileMenu: () => void;
  closeMobileMenu: () => void;
}

export const useUiStore = create<UiState>((set) => ({
  miniCartOpen: false,
  mobileMenuOpen: false,
  setMiniCartOpen: (open) => set({ miniCartOpen: open }),
  openMiniCart: () => set({ miniCartOpen: true }),
  closeMiniCart: () => set({ miniCartOpen: false }),
  setMobileMenuOpen: (open) => set({ mobileMenuOpen: open }),
  openMobileMenu: () => set({ mobileMenuOpen: true }),
  closeMobileMenu: () => set({ mobileMenuOpen: false }),
}));
