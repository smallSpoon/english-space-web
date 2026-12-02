// Curated scene-example quotes for word cards — real lines from real
// works, each one checked verbatim against its Wikiquote page (or, for
// the Shawshank lines, against the live Wikiquote API extracts of the
// film's page) on 2026-12-02. Nothing here is written from memory and
// nothing is paraphrased: the text is the line as Wikiquote prints it.
//
// These are short quotations (one line each), shown with the work, the
// year, the speaker and a link back to the Wikiquote page — i.e. quoted
// with attribution, as Wikiquote's CC BY-SA licence requires. They are
// the fast path: a word in this table gets a real film / TV / novel
// scene instantly, without waiting on a live lookup. Any other word
// goes through the live Wikiquote lookup (lib/wikiquote.ts, server-side
// via /api/scene-quote), then the IELTS examples, then Free Dictionary.
//
// To add a line: verify it first on en.wikiquote.org (page + exact
// wording + speaker), then add the entry with the page URL. Never add
// a line from memory, from a quote-aggregator snippet, or "probably
// from" a work.

export type SceneQuote = {
  /** lookup keys — the word (base form) this line illustrates */
  words: string[];
  /** the line itself, verbatim */
  text: string;
  /** e.g. "The Shawshank Redemption" */
  work: string;
  year: number;
  /** 电影 / 电视剧 / 动画 / 小说 / 漫画 … */
  kind: string;
  /** who says it, when Wikiquote names them */
  speaker?: string;
  /** Wikiquote page for the work — the link the card shows */
  url: string;
};

export const CURATED_SCENE_QUOTES: SceneQuote[] = [
  {
    words: ["hope"],
    text: "Remember, Red: hope is a good thing, maybe the best of things, and no good thing ever dies.",
    work: "The Shawshank Redemption",
    year: 1994,
    kind: "电影",
    speaker: "Andy Dufresne（写给 Red 的信）",
    url: "https://en.wikiquote.org/wiki/The_Shawshank_Redemption",
  },
  {
    words: ["friend"],
    text: "I guess I just miss my friend.",
    work: "The Shawshank Redemption",
    year: 1994,
    kind: "电影",
    speaker: "Red",
    url: "https://en.wikiquote.org/wiki/The_Shawshank_Redemption",
  },
  {
    words: ["free"],
    text: "It was like some beautiful bird flapped into our drab little cage and made these walls dissolve away, and for the briefest of moments, every last man in Shawshank felt free.",
    work: "The Shawshank Redemption",
    year: 1994,
    kind: "电影",
    speaker: "Red",
    url: "https://en.wikiquote.org/wiki/The_Shawshank_Redemption",
  },
  {
    words: ["force"],
    text: "May the Force be with you.",
    work: "Star Wars",
    year: 1977,
    kind: "电影",
    speaker: "Han Solo",
    url: "https://en.wikiquote.org/wiki/A_New_Hope",
  },
  {
    words: ["life"],
    text: "My momma always said, \"Life was like a box of chocolates. You never know what you're gonna get.\"",
    work: "Forrest Gump",
    year: 1994,
    kind: "电影",
    speaker: "Mrs. Gump",
    url: "https://en.wikiquote.org/wiki/Forrest_Gump",
  },
  {
    words: ["money"],
    text: "Show me the money.",
    work: "Jerry Maguire",
    year: 1996,
    kind: "电影",
    speaker: "Rod Tidwell",
    url: "https://en.wikiquote.org/wiki/Jerry_Maguire",
  },
  {
    words: ["truth"],
    text: "You can't handle the truth!",
    work: "A Few Good Men",
    year: 1992,
    kind: "电影",
    speaker: "Col. Nathan R. Jessup",
    url: "https://en.wikiquote.org/wiki/A_Few_Good_Men",
  },
  {
    words: ["power"],
    text: "With great power, there must also come great responsibility.",
    work: "Amazing Fantasy #15",
    year: 1962,
    kind: "漫画",
    speaker: "旁白（Stan Lee；这句后来在 2002 年电影《Spider-Man》里由 Uncle Ben 说出）",
    url: "https://en.wikiquote.org/wiki/The_Amazing_Spider-Man",
  },
  {
    words: ["home"],
    text: "There's no place like home.",
    work: "The Wizard of Oz",
    year: 1939,
    kind: "电影",
    speaker: "Dorothy",
    url: "https://en.wikiquote.org/wiki/The_Wizard_of_Oz_(1939_film)",
  },
  {
    words: ["world"],
    text: "I'm the king of the world!",
    work: "Titanic",
    year: 1997,
    kind: "电影",
    speaker: "Jack Dawson",
    url: "https://en.wikiquote.org/wiki/Titanic_(1997_film)",
  },
  {
    words: ["dream"],
    text: "You mustn't be afraid to dream a little bigger, darling.",
    work: "Inception",
    year: 2010,
    kind: "电影",
    speaker: "Eames",
    url: "https://en.wikiquote.org/wiki/Inception_(film)",
  },
  {
    words: ["love"],
    text: "Love means never having to say you're sorry.",
    work: "Love Story",
    year: 1970,
    kind: "电影",
    speaker: "Jennifer Cavalleri",
    url: "https://en.wikiquote.org/wiki/Love_Story_(1970_film)",
  },
];

