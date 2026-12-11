"use client";

import { createBrowserClient } from "@supabase/ssr";

/** Browser client: uses only the public anon key; RLS enforces all data access. */
export function getBrowserClient(url: string, anonKey: string) {
  return createBrowserClient(url, anonKey);
}
