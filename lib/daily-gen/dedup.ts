// Dedup rules for the daily generator (see README "去重规则").
//
// Every generated item is checked BEFORE publishing against everything
// already published (content_history table):
//  1. theme — the item's theme must not equal any earlier theme;
//  2. target words — none of the item's target words may have been used before;
//  3. sentence fingerprint — every sentence's fingerprint
//     (sha256 of lowercase text with punctuation/whitespace stripped)
//     must not match any earlier sentence.
// Any hit discards the candidate; the picker retries with the next
// candidate (rotation order), up to MAX_RETRIES. If all candidates are
// exhausted the job fails with "pool exhausted" instead of publishing
// a repeat — a repeat is never published silently.
//
// SCOPING (decided 2026-12-02 after a real test showed the strict
// version can never publish — see generateDay test):
//   - theme + sentence fingerprint are checked against EVERYTHING,
//     including the static archive (42 daily3 packs, 21 long sentences,
//     7 graded articles, 7 writing check-ins, the 2026-12-01 issue).
//     A generated sentence or theme never repeats anything on the site.
//   - target words are checked against GENERATED history only
//     (content_history + daily_content), NOT the static archive.
//     Why: the static archive already holds 399 words of the core
//     curriculum (sun, rain, help, bridge, memory …). Requiring a
//     generated item to avoid all of them would make any finite pool
//     unusable on day 1 — the long pool reuses the curriculum's own
//     7 target words by design — and would forbid teaching a core word
//     again. The user-facing guarantee is unchanged: no target word
//     repeats across GENERATED days, so every day's issue differs from
//     every earlier generated day.
//   - target words are scoped PER KIND: a word may repeat across
//     kinds (ramp's "memory" vs long's "memory") and across the
//     static archive, but never within the same kind on an earlier
//     generated day. Reason: the pool kinds share core words by
//     design (memory, silence, hurry appear in several kinds), and
//     the original space's own pedagogy repeats a day's words across
//     modules. A global word check would burn the 7-item pools in
//     6 days (verified by simulation 2026-12-02); per-kind scoping
//     gives the designed 7 days, and theme + sentence fingerprint
//     are still global, so no article or sentence ever repeats.
//   - Consequence: each pool holds 7 items, so the pool path covers
//     7 days. On day 8 every pool word is used and the job logs
//     "pool exhausted" instead of publishing a repeat. The pool must
//     then be refilled, or the LLM branch (OPENAI_API_KEY) must be
//     enabled so fresh words are authored each day.
//   - WITHIN one day, the four kinds (ramp / daily3 / long / writing)
//     do NOT dedup target words against each other: the user's rule is
//     "not the same as any EARLIER day", and the original space's own
//     pedagogy reuses the day's words across modules (long sentences
//     and the writing check-in deliberately repeat the day's words).
//     Theme + sentence fingerprint still must differ within the day.
//     generateDay therefore picks all four kinds against the
//     pre-day snapshots and only marks them used afterwards.
//
// Rotation tables (also in pools.ts): CEFR level, theme and tense rotate
// by date — the candidate order for a date starts at the rotation index
// for that date, so consecutive days walk the pool instead of repeating
// day 1 every day.

import { createHash } from "node:crypto";

export const MAX_RETRIES = 10;

export function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, "")
    .trim();
}

export function sentenceFingerprint(sentence: string): string {
  return createHash("sha256").update(normalizeText(sentence)).digest("hex").slice(0, 16);
}

export type UsedSets = {
  themes: Set<string>;
  words: Set<string>;
  fingerprints: Set<string>;
};

/** Target-word history, scoped per kind (see dedupCheckScoped). */
export type WordHistory = Partial<Record<string, Set<string>>>;

export function emptyWordHistory(): WordHistory {
  return {};
}

export function emptyUsed(): UsedSets {
  return { themes: new Set(), words: new Set(), fingerprints: new Set() };
}

export type DedupCandidate = {
  theme: string;
  targetWords: string[];
  sentences: string[];
};

/** Returns the first failing rule, or null when the candidate is clean. */
export function dedupCheck(c: DedupCandidate, used: UsedSets): string | null {
  if (used.themes.has(c.theme.toLowerCase())) return `theme repeat: ${c.theme}`;
  const dupWord = c.targetWords.find((w) => used.words.has(w.toLowerCase()));
  if (dupWord) return `target word repeat: ${dupWord}`;
  const dupFp = c.sentences
    .map((s) => sentenceFingerprint(s))
    .find((f) => used.fingerprints.has(f));
  if (dupFp) return `sentence fingerprint repeat: ${dupFp}`;
  return null;
}

/**
 * Scoped check used by the pipeline (see header comment):
 * theme + sentence fingerprint vs `usedAll` (static archive + generated
 * history), target words vs `wordHist[kind]` (that kind's generated
 * history only — words may repeat across kinds and across the static
 * archive, but never within the same kind on an earlier generated day).
 */
export function dedupCheckScoped(c: DedupCandidate, kind: string, usedAll: UsedSets, wordHist: WordHistory): string | null {
  if (usedAll.themes.has(c.theme.toLowerCase())) return `theme repeat: ${c.theme}`;
  const seen = wordHist[kind] ?? new Set<string>();
  const dupWord = c.targetWords.find((w) => seen.has(w.toLowerCase()));
  if (dupWord) return `target word repeat (${kind} generated history): ${dupWord}`;
  const dupFp = c.sentences
    .map((s) => sentenceFingerprint(s))
    .find((f) => usedAll.fingerprints.has(f));
  if (dupFp) return `sentence fingerprint repeat: ${dupFp}`;
  return null;
}

/** Mark a candidate used in the word history of its kind. */
export function markWordHistory(c: DedupCandidate, kind: string, wordHist: WordHistory): void {
  const set = wordHist[kind] ?? (wordHist[kind] = new Set<string>());
  c.targetWords.forEach((w) => set.add(w.toLowerCase()));
}

export function markUsed(c: DedupCandidate, used: UsedSets): void {
  used.themes.add(c.theme.toLowerCase());
  c.targetWords.forEach((w) => used.words.add(w.toLowerCase()));
  c.sentences.forEach((s) => used.fingerprints.add(sentenceFingerprint(s)));
}
