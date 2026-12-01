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
