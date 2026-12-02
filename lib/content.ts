// Extracted content loaders — verbatim data from
// lib/content/extracted/*.json (see extraction-report.md). No rewriting.
import longRaw from "./content/extracted/extracted-long-sentences.json";
import dailyRaw from "./content/extracted/extracted-daily-three.json";
import writingRaw from "./content/extracted/extracted-writing.json";
import ieltsRaw from "./content/extracted/extracted-ielts.json";
import readingRaw from "./content/extracted/extracted-reading.json";
import pronRaw from "./content/extracted/extracted-pronunciation.json";
import generatedRaw from "./content/extracted/extracted-daily-generated.json";
import catalogRaw from "./content/extracted/raw/review-catalog.json";
import appRaw from "./content/extracted/extracted-app.json";
import listeningRaw from "./content/extracted/extracted-listening.json";
import assessRaw from "./content/extracted/extracted-assess.json";
import { EXTRA_GLOSS } from "./extra-gloss";

export const LONG_SENTENCES_FULL: any[] = (longRaw as any).sentences ?? [];
export const LONG_DAYS: any[] = (longRaw as any).days ?? [];
export const LONG_STYLE_NOTES: Record<string, any> = (longRaw as any).long_style_notes ?? {};

export const DAILY_LEVELS: any[] = (dailyRaw as any).levels ?? [];
export const DAILY_PACKS: any[] = (dailyRaw as any).packs ?? [];

export const WRITING_CHECKINS: any[] = (writingRaw as any).checkins ?? [];
export const WRITING_SAMPLE_ZH: Record<string, string> = (writingRaw as any).sample_zh ?? {};
export const WRITING_SAMPLE_SENTENCE_COUNT = 39; // quote-aware split; task target said 38 — see README

export const IELTS_WORDS: any[] = (ieltsRaw as any).words ?? [];

export const GRADED_ARTICLES: any[] = (readingRaw as any).graded_reading?.articles ?? [];
export const RAZ_LEVELS: any[] = (readingRaw as any).graded_reading?.raz_levels ?? [];
export const ORT_LEVELS: any[] = (readingRaw as any).graded_reading?.ort_levels ?? [];
export const COMMON_GLOSS: Record<string, any> = (readingRaw as any).graded_reading?.common_gloss ?? {};
export const RAMP_NOTES: Record<string, any> = (readingRaw as any).graded_reading?.notes ?? {};

export const INTEREST_MATERIALS: any[] = (readingRaw as any).interest_reading?.materials ?? [];
export const AO3_WORKS: any[] = (readingRaw as any).interest_reading?.ao3_works ?? [];
export const INTEREST_BOOKS: any[] = (readingRaw as any).interest_reading?.books ?? [];
export const MATERIAL_FULL_ZH: Record<string, any> = (readingRaw as any).interest_reading?.material_full_zh ?? {};
export const AO3_NOTES: Record<string, any> = (readingRaw as any).interest_reading?.notes_ao3 ?? {};

export const PRON_SOUNDS: any[] = (pronRaw as any).sounds ?? [];
export const PRON_LAYERS: any[] = (pronRaw as any).ipa_layers ?? [];
export const PHONICS_STAGES: any[] = (pronRaw as any).phonics_stages ?? [];
export const TONGUE_PRESETS: Record<string, any> = (pronRaw as any).tongue_presets ?? {};
export const WORD_IPA: Record<string, any> = (pronRaw as any).word_ipa ?? {};

// Daily generated content: ONLY 2026-12-01 is real. 12-02..12-07 are
// fallbacks returning the 12-01 issue — never present them as that day's content.
export const GENERATED_BY_DATE: Record<string, any> = (generatedRaw as any).by_date ?? {};
export const GENERATED_1201_ITEMS: any[] = GENERATED_BY_DATE["2026-12-01"]?.items ?? [];

// Review catalogue (75 items) used to seed a user's review_items on first use.
export const REVIEW_CATALOG: any[] = (catalogRaw as any[]) ?? [];
export function catalogItemType(kind: string): string {
  if (kind === "long") return "sentence";
  if (kind === "grammar") return "grammar";
  return "writing_word";
}

