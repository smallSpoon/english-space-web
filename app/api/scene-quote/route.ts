// Scene example for a word card, from real works worldwide.
// GET /api/scene-quote?word=hope → { found, quote }
//   quote: { text, work, year, kind, speaker?, url } — a real line
//   from Wikiquote (CC BY-SA, with work + speaker + page link), found
//   by the server-side lookup in lib/wikiquote.ts.
// GET with no match → { found: false } (HTTP 200, never an error:
//   the card simply falls through to the next scene source, and
//   eventually to "场景例句待核实"). Wikiquote has no CORS, so this
//   proxy is also what makes the lookup possible from the browser.

import { NextResponse, type NextRequest } from "next/server";
import { fetchWikiquoteSceneQuote } from "../../../lib/wikiquote";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const word = (req.nextUrl.searchParams.get("word") ?? "").toLowerCase().trim();
  if (!/^[a-z][a-z'-]{0,39}$/.test(word)) {
    return NextResponse.json({ found: false, word, note: "bad ?word= (want one English word)" }, { status: 200 });
  }
  const quote = await fetchWikiquoteSceneQuote(word);
  if (!quote) {
    return NextResponse.json({ found: false, word }, { status: 200 });
  }
  return NextResponse.json(
    { found: true, word, quote },
    { headers: { "Cache-Control": "public, max-age=86400, s-maxage=86400" } }
  );
}
