// Live scene-example lookup via Wikiquote (en.wikiquote.org) — the
// second, open-ended source for word-card scene examples, after the
// curated table (lib/scene-quotes.ts) and the site's own sentences.
//
// Why Wikiquote, and why server-side:
// - It is the Wikimedia sister project for quotations: every page is a
//   sourced collection of real lines from a work (film / TV / novel /
//   play / musical …), with disputed and misattributed quotes flagged
//   in their own sections. Content is CC BY-SA, so a short quotation
//   shown with the work, the speaker and a link back to the page is
//   attributed use — no subtitle site, no pirated full text, no
//   invented line.
// - Its MediaWiki API is free with no key, but CORS is NOT enabled
//   ("call it from your server"), so the browser cannot call it
//   directly. This module runs only on the server, behind
//   /api/scene-quote (Next.js route handler), with a descriptive
//   User-Agent as Wikimedia policy asks.
// - The API has no "give me a quote containing word X" endpoint, so
//   the lookup is: full-text search for the word → work pages whose
//   quotes contain it → fetch the page's plain-text extracts → take
//   the first real quote sentence containing the word (whole word,
//   25–240 chars), with the speaker from its section header or
//   dialogue prefix. Topic pages ("Hope", "Love" …) are only a
//   fallback via their search snippet, and are labelled as such.
//
// Nothing here is ever invented: if no candidate page yields a real
// sentence, this returns null and the card falls through to the
// IELTS examples / Free Dictionary / "场景例句待核实".

import type { SceneQuote } from "./scene-quotes";

const API = "https://en.wikiquote.org/w/api.php";
const UA = "english-space-web/1.0 (https://english-space-web.vercel.app; word-card scene examples)";
const FETCH_TIMEOUT_MS = 8000;

async function fetchJson(url: string): Promise<any | null> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { "User-Agent": UA, Accept: "application/json" } });
    if (!r.ok) return null;
    return (await r.json()) as any;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

function formsOf(word: string): string[] {
  const b = word.toLowerCase();
  const s = new Set<string>([b, `${b}s`, `${b}es`, `${b}ed`, `${b}d`, `${b}ing`]);
  if (b.endsWith("e")) { const st = b.slice(0, -1); s.add(`${st}ing`); s.add(`${st}d`); }
  if (b.endsWith("y")) { const st = b.slice(0, -1); s.add(`${st}ies`); s.add(`${st}ied`); }
  return [...s];
}

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Whole-word match for the word or any of its regular inflections.
 * At least one occurrence must be the word used as a word — lowercase,
 * or first in its sentence. That rejects lines where the "word" is
 * only a person's name ("Bob Hope will go to the opening…") while
 * still accepting a sentence that opens with it ("Hope is a good
 * thing, maybe the best of things…"). */
function containsWord(text: string, word: string): boolean {
  const re = new RegExp(`\\b(${formsOf(word).map(escapeRegExp).join("|")})\\b`, "gi");
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const hit = m[0];
    const next = text[m.index + hit.length] ?? "";
    // "Courage, go get help!" addresses a dog named Courage — the
    // word is a name, not the noun. A match at the very start
    // followed by a comma is a vocative, not a use of the word.
    if (hit === hit.toLowerCase() || (m.index === 0 && next !== ",")) return true;
  }
  return false;
}

const MONTH_DAY = /^(January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}$/;
const WORK_HINT = /\(film\)|\(TV series\)|\(novel\)|\(book\)|\(play\)|\(musical\)|\(anime\)|\(animated film\)|\(video game\)|\(TV show\)|\(series\)/i;
const NON_WORK_SECTION = /^(dialogue|dialogues|taglines?|quotes?|external links|cast|see also|quotes about|references)$/i;

type SearchHit = { title: string; snippet: string };

async function searchWikiquote(word: string): Promise<SearchHit[]> {
  const u = `${API}?action=query&format=json&list=search&srsearch=${encodeURIComponent(word)}&srwhat=text&srlimit=20&srprop=snippet&origin=*`;
  const j = await fetchJson(u);
  const hits = (j?.query?.search ?? []) as any[];
  return hits
    .filter((h) => typeof h?.title === "string")
    .map((h) => ({ title: h.title as string, snippet: String(h.snippet ?? "") }));
}

/** Work pages first (titled like a work), then anything else that is
 * not a date / list / bare topic page for the word itself. */
function rankCandidates(word: string, hits: SearchHit[]): string[] {
  const clean = hits
    .map((h) => h.title)
    .filter((t) => !MONTH_DAY.test(t) && !/^\d{4}$/.test(t) && !/^List of/i.test(t) && !t.startsWith("Category:"));
  const works = clean.filter((t) => WORK_HINT.test(t));
  const others = clean.filter((t) => !WORK_HINT.test(t) && t.toLowerCase() !== word.toLowerCase());
  return [...new Set([...works, ...others])].slice(0, 5);
}

