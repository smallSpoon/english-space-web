// Daily generation: candidate picking with dedup + rotation.
// See README "去重规则" and "每日生成验收标准".
//
// Order of candidates for a date （根据时间来，2026-12-02 用户定）：
//   1. The hand-written pool (pools.ts) FIRST — it covers 7 days
//      (2026-12-02～12-08); within those 7 days the pool is used and
//      the LLM never fires, so the 7 days need no attention. Walked
//      in rotation order starting at daysSinceEpoch(date) %
//      pool.length, up to MAX_RETRIES candidates.
//   2. Only when the pool is exhausted for this kind (after the
//      7-day coverage) AND OPENAI_API_KEY is set: LLM candidates
//      (max 2 attempts per kind), each checked with validateGenerated()
//      + dedupCheckScoped() — the LLM takes over automatically and
//      writes new content from then on. bookrec-story /
//      bookrec-nonfic are NEVER LLM-generated: book facts must come
//      from the hand-verified pools only, so those two kinds stop
//      after the pool runs out unless the pools are extended by hand.
// A candidate that fails any check is discarded, never published.
// If every candidate fails, the kind fails with "pool exhausted" and
// the day is NOT published for that kind.
//
// Dedup history = everything already published:
//   - content_history rows (service-role read) + daily_content
//     used_topics/used_words, AND
//   - the static migrated content (42 daily3 packs, 21 long sentences,
//     7 graded articles, 7 writing check-ins, the real 2026-12-01
//     generated issue), so the generator can never repeat something
//     the site already shows.

import type { SupabaseClient } from "@supabase/supabase-js";
import { dedupCheckScoped, emptyUsed, emptyWordHistory, markUsed, markWordHistory, MAX_RETRIES, type DedupCandidate, type UsedSets, type WordHistory } from "./dedup";
import { validateGenerated } from "./validate";
import { DAILY3_POOL, LONG_POOL, NONFIC_POOL, BOOKREC_NONFIC_POOL, BOOKREC_STORY_POOL, RAMP_POOL, WRITING_POOL, TENSE_ROTATION, LEVEL_ROTATION } from "./pools";
import { daysSinceEpoch } from "./supabase-server";
import { llmEnabled, llmGenerateOne } from "./llm";
import { splitSentences } from "../text";
import type { BookrecItem, Daily3Pack, GeneratedItem, LongDay, NonficItem, RampItem, WritingItem } from "./types";
import { DAILY_PACKS, GRADED_ARTICLES, INTEREST_BOOKS, INTEREST_MATERIALS, LONG_DAYS, LONG_SENTENCES_FULL, WRITING_CHECKINS, GENERATED_1201_ITEMS } from "../content";

export type Kind = "ramp" | "daily3" | "long" | "writing" | "nonfic" | "bookrec-story" | "bookrec-nonfic";
export const KINDS: Kind[] = ["ramp", "daily3", "long", "writing", "nonfic", "bookrec-story", "bookrec-nonfic"];
/** Kinds the LLM branch may author. bookrec-story / bookrec-nonfic are
 *  NEVER LLM-generated: book facts must come from the hand-verified
 *  pools only. */
const LLM_KINDS: Kind[] = ["ramp", "daily3", "long", "writing", "nonfic"];

export function itemToCandidate(item: GeneratedItem): DedupCandidate {
  if (item.kind === "ramp")
    return { theme: item.title, targetWords: item.words.map((w) => w.w), sentences: item.sentences.map((s) => s.text) };
  if (item.kind === "daily3")
    return {
      theme: item.theme,
      targetWords: item.targetWords.map((w) => w.w),
      sentences: item.passages.flatMap((p) => splitSentences(p.text)),
    };
  if (item.kind === "long")
    return { theme: item.theme, targetWords: [item.word.w], sentences: item.sentences.map((s) => s.text) };
  if (item.kind === "nonfic")
    return { theme: item.title, targetWords: item.words.map((w) => w.w), sentences: item.paragraphs.flatMap((p) => splitSentences(p)) };
  if (item.kind === "bookrec-story" || item.kind === "bookrec-nonfic")
    return { theme: item.title, targetWords: [], sentences: [item.title] };
  if (item.kind === "writing")
    return { theme: item.title, targetWords: item.words.map((w) => w.w), sentences: splitSentences(item.sample) };
  throw new Error(`itemToCandidate: unhandled kind ${(item as any).kind}`);
}

