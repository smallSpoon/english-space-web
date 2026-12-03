// Word roots / examples / antonyms pulled from Wiktionary (free, legal,
// no key) in a batch and stored as a static JSON — the word card reads
// it instead of relying on live lookups for every word.
//
// Data file: lib/content/word-roots-examples.json
//   key = lowercase base-form word
//   { prefix?, root?, suffix?, rootMeaning?, antonyms?: string[],
//     examples?: [{ text, source, url? }] }
// Only words with real data are present; a word absent from the file
// has no verified root/example yet and the card honestly says 待核实.
// The 58 IELTS words' hand-verified data (lib/content WORD_ROOT /
// IELTS_WORDS) always takes priority over this file.
//
// The JSON is large (whole 8,732-word pool), so it is loaded lazily
// with a dynamic import the first time a word card needs it, then
// cached in memory. A missing / empty file just yields {} (no crash).

export type WordExtra = {
  prefix?: string;
  root?: string;
  suffix?: string;
  /** Short Chinese gloss of the prefix/root's meaning, e.g. "in-：往里面". */
  rootMeaning?: string;
  antonyms?: string[];
  examples?: { text: string; source: string; url?: string }[];
};

let cache: Record<string, WordExtra> | null = null;
let inflight: Promise<Record<string, WordExtra>> | null = null;

export function loadWordExtra(): Promise<Record<string, WordExtra>> {
  if (cache) return Promise.resolve(cache);
  if (inflight) return inflight;
  inflight = import("./content/word-roots-examples.json")
    .then((mod) => {
      cache = (mod.default ?? mod) as Record<string, WordExtra>;
      return cache ?? {};
    })
    .catch(() => {
      cache = {};
      return cache;
    });
  return inflight;
}

/** Synchronous lookup once the file has been loaded (undefined before that). */
export function getWordExtraSync(key: string): WordExtra | undefined {
  return cache?.[key];
}

/** Other words in the batch sharing the same root (prefer root, else
 * prefix). Used by the word card's 词根记忆 section (同类词）. */
export function sameRootWords(key: string, map: Record<string, WordExtra>, limit = 6): string[] {
  const entry = map[key];
  if (!entry) return [];
  const rootKey = entry.root || entry.prefix;
  if (!rootKey) return [];
  const out: string[] = [];
  for (const [w, e] of Object.entries(map)) {
    if (w === key) continue;
    if (entry.root && e.root === entry.root) { out.push(w); }
    else if (!entry.root && entry.prefix && e.prefix === entry.prefix) { out.push(w); }
    if (out.length >= limit) break;
  }
  return out;
}
