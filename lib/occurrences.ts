// Port of client/src/occurrences.ts (original space): cross-source
// "occurrence records" — where a word appears across all reading
// material in this space. Counts are computed from the extracted text;
// word-form coverage follows the original (regular inflections +
// irregular table). Occurrence links go to the module page of each
// source (deep jump with the word highlighted at the landing spot is
// not yet implemented on the web version — see MIGRATION-CHECKLIST.md).
import {
  GRADED_ARTICLES,
  DAILY_PACKS,
  LONG_DAYS,
  WRITING_CHECKINS,
  INTEREST_MATERIALS,
} from "./content";

const IRR: Record<string, string[]> = {
  leave: ["left"], buy: ["bought"], wake: ["woke", "woken"], sing: ["sang"], draw: ["drew"],
  grow: ["grew"], become: ["became"], eat: ["ate"], drink: ["drank"], run: ["ran"], take: ["took"],
  feel: ["felt"], sleep: ["slept"], keep: ["kept"], come: ["came"], go: ["went"], see: ["saw"],
  make: ["made"], say: ["said"], think: ["thought"], bring: ["brought"], teach: ["taught"],
  catch: ["caught"], find: ["found"], give: ["gave"], speak: ["spoke"], choose: ["chose"],
  drive: ["drove"], forget: ["forgot"], stand: ["stood"], understand: ["understood"], pay: ["paid"],
  lose: ["lost"], win: ["won"], build: ["built"], send: ["sent"], spend: ["spent"], break: ["broke"],
  wear: ["wore"], fall: ["fell", "fallen"], fly: ["flew"], sit: ["sat"], swim: ["swam"], begin: ["began"],
  hold: ["held"], meet: ["met"], tell: ["told"], lead: ["led"], rise: ["rose"], shake: ["shook"],
  mean: ["meant"], read: ["read"], show: ["showed", "shown"], travel: ["travelled", "traveled"],
};

export function wordFormsOf(word: string): Set<string> {
  const b = word.toLowerCase();
  const s = new Set<string>([b, b + "s", b + "es", b + "ed", b + "d", b + "ing", b + "ies", ...(IRR[b] ?? [])]);
  if (b.endsWith("e")) { const st = b.slice(0, -1); s.add(st + "ing"); s.add(st + "d"); s.add(st + "ed"); }
  if (b.endsWith("y")) { const st = b.slice(0, -1); s.add(st + "ies"); s.add(st + "ied"); }
  if (b.endsWith("f")) s.add(b.slice(0, -1) + "ves");
  const last = b[b.length - 1]!;
  if ("bcdfgklmnprstz".includes(last)) { s.add(b + last + "ed"); s.add(b + last + "ing"); }
  return s;
}

export function countInTexts(word: string, texts: string[]): number {
  const forms = wordFormsOf(word);
  let n = 0;
  for (const t of texts) {
    const tokens = t.toLowerCase().match(/[a-z]+/g) ?? [];
    for (const tk of tokens) if (forms.has(tk)) n++;
  }
  return n;
}

export type OccSource = "ramp" | "daily" | "long" | "writing" | "reading";
export type Occurrence = {
  source: OccSource;
  label: string;
  count: number;
  href: string;
  required?: boolean;
};