export function itemTitle(item: GeneratedItem): string {
  if (item.kind === "ramp") return item.title;
  if (item.kind === "daily3") return item.theme;
  if (item.kind === "long") return item.theme;
  return item.title;
}

/** Static migrated content as a UsedSets base — never repeat the archive. */
export function staticUsedSets(): { used: UsedSets; sources: Record<string, number> } {
  const used = emptyUsed();
  const sources: Record<string, number> = {};
  const add = (c: DedupCandidate) => markUsed(c, used);
  try {
    DAILY_PACKS.forEach((p: any) =>
      add({
        theme: String(p.theme ?? ""),
        targetWords: (p.targetWords ?? []).map((w: any) => String(w.w ?? "")),
        sentences: (p.passages ?? []).flatMap((ps: any) => splitSentences(String(ps.text ?? ""))),
      })
    );
    sources.daily3_static = DAILY_PACKS.length;
  } catch { sources.daily3_static = 0; }
  try {
    LONG_DAYS.forEach((d: any) =>
      add({
        theme: String(d.theme ?? ""),
        targetWords: [String(d.word?.w ?? "")],
        sentences: LONG_SENTENCES_FULL.filter((s: any) => s.day === d.day).map((s: any) => String(s.text ?? "")),
      })
    );
    sources.long_static = LONG_SENTENCES_FULL.length;
  } catch { sources.long_static = 0; }
  try {
    GRADED_ARTICLES.forEach((a: any) =>
      add({
        theme: String(a.title ?? ""),
        targetWords: (a.words ?? []).map((w: any) => String(w.w ?? "")),
        sentences: (a.sentences ?? []).map((s: any) => (s.parts ?? []).map((p: any) => p.t).join("")),
      })
    );
    sources.ramp_static = GRADED_ARTICLES.length;
  } catch { sources.ramp_static = 0; }
  try {
    WRITING_CHECKINS.forEach((c: any) =>
      add({
        theme: String(c.title ?? ""),
        targetWords: (c.words ?? []).map((w: any) => String(w.w ?? "")),
        sentences: splitSentences(String(c.sample ?? "")),
      })
    );
    sources.writing_static = WRITING_CHECKINS.length;
  } catch { sources.writing_static = 0; }
  try {
    GENERATED_1201_ITEMS.forEach((it: any) => {
      const p = it.payload ?? {};
      const sentences: string[] = [];
      if (it.kind === "ramp") (p.sentences ?? []).forEach((s: any) => sentences.push(String(s.text ?? "")));
      if (it.kind === "daily3") (p.passages ?? []).forEach((ps: any) => sentences.push(...splitSentences(String(ps.text ?? ""))));
      if (it.kind === "long") (p.sentences ?? []).forEach((s: any) => sentences.push(String(s.text ?? "")));
      if (it.kind === "writing") sentences.push(...splitSentences(String(p.sample ?? "")));
      add({
        theme: String(p.theme ?? p.title ?? ""),
        targetWords: (p.targetWords ?? p.words ?? []).map((w: any) => String(w.w ?? "")),
        sentences,
      });
    });
    sources.generated_1201 = GENERATED_1201_ITEMS.length;
  } catch { sources.generated_1201 = 0; }
  try {
    // Static interest-reading archive: the 4 non-fiction materials
    // (titles + paragraph sentences) and the 7 booklist titles, so a
    // generated nonfic essay or book pick can never repeat them.
    INTEREST_MATERIALS.filter((m: any) => m.cat !== "story").forEach((m: any) =>
      add({
        theme: String(m.title ?? ""),
        targetWords: (m.words ?? []).map((w: any) => String(w.w ?? "")),
        sentences: (m.paragraphs ?? []).flatMap((p: any) => splitSentences(String(p ?? ""))),
      })
    );
    INTEREST_BOOKS.forEach((b: any) => add({ theme: String(b.title ?? ""), targetWords: [], sentences: [] }));
    sources.interest_static = INTEREST_MATERIALS.filter((m: any) => m.cat !== "story").length + INTEREST_BOOKS.length;
  } catch { sources.interest_static = 0; }
  return { used, sources };
}

