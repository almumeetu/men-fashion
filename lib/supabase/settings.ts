import "server-only";
import {
  DEFAULT_STOREFRONT_SETTINGS,
  normalizeStorefrontSettings,
  type StorefrontSettings,
} from "@/lib/storeSettings";
import { createSupabaseAdminClient } from "./admin";

export async function fetchStorefrontSettings(): Promise<StorefrontSettings> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return DEFAULT_STOREFRONT_SETTINGS;
  }
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("store_settings")
    .select("data")
    .eq("id", true)
    .single();
  if (error) throw new Error(`Failed to fetch storefront settings: ${error.message}`);
  return normalizeStorefrontSettings(data);
}