function cleanLine(line: string): string {
  return line
    .replace(/\[[^\]]*\]/g, "") // stage directions: [hefts a grenade launcher]
    .replace(/^\s*[*:#]+\s*/, "")
    .replace(/\s+/g, " ")
    .trim();
}

function splitSentences(text: string): string[] {
  return text.split(/(?<=[.!?…]["”']?)\s+/).map((s) => s.trim()).filter(Boolean);
}

/** Kind label from a Wikiquote page title. Titles without a
 * parenthetical hint are usually a work's bare title ("The Shawshank
 * Redemption") — call those "作品", not "电影", so a topic page is
 * never mislabelled as a film. */
function kindOf(title: string): string {
  if (/\(novel\)|\(book\)/i.test(title)) return "小说";
  if (/\(TV series\)|\(TV show\)|\(series\)/i.test(title)) return "电视剧";
  if (/\(anime\)|\(animated film\)/i.test(title)) return "动画";
  if (/\(play\)|\(musical\)/i.test(title)) return "戏剧";
  if (/\(video game\)/i.test(title)) return "游戏";
  if (/\(film\)/i.test(title)) return "电影";
  return "作品";
}

async function quoteFromPage(title: string, word: string): Promise<SceneQuote | null> {
  const u = `${API}?action=query&format=json&prop=extracts&explaintext=1&titles=${encodeURIComponent(title)}&origin=*`;
  const j = await fetchJson(u);
  const pages = j?.query?.pages ?? {};
  const page = Object.values(pages)[0] as any;
  const extract = String(page?.extract ?? "");
  if (!extract) return null;
  // The intro (before the first == section ==) describes the work —
  // it is not a quotation. Only scan from the first section on.
  const firstSection = extract.search(/^==.+==$/m);
  const body = firstSection >= 0 ? extract.slice(firstSection) : extract;
  let section = "";
  for (const rawLine of body.split("\n")) {
    const line = rawLine.trim();
    if (!line) continue;
    const sec = line.match(/^={1,6}\s*(.+?)\s*={1,6}$/);
    if (sec) { section = sec[1].trim(); continue; }
    if (/^(Taglines?|External links|Cast|See also|References)$/i.test(section)) continue;
    // The section header is usually the speaker (a character's name).
    // "About X" sections and single-letter sections are not speakers.
    let speaker = section && !NON_WORK_SECTION.test(section) && section.length > 1 && !/^About /i.test(section) && !/\[\d+\.\d+[a-z]?\]/i.test(section)
      ? section
      : undefined;
    // Lines are sometimes written "Name: quote" even outside a
    // Dialogue section — the name is a speaker label, not part of
    // the line (it also stops "Courage:" matching the word "courage").
    let text = cleanLine(line);
    const prefix = text.match(/^([A-Z][A-Za-z .'\-]{1,40}):\s*(.+)$/);
    if (prefix) { if (!speaker) speaker = prefix[1].trim(); text = prefix[2].trim(); }
    for (const s of splitSentences(text)) {
      if (s.length < 25 || s.length > 240) continue;
      if (!containsWord(s, word)) continue;
      if (/^Note:/i.test(s) || s.includes("==")) continue;
      // A sentence that defines the word ("Hope is a desire for…")
      // is not a quotation.
      if (new RegExp(`^${escapeRegExp(word)}\\s+(is|are|was|were|means?)\\b`, "i").test(s)) continue;
      return {
        words: [word.toLowerCase()],
        text: s,
        work: title.replace(/\s*\((film|TV series|novel|book|play|musical|anime|animated film|video game)\)\s*/i, ""),
        year: 0,
        kind: kindOf(title),
        ...(speaker ? { speaker } : {}),
        url: `https://en.wikiquote.org/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`,
      };
    }
  }
  return null;
}

/** Last resort: a search snippet that is itself the quotation
 * (topic pages often snippet the quote, with its attribution).
 * Labelled as a topic-page quotation, never as a line from a work. */
function quoteFromSnippet(word: string, hits: SearchHit[]): SceneQuote | null {
  for (const h of hits) {
    const plain = h.snippet
      .replace(/<[^>]+>/g, "")
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, "&")
      .replace(/&#039;|&apos;/g, "'")
      .trim();
    for (const s of splitSentences(plain)) {
      if (s.length < 25 || s.length > 240) continue;
      if (!containsWord(s, word)) continue;
      // A snippet that defines the word ("Hope is a desire for…")
      // is not a quotation — skip it rather than present it as one.
      if (new RegExp(`^${escapeRegExp(word)}\\s+(is|are|was|were|means?)\\b`, "i").test(s)) continue;
      return {
        words: [word.toLowerCase()],
        text: s,
        work: h.title,
        year: 0,
        kind: "引文",
        url: `https://en.wikiquote.org/wiki/${encodeURIComponent(h.title.replace(/ /g, "_"))}`,
      };
    }
  }
  return null;
}

// Tiny in-memory cache (per server instance): a word's scene quote
// does not change between taps. 24 h TTL, 200 entries max.
const cache = new Map<string, { at: number; value: SceneQuote | null }>();
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

export async function fetchWikiquoteSceneQuote(word: string): Promise<SceneQuote | null> {
  const key = word.toLowerCase().trim();
  if (!/^[a-z][a-z'-]{0,39}$/.test(key)) return null;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.value;
  let value: SceneQuote | null = null;
  try {
    const hits = await searchWikiquote(key);
    for (const title of rankCandidates(key, hits)) {
      value = await quoteFromPage(title, key);
      if (value) break;
    }
    if (!value) value = quoteFromSnippet(key, hits);
  } catch {
    value = null;
  }
  if (cache.size >= 200) {
    const first = cache.keys().next().value;
    if (first) cache.delete(first);
  }
  cache.set(key, { at: Date.now(), value });
  return value;
}
