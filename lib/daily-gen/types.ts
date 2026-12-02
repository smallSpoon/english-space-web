// Generated-content types. These MUST match the input shapes of the
// existing page components (ArticleReader / PlainReader / HiddenDetails /
// FeynmanBox inputs) — the daily generator produces the same structures
// the static migrated content uses, never a simplified version.
// See README "每日生成验收标准".

export type Role = "subj" | "pred" | "obj" | "clause" | "mod" | "plain";
export type SegPart = { t: string; role: Role };

export type GenWord = {
  w: string;
  pos: string;
  zh: string;
  /** IPA, e.g. "/ˈmɔːnɪŋ/" — required: word cards show phonetic + speech. */
  ph: string;
  f: string;
  colloc?: string[];
};

export type GenSentence = {
  text: string;
  zh: string;
  /** 主谓宾切分 — required for graded reading / AO3-style articles. */
  parts: SegPart[];
  audioUrl?: string | null;
};

export type RampItem = {
  kind: "ramp";
  title: string;
  titleZh: string;
  levelLabel: string;
  ramp: 1 | 2 | 3;
  intro: string;
  sentences: GenSentence[];
  fullZh: string;
  words: GenWord[];
  grammar: string[];
  quiz?: { q: string; options: string[]; answer: number; explain?: string }[];
  sourceName: string;
  sourceDate: string;
  sourceUrl?: string;
  sourceNote: string;
};

export type Daily3Passage = {
  title: string;
  text: string;
  gist: string;
  ladder: string;
  sentenceZh: string[];
  /** 同一词三种用法：word -> [本篇实际形式, 语法点, 为什么用这个形式] */
  forms: Record<string, [string, string, string]>;
  sentenceAudio?: (string | null)[];
};

export type Daily3Pack = {
  kind: "daily3";
  level: string;
  theme: string;
  targetWords: GenWord[];
  passages: Daily3Passage[];
};

export type LongSentence = {
  text: string;
  translation: string;
  backbone: string;
  analysis: string[];
  socratic: string[];
  audioUrl?: string | null;
};

export type LongDay = {
  kind: "long";
  theme: string;
  word: GenWord;
  sentences: LongSentence[];
};

export type WritingItem = {
  kind: "writing";
  level: string;
  title: string;
  task: string;
  requirement: string;
  words: GenWord[];
  socratic: string[];
  steps: string[];
  sample: string;
  sampleZh: string;
  points: string[];
  sampleAudio?: (string | null)[];
};

/**
 * Daily non-fiction / business-writing piece (kind "nonfic", new 2026-12-02).
 * Same shape as an original-space interest-reading non-fiction material
 * (paragraphs + per-paragraph fullZh + target words + grammar + concepts
 * + quiz), so the /interest page renders it with the same components
 * (PlainReader / AudioButton / HiddenDetails) — never a simplified render.
 * Text is ORIGINAL, authored for the generator (like the ramp pool):
 * never copied from a published book, never a copyrighted full text.
 * subtype alternates finance essay / business-writing sample by pool day.
 */
export type NonficItem = {
  kind: "nonfic";
  title: string;
  titleZh: string;
  level: string;
  subtype: "finance" | "business";
  intro: string;
  paragraphs: string[];
  /** One plain-language Chinese translation per paragraph, in order. */
  fullZh: string[];
  gist: string;
  words: GenWord[];
  grammar: string[];
  concepts?: { term: string; plain: string }[];
  quiz?: { q: string; options: string[]; answer: number; explain?: string }[];
  sourceName: string;
  sourceDate: string;
  sourceNote: string;
  /** Verified per-sentence audio URLs, aligned with itemSentences(item). */
  sentenceAudio?: (string | null)[];
};

/**
 * Daily book recommendation (kinds "bookrec-story" / "bookrec-nonfic",
 * split 2026-12-02: the booklist shows 2 books a day — one BL novel
 * and one non-fiction writing book). One REAL, published book per
 * kind per day — author / publisher / year / links must be verified
 * against a real source (publisher page, Google Books or Open Library)
 * before the item enters the pool; the LLM branch is NEVER used for
 * these kinds, so no book fact can be invented at runtime.
 * Only the recommendation + lawful purchase/borrow entry is shown;
 * no copyrighted full text, no pirated link.
 */
export type BookrecItem = {
  kind: "bookrec-story" | "bookrec-nonfic";
  title: string;
  titleZh: string;
  author: string;
  publisher: string;
  year: string;
  level: string;
  cat: "story" | "nonfic";
  rights: string;
  intro: string;
  tip: string;
  links: { label: string; url: string }[];
  sourceName: string;
  sourceDate: string;
  sourceNote: string;
  authorNote?: string;
};

export type GeneratedItem = RampItem | Daily3Pack | LongDay | WritingItem | NonficItem | BookrecItem;

/** Compact segment encoding used in pools.ts: "text~role|text~role". */
export function seg(s: string): SegPart[] {
  return s.split("|").map((chunk) => {
    const i = chunk.lastIndexOf("~");
    if (i < 0) return { t: chunk, role: "plain" as Role };
    return { t: chunk.slice(0, i), role: chunk.slice(i + 1) as Role };
  });
}