// Original-space App.tsx data, extracted verbatim 2026-12-02 (see
// extracted-app.json): curriculum stages, framework map, ESL system,
// Socratic questions, Feynman reference material, quizzes, anatomy demos.
export const APP_DATA: any = appRaw as any;
export const ANATOMIES: any[] = APP_DATA.ANATOMIES ?? [];
export const FAM_LEVELS: any[] = APP_DATA.FAM ?? [];
export const GRAMMAR_STAGES: any[] = APP_DATA.GRAMMAR_STAGES ?? [];
export const PRON_STAGES: any[] = APP_DATA.PRON_STAGES ?? [];
export const CEFR_LEVELS: any[] = APP_DATA.CEFR_LEVELS ?? [];
export const ESL_IDEAS: any[] = APP_DATA.ESL_IDEAS ?? [];
export const HAND_STEPS: any[] = APP_DATA.HAND_STEPS ?? [];
export const COMPARE_ROWS: any[] = APP_DATA.COMPARE_ROWS ?? [];
export const GRAFT_ROWS: any[] = APP_DATA.GRAFT_ROWS ?? [];
export const ESL_STAGES: any[] = APP_DATA.ESL_STAGES ?? [];
export const ESL_RESOURCES: any[] = APP_DATA.ESL_RESOURCES ?? [];
export const LESSON_LINKS: Record<string, string> = APP_DATA.LESSON_LINKS ?? {};
export const MAP_LAYERS: any[] = APP_DATA.MAP_LAYERS ?? [];
export const MAP_NODES: any[] = APP_DATA.MAP_NODES ?? [];
export const SOCRATIC: Record<string, string[]> = APP_DATA.SOCRATIC ?? {};
export const FEYNMAN_CRITERIA: string[] = APP_DATA.FEYNMAN_CRITERIA ?? [];
export const QUIZZES: any[] = APP_DATA.QUIZZES ?? [];
export const PILLAR_EXTRAS: Record<string, any> = APP_DATA.PILLAR_EXTRAS ?? {};
export const TOPIC_EXTRAS: Record<string, any> = APP_DATA.TOPIC_EXTRAS ?? {};

// Listening materials (6) + per-line translations, extracted verbatim
// from the original space's listen.tsx (extracted-listening.json).
export const LISTEN_ITEMS: any[] = (listeningRaw as any).LISTEN_ITEMS ?? [];
export const LISTEN_ZH: Record<string, string[]> = (listeningRaw as any).LISTEN_ZH ?? {};

// CEFR placement test (18 questions) + level advice, extracted verbatim
// from the original space's assess.tsx (extracted-assess.json).
export const PLACEMENT: any[] = (assessRaw as any).PLACEMENT ?? [];
export const LEVEL_ADVICE: Record<string, any> = (assessRaw as any).LEVEL_ADVICE ?? {};

// Word-friends (认人档案) from the original space's own database extract
// (raw/db-yingyu.json word_friends, 6 words). Personal data (mistakes,
// progress marks, outputs) from that extract is NOT migrated.
import wordFriendsRaw from "./content/extracted/raw/db-yingyu.json";
export const WORD_FRIENDS: any[] = (wordFriendsRaw as any).word_friends ?? [];

/**
 * GLOBAL_GLOSS — one site-wide fallback gloss table, built verbatim from
 * data already extracted from the original space. Why it exists: the word
 * card used to consult only (1) the current article's own focus words,
 * (2) the 6-word 认人档案, (3) the 139-word COMMON_GLOSS. A word that is
 * a focus word in one article therefore showed "暂无释义" in every other
 * article, and each article's own `gloss` dictionary (25–47 entries per
 * graded/AO3 article, the original space's `a.gloss[low] ?? COMMON_GLOSS`)
 * was extracted but never consulted at all. Measured 2026-12-02 on every
 * tappable article text on the site (1,947 distinct non-stop words):
 * the old chain covered only 338 words (17.4%, 69.3% of tokens missing).
 * This table + the per-article gloss + irregular-lemma lookup lifts that
 * to ~50% distinct / ~65% of tokens before any new entries are added.
 * Sources, in priority order (first entry wins; polysemous words show
 * their most common sense): per-article `gloss`, per-article focus
 * words, daily-pack target words, long-sentence target words, writing
 * check-in words, IELTS words (meaning_zh). Nothing here is invented.
 */
export type GlobalGlossEntry = {
  pos?: string;
  zh: string;
  phonetic?: string;
  f?: string;
  colloc?: string[];
};
export const GLOBAL_GLOSS: Record<string, GlobalGlossEntry> = (() => {
  const m: Record<string, GlobalGlossEntry> = {};
  const add = (w: any, zh: any, pos?: any, phonetic?: any, f?: any, colloc?: any) => {
    const k = String(w ?? "").toLowerCase().trim();
    if (!k || !zh || m[k]) return;
    m[k] = { zh: String(zh), ...(pos ? { pos: String(pos) } : {}), ...(phonetic ? { phonetic: String(phonetic) } : {}), ...(f ? { f: String(f) } : {}), ...(colloc?.length ? { colloc } : {}) };
  };
  for (const a of GRADED_ARTICLES) {
    for (const [k, v] of Object.entries((a as any).gloss ?? {})) add(k, (v as any).zh, (v as any).pos);
    for (const w of (a as any).words ?? []) add(w.w, w.zh, w.pos, w.phonetic, w.f, w.colloc);
  }
  for (const mat of INTEREST_MATERIALS) {
    for (const [k, v] of Object.entries((mat as any).gloss ?? {})) add(k, (v as any).zh, (v as any).pos);
    for (const w of (mat as any).words ?? []) add(w.w, w.zh, w.pos, w.phonetic, w.f, w.colloc);
  }
  for (const p of DAILY_PACKS) for (const w of (p as any).targetWords ?? []) add(w.w, w.zh, w.pos, w.phonetic, w.f);
  for (const d of LONG_DAYS) add((d as any).word?.w, (d as any).word?.zh, (d as any).word?.pos, (d as any).word?.phonetic, (d as any).word?.f);
  for (const c of WRITING_CHECKINS) for (const w of (c as any).words ?? []) add(w.w, w.zh, w.pos, w.phonetic);
  for (const w of IELTS_WORDS) add(w.word, w.meaning_zh, w.pos, w.phonetic_uk, w.etymology, w.collocations);
  // Supplementary glosses for the most frequent words still missing after
  // the extracted tables (lib/extra-gloss.ts — each entry checked against
  // the Free Dictionary API / Wiktionary first definitions, 2026-12-02).
  // Extracted data above takes priority: only fill keys still missing.
  for (const [k, v] of Object.entries(EXTRA_GLOSS)) {
    if (!m[k]) m[k] = { zh: v.zh, ...(v.pos ? { pos: v.pos } : {}) };
  }
  return m;
})();

