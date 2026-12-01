// Cron run log (read-only).
// GET /api/daily/jobs — requires CRON_SECRET (?key= or Bearer), same as
// the cron route. Returns the last 14 daily_jobs rows (newest first).
// The /daily page links here indirectly: failures are visible in this
// log; success is silent and needs no UI.

import { NextResponse, type NextRequest } from "next/server";
import { getServiceClient } from "../../../../lib/daily-gen/supabase-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ ok: false, error: "CRON_SECRET is not configured on the server." }, { status: 503 });
  }
  const bearer = req.headers.get("authorization") ?? "";
  const key = req.nextUrl.searchParams.get("key") ?? "";
  if (bearer !== `Bearer ${secret}` && key !== secret) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  const client = getServiceClient();
  if (!client) {
    return NextResponse.json({ ok: false, error: "Supabase service client unavailable." }, { status: 503 });
  }
  const { data, error } = await client
    .from("daily_jobs")
    .select("date,status,detail,created_at")
    .order("created_at", { ascending: false })
    .limit(14);
  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, jobs: data ?? [] });
}
