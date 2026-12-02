// Public list of published generated issues, for the /daily archive.
// GET /api/daily/archive → { available, dates: [{ date, kinds, extraKinds, complete }] }
// dates are in descending date order. kinds lists which of the four
// core kinds (ramp / daily3 / long / writing) that date has published;
// complete is true only when all four are present. extraKinds lists
// the interest modules' daily kinds (nonfic / bookrec-story /
// bookrec-nonfic) published that date, for the /interest page's
// past-fold (the /daily page ignores it, so its "{kinds.length}/4"
// display is unchanged). No content is
// returned here — a date's full issue is fetched from
// /api/daily/today?date=YYYY-MM-DD. When Supabase is not configured
// (e.g. a local build without .env.local) this returns available:false
// with an empty list, never invented dates.

import { NextResponse } from "next/server";
import { getAnonClient, shanghaiDate } from "../../../../lib/daily-gen/supabase-server";

/** The four core kinds that make a /daily issue complete. */
const CORE_KINDS = ["ramp", "daily3", "long", "writing"] as const;
/** Interest modules' daily kinds (new 2026-12-02), listed separately. */
const EXTRA_KINDS = ["nonfic", "bookrec-story", "bookrec-nonfic"] as const;

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const client = getAnonClient();
  if (!client) {
    return NextResponse.json(
      { available: false, dates: [], note: "Supabase is not configured (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY missing)." },
      { status: 200 }
    );
  }
  const today = shanghaiDate();
  const { data, error } = await client
    .from("daily_content")
    .select("date,kind")
    .eq("status", "published")
    .lte("date", today)
    .order("date", { ascending: false })
    .limit(2000);
  if (error) {
    return NextResponse.json({ available: false, dates: [], note: `daily_content read failed: ${error.message}` }, { status: 200 });
  }
  const byDate = new Map<string, Set<string>>();
  for (const r of data ?? []) {
    const d = String((r as any).date);
    if (!byDate.has(d)) byDate.set(d, new Set());
    byDate.get(d)!.add(String((r as any).kind));
  }
  const dates = [...byDate.entries()]
    .sort((a, b) => (a[0] < b[0] ? 1 : -1))
    .map(([date, kindsSet]) => {
      const kinds = CORE_KINDS.filter((k) => kindsSet.has(k));
      const extraKinds = EXTRA_KINDS.filter((k) => kindsSet.has(k));
      return { date, kinds, extraKinds, complete: kinds.length === CORE_KINDS.length };
    });
  return NextResponse.json({ available: true, dates });
}