export function findOccurrences(word: string): Occurrence[] {
  const out: Occurrence[] = [];
  const w = word.trim();
  if (!w) return out;

  for (const a of GRADED_ARTICLES as any[]) {
    const texts = (a.sentences ?? []).map((s: any) => (s.parts ?? []).map((p: any) => p.t).join(""));
    const n = countInTexts(w, texts);
    if (n > 0) out.push({ source: "ramp", label: `分级阅读 · Day ${a.day}《${a.titleZh}》`, count: n, href: "/reading" });
  }

  for (const pack of DAILY_PACKS as any[]) {
    const passages = pack.passages ?? [];
    const n = countInTexts(w, passages.map((p: any) => p.text ?? ""));
    if (n > 0) out.push({ source: "daily", label: `每日三篇 · ${pack.level} Day ${pack.day}「${pack.theme}」`, count: n, href: "/daily" });
  }

  for (const d of LONG_DAYS as any[]) {
    const n = countInTexts(w, (d.sentences ?? []).map((s: any) => s.en ?? ""));
    if (n > 0) out.push({ source: "long", label: `每日长难句 · Day ${d.day}「${d.theme}」（目标词 ${d.word?.w}）`, count: n, href: "/sentences" });
  }

  for (const d of WRITING_CHECKINS as any[]) {
    const isRequired = (d.words ?? []).some((x: any) => wordFormsOf(x.w).has(w.toLowerCase()) || wordFormsOf(w).has(x.w.toLowerCase()));
    const n = countInTexts(w, [d.sample ?? ""]);
    if (n > 0 || isRequired) out.push({ source: "writing", label: `每日写作打卡 · Day ${d.day}《${d.title}》${isRequired ? " · 本篇必用词" : ""}`, count: n, href: "/writing", required: isRequired });
  }

  for (const m of INTEREST_MATERIALS as any[]) {
    const texts = [...(m.paragraphs ?? []), ...((m.sentences ?? []).map((s: any) => (s.parts ?? []).map((p: any) => p.t).join("")))];
    const n = countInTexts(w, texts);
    if (n > 0) out.push({ source: "reading", label: `兴趣阅读 · 《${m.title}》`, count: n, href: "/interest" });
  }

  return out;
}

export function totalOccurrences(word: string): number {
  return findOccurrences(word).reduce((a, o) => a + o.count, 0);
}

export type ExampleSentence = { text: string; label: string; href: string };
/** First real sentence containing the word, from the site's own reading
 * material — the scene example for a word card. Text is verbatim from
 * the extracted material, with its source label + page link. */
export function findExampleSentence(word: string): ExampleSentence | null {
  const forms = wordFormsOf(word);
  const has = (t: string) => (t.toLowerCase().match(/[a-z]+/g) ?? []).some((tk) => forms.has(tk));
  const sentencesOf = (texts: string[]): string[] => {
    const out: string[] = [];
    for (const t of texts) for (const s of t.split(/(?<=[.!?])\s+/)) if (has(s)) out.push(s.trim());
    return out;
  };
  for (const a of GRADED_ARTICLES as any[]) {
    const texts = (a.sentences ?? []).map((s: any) => (s.parts ?? []).map((p: any) => p.t).join(""));
    const s = sentencesOf(texts)[0];
    if (s) return { text: s, label: `分级阅读 · Day ${a.day}《${a.titleZh}》`, href: "/reading" };
  }
  for (const pack of DAILY_PACKS as any[]) {
    const s = sentencesOf((pack.passages ?? []).map((p: any) => p.text ?? ""))[0];
    if (s) return { text: s, label: `每日三篇 · ${pack.level} Day ${pack.day}「${pack.theme}」`, href: "/daily" };
  }
  for (const d of LONG_DAYS as any[]) {
    const s = sentencesOf((d.sentences ?? []).map((x: any) => x.en ?? ""))[0];
    if (s) return { text: s, label: `每日长难句 · Day ${d.day}「${d.theme}」`, href: "/sentences" };
  }
  for (const d of WRITING_CHECKINS as any[]) {
    const s = sentencesOf([d.sample ?? ""])[0];
    if (s) return { text: s, label: `每日写作打卡 · Day ${d.day}《${d.title}》`, href: "/writing" };
  }
  for (const m of INTEREST_MATERIALS as any[]) {
    const texts = [...(m.paragraphs ?? []), ...((m.sentences ?? []).map((s: any) => (s.parts ?? []).map((p: any) => p.t).join("")))];
    const s = sentencesOf(texts)[0];
    if (s) return { text: s, label: `兴趣阅读 · 《${m.title}》`, href: "/interest" };
  }
  return null;
}
