import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import type { AuthTokens, CustomerUser } from '@/types/storefront';

const STORAGE_KEY = 'malado-web-auth';

const noopStorage: StateStorage = {
  getItem: () => null,
  setItem: () => undefined,
  removeItem: () => undefined,
};

function getSessionStorage(): StateStorage {
  if (typeof window === 'undefined') {
    return noopStorage;
  }
  try {
    window.localStorage?.removeItem(STORAGE_KEY);
    return window.sessionStorage ?? noopStorage;
  } catch {
    return noopStorage;
  }
}

interface CustomerAuthState {
  user: CustomerUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  hasHydrated: boolean;
  setHasHydrated: (hydrated: boolean) => void;
  setSession: (user: CustomerUser, tokens: AuthTokens) => void;
  updateTokens: (tokens: AuthTokens) => void;
  setUser: (user: CustomerUser) => void;
  clearSession: () => void;
}

export const useCustomerAuthStore = create<CustomerAuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      hasHydrated: false,
      setHasHydrated: (hasHydrated) => set({ hasHydrated }),
      setSession: (user, tokens) =>
        set({
          user,
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
        }),
      updateTokens: (tokens) =>
        set({
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
        }),
      setUser: (user) => set({ user }),
      clearSession: () => {
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
        });
        if (typeof window !== 'undefined') {
          try {
            window.localStorage?.removeItem(STORAGE_KEY);
            window.sessionStorage?.removeItem(STORAGE_KEY);
          } catch {
            // ignore storage errors
          }
        }
      },
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(getSessionStorage),
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
