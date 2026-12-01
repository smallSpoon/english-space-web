// Supabase server client (service role) for the daily cron pipeline.
// Needs SUPABASE_SERVICE_ROLE_KEY (server-only env var, never in code).
// Returns null when the key / URL is missing — the cron route then fails
// loudly with a clear message instead of pretending to work.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export function getServiceClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export function getAnonClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

/** Date string (YYYY-MM-DD) in Asia/Shanghai for a given moment. */
export function shanghaiDate(d = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

/** Days since 2026-12-01 (the first generated issue) — rotation index base. */
export function daysSinceEpoch(dateStr: string): number {
  const epoch = Date.UTC(2026, 11, 1);
  const [y, m, d] = dateStr.split("-").map(Number);
  return Math.floor((Date.UTC(y, m - 1, d) - epoch) / 86400000);
}
