// Footer visitor counter.
// GET /api/visit → { visits } — current cumulative count (0 if the
// table/row doesn't exist yet; never errors the page).
// POST /api/visit → { visits } — atomically +1 via the
// increment_site_visits() RPC (SECURITY DEFINER) and returns the new
// count. The footer component posts at most once per browser per day,
// so the number is closer to "访问人数" than raw page views.
// Table + function: supabase/site-stats.sql (run once in the Supabase
// SQL Editor); also section 11 of supabase/schema.sql.

import { NextResponse } from "next/server";
import { getAnonClient } from "../../../lib/daily-gen/supabase-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function readVisits(client: any): Promise<number> {
  const { data, error } = await client.from("site_stats").select("visits").eq("id", 1).maybeSingle();
  if (error || !data) return 0;
  return Number(data.visits) || 0;
}

export async function GET() {
  const client = getAnonClient();
  if (!client) return NextResponse.json({ visits: 0, note: "Supabase is not configured." }, { status: 200 });
  return NextResponse.json({ visits: await readVisits(client) });
}

export async function POST() {
  const client = getAnonClient();
  if (!client) return NextResponse.json({ visits: 0, note: "Supabase is not configured." }, { status: 200 });
  const { data, error } = await client.rpc("increment_site_visits");
  if (error) return NextResponse.json({ visits: await readVisits(client), note: `increment failed: ${error.message}` }, { status: 200 });
  return NextResponse.json({ visits: Number(data) || 0 });
}
