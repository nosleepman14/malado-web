'use client';

import { createContext, useContext } from 'react';
import type {
  PublicCategory,
  PublicCollection,
  PublicStoreSettings,
} from '@/types/storefront';

interface StorefrontContextValue {
  settings: PublicStoreSettings;
  categories: PublicCategory[];
  collections: PublicCollection[];
}

const StorefrontContext = createContext<StorefrontContextValue | null>(null);

export function StorefrontProvider({
  settings,
  categories,
  collections,
  children,
}: StorefrontContextValue & { children: React.ReactNode }) {
  return (
    <StorefrontContext.Provider value={{ settings, categories, collections }}>
      {children}
    </StorefrontContext.Provider>
  );
}

export function useStorefront(): StorefrontContextValue {
  const ctx = useContext(StorefrontContext);
  if (!ctx) {
    throw new Error('useStorefront doit être utilisé dans StorefrontProvider');
  }
  return ctx;
}