/** Small word-form set (same rules as lib/occurrences.ts wordFormsOf,
 * trimmed): base + regular inflections. Matching works both ways, so
 * tapping "dream" finds a line that says "dreams", and tapping
 * "dreams" finds a line keyed "dream" — inflection only, never a
 * different word. */
function formsOf(word: string): Set<string> {
  const b = word.toLowerCase();
  const s = new Set<string>([b, `${b}s`, `${b}es`, `${b}ed`, `${b}d`, `${b}ing`]);
  if (b.endsWith("e")) { const st = b.slice(0, -1); s.add(`${st}ing`); s.add(`${st}d`); }
  if (b.endsWith("y")) { const st = b.slice(0, -1); s.add(`${st}ies`); s.add(`${st}ied`); }
  return s;
}

/** Base-form candidates for a possibly inflected word ("dreams" →
 * "dream", "lived" → "live"/"liv"). Only used to match an entry's
 * key; the line itself is never altered. */
function baseCandidates(word: string): string[] {
  const b = word.toLowerCase();
  const out = [b];
  if (b.endsWith("ies") && b.length > 3) out.push(`${b.slice(0, -3)}y`);
  if (b.endsWith("es") && b.length > 2) out.push(b.slice(0, -2));
  if (b.endsWith("s") && !b.endsWith("ss")) out.push(b.slice(0, -1));
  if (b.endsWith("ed") && b.length > 3) { out.push(b.slice(0, -2)); out.push(b.slice(0, -1)); }
  if (b.endsWith("ing") && b.length > 4) { out.push(b.slice(0, -3)); out.push(`${b.slice(0, -3)}e`); }
  return [...new Set(out)];
}

/** The curated line for a word, if any — matched on word forms, so the
 * tapped word and the word in the line may differ only by inflection
 * ("dream" ↔ "dreams"). Returns null when no curated line covers it;
 * the caller then tries the live Wikiquote lookup. */
export function findCuratedSceneQuote(word: string): SceneQuote | null {
  const key = word.toLowerCase();
  const keys = new Set<string>([...formsOf(key), ...baseCandidates(key)]);
  for (const q of CURATED_SCENE_QUOTES) {
    if (q.words.some((w) => keys.has(w.toLowerCase()) || formsOf(w).has(key))) return q;
  }
  return null;
}

/** One-line source credit for the card, e.g.
 * "电影《The Shawshank Redemption》（1994）· Andy Dufresne · Wikiquote（CC BY-SA）" */
export function sceneQuoteSource(q: SceneQuote): string {
  return `${q.kind}《${q.work}》${q.year ? `（${q.year}）` : ""}${q.speaker ? ` · ${q.speaker}` : ""} · Wikiquote（CC BY-SA）`;
}