/**
 * WORD_LEVEL — per-word CEFR level, built ONLY from level data already
 * extracted in this repo (no invented levels):
 * - Daily packs: target words carry the pack's CEFR level (A1–C2).
 * - Writing check-ins: required words carry the check-in's level.
 * - Graded reading: focus words + gloss keys carry the article's CEFR
 *   level parsed from its levelLabel ("CEFR A1（对照估计）" etc.).
 * - Interest reading: focus words + gloss keys carry the material's
 *   level field (B1 / B2 / C1; "B1–B2" counts as B1, its lower bound).
 * A word seen at several levels takes the LOWEST (its first introduction
 * level). Words with no level data here are NOT in this map: the card
 * says "等级待核对" and treats them as above the user's level (full card),
 * per the user's rule — never a made-up level.
 * Coverage (2026-12-02): ~650 words levelled this way; IELTS words have
 * no CEFR field in the extract, so they stay unlevelled (full card).
 */
export type WordLevelInfo = { level: string; source: string };
export const WORD_LEVEL: Record<string, WordLevelInfo> = (() => {
  const m: Record<string, WordLevelInfo> = {};
  const order: Record<string, number> = { A1: 1, A2: 2, B1: 3, B2: 4, C1: 5, C2: 6 };
  const add = (w: any, level: any, source: string) => {
    const k = String(w ?? "").toLowerCase().trim();
    const lv = String(level ?? "").match(/A1|A2|B1|B2|C1|C2/)?.[0];
    if (!k || !lv) return;
    if (!m[k] || order[lv] < order[m[k].level]) m[k] = { level: lv, source };
  };
  for (const p of DAILY_PACKS) for (const w of (p as any).targetWords ?? []) add(w.w, p.level, `每日三篇 ${p.level}`);
  for (const c of WRITING_CHECKINS) for (const w of (c as any).words ?? []) add(w.w, c.level, `写作打卡 ${c.level}`);
  for (const a of GRADED_ARTICLES) {
    const lv = String((a as any).levelLabel ?? "").match(/CEFR\s+(A1|A2|B1|B2|C1|C2)/)?.[1];
    if (!lv) continue;
    for (const w of (a as any).words ?? []) add(w.w, lv, `分级阅读 ${lv}`);
    for (const k of Object.keys((a as any).gloss ?? {})) add(k, lv, `分级阅读 ${lv}`);
  }
  for (const mat of INTEREST_MATERIALS) {
    for (const w of (mat as any).words ?? []) add(w.w, mat.level, `兴趣阅读 ${mat.level}`);
    for (const k of Object.keys((mat as any).gloss ?? {})) add(k, mat.level, `兴趣阅读 ${mat.level}`);
  }
  return m;
})();

/**
 * WORD_ROOT — verified root/affix + etymology, from the IELTS words
 * extract only (58 words, each with prefix/root/suffix/etymology
 * verified in the IELTS space). Any other word: "词根待核对", never
 * invented. A focus word's own讲解句 f may still mention a root picture
 * (e.g. uproot) — that stays visible as the讲解句, separate from this.
 */
export type WordRootInfo = { prefix?: string; root?: string; suffix?: string; etymology?: string; mnemonic?: string };
export const WORD_ROOT: Record<string, WordRootInfo> = (() => {
  const m: Record<string, WordRootInfo> = {};
  for (const w of IELTS_WORDS) {
    const k = String(w.word ?? "").toLowerCase().trim();
    if (!k) continue;
    m[k] = {
      ...(w.prefix ? { prefix: String(w.prefix) } : {}),
      ...(w.root ? { root: String(w.root) } : {}),
      ...(w.suffix ? { suffix: String(w.suffix) } : {}),
      ...(w.etymology ? { etymology: String(w.etymology) } : {}),
      ...(w.mnemonic ? { mnemonic: String(w.mnemonic) } : {}),
    };
  }
  return m;
})();
