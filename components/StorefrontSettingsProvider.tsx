"use client";

import { createContext, useContext, type ReactNode } from "react";
import {
  DEFAULT_STOREFRONT_SETTINGS,
  type StorefrontSettings,
} from "@/lib/storeSettings";

const StorefrontSettingsContext = createContext<StorefrontSettings>(DEFAULT_STOREFRONT_SETTINGS);

export function StorefrontSettingsProvider({
  value,
  children,
}: {
  value: StorefrontSettings;
  children: ReactNode;
}) {
  return <StorefrontSettingsContext.Provider value={value}>{children}</StorefrontSettingsContext.Provider>;
}

export function useStorefrontSettings() {
  return useContext(StorefrontSettingsContext);
}
