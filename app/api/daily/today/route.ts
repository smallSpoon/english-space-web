// Public read of the latest published generated issue.
// GET /api/daily/today → { available, date, items }
// GET /api/daily/today?date=YYYY-MM-DD → that exact date's issue only.
//   No fallback: if that date has no published rows, returns
//   { available: false, date, items: [] } — never another date's issue.
// items: [{ kind, level, title, payload, audio }] for the latest date
// with published rows (today if the cron ran, else the most recent
// earlier issue). When nothing has ever been published the site keeps
// showing the static archive (incl. the real 2026-12-01 issue on
// /daily) — this endpoint never invents a fallback date.

import { NextResponse, type NextRequest } from "next/server";
import { getAnonClient, shanghaiDate } from "../../../../lib/daily-gen/supabase-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const requested = req.nextUrl.searchParams.get("date") ?? "";
  if (requested && !/^\d{4}-\d{2}-\d{2}$/.test(requested)) {
    return NextResponse.json({ available: false, date: requested, items: [], note: `bad ?date=: ${requested} (want YYYY-MM-DD)` }, { status: 200 });
  }
  const client = getAnonClient();
  if (!client) {
    return NextResponse.json(
      { available: false, date: requested || null, items: [], note: "Supabase is not configured (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY missing)." },
      { status: 200 }
    );
  }
  const today = shanghaiDate();
  if (requested) {
    const { data, error } = await client
      .from("daily_content")
      .select("date,kind,level,title,payload,audio")
      .eq("status", "published")
      .eq("date", requested)
      .order("kind", { ascending: true });
    if (error) {
      return NextResponse.json({ available: false, date: requested, items: [], note: `daily_content read failed: ${error.message}` }, { status: 200 });
    }
    if (!data || data.length === 0) {
      return NextResponse.json({ available: false, date: requested, items: [], note: `No published issue on ${requested}.` }, { status: 200 });
    }
    const items = data.map((r: any) => ({ kind: r.kind, level: r.level, title: r.title, payload: r.payload, audio: r.audio }));
    return NextResponse.json({ available: true, date: requested, items });
  }
  const { data, error } = await client
    .from("daily_content")
    .select("date,kind,level,title,payload,audio")
    .eq("status", "published")
    .lte("date", today)
    .order("date", { ascending: false })
    .limit(8);
  if (error) {
    return NextResponse.json({ available: false, date: null, items: [], note: `daily_content read failed: ${error.message}` }, { status: 200 });
  }
  if (!data || data.length === 0) {
    return NextResponse.json({ available: false, date: null, items: [], note: "No generated issue has been published yet." }, { status: 200 });
  }
  const date = String(data[0].date);
  const items = data
    .filter((r: any) => String(r.date) === date)
    .map((r: any) => ({ kind: r.kind, level: r.level, title: r.title, payload: r.payload, audio: r.audio }));
  return NextResponse.json({ available: true, date, items });
}