/** Load the full history for dedup.
 *  `usedAll` = static archive + DB history (theme + fingerprint scope).
 *  `wordHist` = per-kind generated word history from the DB only
 *  (target-word scope — see dedup.ts). `used` is kept as an alias
 *  for `usedAll` for callers that only need the combined set. */
export async function loadUsedSets(client: SupabaseClient | null): Promise<{ usedAll: UsedSets; wordHist: WordHistory; used: UsedSets; dbRows: number; sources: Record<string, number> }> {
  const { used, sources } = staticUsedSets();
  const wordHist = emptyWordHistory();
  let dbRows = 0;
  if (!client) return { usedAll: used, wordHist, used, dbRows, sources };
  try {
    const { data: hist } = await client.from("content_history").select("kind,theme,words,fingerprint");
    (hist ?? []).forEach((row: any) => {
      if (row.theme) used.themes.add(String(row.theme).toLowerCase());
      (row.words ?? []).forEach((w: string) => {
        used.words.add(String(w).toLowerCase());
        const set = wordHist[String(row.kind)] ?? (wordHist[String(row.kind)] = new Set<string>());
        set.add(String(w).toLowerCase());
      });
      if (row.fingerprint) used.fingerprints.add(String(row.fingerprint));
      dbRows++;
    });
    const { data: dc } = await client.from("daily_content").select("kind,used_topics,used_words").eq("status", "published");
    (dc ?? []).forEach((row: any) => {
      (row.used_topics ?? []).forEach((t: string) => used.themes.add(String(t).toLowerCase()));
      (row.used_words ?? []).forEach((w: string) => {
        used.words.add(String(w).toLowerCase());
        const set = wordHist[String(row.kind)] ?? (wordHist[String(row.kind)] = new Set<string>());
        set.add(String(w).toLowerCase());
      });
    });
  } catch {
    // DB history unreadable: the static base still protects the archive;
    // the failure is recorded by the caller in daily_jobs.
  }
  return { usedAll: used, wordHist, used, dbRows, sources };
}

function poolFor(kind: Kind): GeneratedItem[] {
  if (kind === "ramp") return RAMP_POOL as GeneratedItem[];
  if (kind === "daily3") return DAILY3_POOL as GeneratedItem[];
  if (kind === "long") return LONG_POOL as GeneratedItem[];
  if (kind === "nonfic") return NONFIC_POOL as GeneratedItem[];
  if (kind === "bookrec-story") return BOOKREC_STORY_POOL as GeneratedItem[];
  if (kind === "bookrec-nonfic") return BOOKREC_NONFIC_POOL as GeneratedItem[];
  return WRITING_POOL as GeneratedItem[];
}

/** Pick one clean pool candidate in rotation order for this date. */
export function pickPoolCandidate(kind: Kind, dateStr: string, usedAll: UsedSets, wordHist: WordHistory): { item: GeneratedItem | null; attempts: string[] } {
  const pool = poolFor(kind);
  const start = ((daysSinceEpoch(dateStr) % pool.length) + pool.length) % pool.length;
  const attempts: string[] = [];
  for (let n = 0; n < Math.min(MAX_RETRIES, pool.length); n++) {
    const item = pool[(start + n) % pool.length]!;
    const errors = validateGenerated(item);
    if (errors.length) {
      attempts.push(`pool[${(start + n) % pool.length}] validation failed: ${errors.join("; ")}`);
      continue;
    }
    const dup = dedupCheckScoped(itemToCandidate(item), kind, usedAll, wordHist);
    if (dup) {
      attempts.push(`pool[${(start + n) % pool.length}] dedup: ${dup}`);
      continue;
    }
    return { item, attempts };
  }
  return { item: null, attempts };
}

export type GenerateDayResult = {
  items: Partial<Record<Kind, GeneratedItem>>;
  failures: string[];
  attempts: Record<string, string[]>;
  /** Rotation actually used (for the log). */
  rotation: { level: string; tense: string };
};

/** Generate all four kinds for one date. Never throws for a single kind.
 *  `usedAll` / `wordHist` are mutated as items are picked (see
 *  dedup.ts scoping): picked items are marked used in both. */
export async function generateDay(dateStr: string, usedAll: UsedSets, wordHist: WordHistory): Promise<GenerateDayResult> {
  const dayIdx = daysSinceEpoch(dateStr);
  const rotation = {
    level: LEVEL_ROTATION[((dayIdx % LEVEL_ROTATION.length) + LEVEL_ROTATION.length) % LEVEL_ROTATION.length]!,
    tense: TENSE_ROTATION[((dayIdx % TENSE_ROTATION.length) + TENSE_ROTATION.length) % TENSE_ROTATION.length]!,
  };
  const items: Partial<Record<Kind, GeneratedItem>> = {};
  const failures: string[] = [];
  const attempts: Record<string, string[]> = {};

  // Within-day rule (see dedup.ts): all six kinds are picked against
  // the PRE-DAY snapshots, so a word shared by two kinds on the same
  // day does not block either. Only after all six are picked are
  // they marked used in the live sets.
  const snapAll: UsedSets = { themes: new Set(usedAll.themes), words: new Set(usedAll.words), fingerprints: new Set(usedAll.fingerprints) };
  const snapWords: WordHistory = {};
  for (const [k, s] of Object.entries(wordHist)) snapWords[k] = new Set(s);

  for (const kind of KINDS) {
    const log: string[] = [];
    let picked: GeneratedItem | null = null;
    // 1) Pool branch first （根据时间来：手写题库先走，7 天量
    // 12-02～12-08 内用题库、不用管；题库耗尽后自动走 LLM）。
    const r = pickPoolCandidate(kind, dateStr, snapAll, snapWords);
    log.push(...r.attempts);
    picked = r.item;
    // 2) LLM branch — only when the pool is exhausted for this kind
    // (after the 7-day coverage), a key is configured, and never for
    // bookrec-story / bookrec-nonfic (book facts come from the
    // verified pools only).
    if (!picked && llmEnabled() && LLM_KINDS.includes(kind)) {
      for (let a = 0; a < 2 && !picked; a++) {
        const res = await llmGenerateOne(kind, rotation.level, "", rotation.tense);
        if (!res || !res.item) {
          log.push(`llm attempt ${a + 1}: no candidate`);
          continue;
        }
        if (res.errors.length) {
          log.push(`llm attempt ${a + 1}: validation failed: ${res.errors.join("; ")}`);
          continue;
        }
        const dup = dedupCheckScoped(itemToCandidate(res.item), kind, snapAll, snapWords);
        if (dup) {
          log.push(`llm attempt ${a + 1}: dedup: ${dup}`);
          continue;
        }
        picked = res.item;
        log.push(`llm attempt ${a + 1}: accepted`);
      }
      if (!picked) log.push("llm exhausted (2 attempts)");
    }
    if (picked) {
      items[kind] = picked;
    } else {
      failures.push(`${kind}: pool exhausted — no clean candidate in ${MAX_RETRIES} retries (all repeats or invalid)`);
    }
    attempts[kind] = log;
  }
  // Mark the whole day used only now (see snapshot comment above).
  for (const [kind, item] of Object.entries(items) as [Kind, GeneratedItem][]) {
    markUsed(itemToCandidate(item), usedAll);
    markWordHistory(itemToCandidate(item), kind, wordHist);
  }
  return { items, failures, attempts, rotation };
}

/** All sentence texts of an item, in reading order (for audio synthesis). */
export function itemSentences(item: GeneratedItem): string[] {
  if (item.kind === "ramp") return item.sentences.map((s) => s.text);
  if (item.kind === "daily3") return item.passages.flatMap((p) => splitSentences(p.text));
  if (item.kind === "long") return item.sentences.map((s) => s.text);
  if (item.kind === "nonfic") return item.paragraphs.flatMap((p) => splitSentences(p));
  if (item.kind === "bookrec-story" || item.kind === "bookrec-nonfic") return [item.title];
  if (item.kind === "writing") return splitSentences(item.sample);
  throw new Error(`itemSentences: unhandled kind ${(item as any).kind}`);
}
