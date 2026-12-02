// Acceptance validation for generated content (README "每日生成验收标准").
// A generated item is publishable ONLY if every check passes:
//  - ramp: title/zh/level/intro, ≥3 sentences each with zh + parts
//    (subj/pred present) + fullZh, ≥3 words each with zh/pos/ph,
//    ≥1 grammar point; audio URLs are checked separately (see verify.ts)
//  - daily3: level/theme, 5 target words (zh/pos/ph), 3 passages each
//    with text/gist/ladder, sentenceZh aligned with split sentences,
//    forms for EVERY target word in EVERY passage
//  - long: theme/word (zh/pos/ph), 3 sentences each with translation,
//    backbone, ≥1 analysis line, ≥1 socratic question
//  - writing: level/title/task/requirement, 5 words (zh/pos/ph),
//    ≥1 socratic, ≥3 steps, sample + sampleZh, ≥1 point
//  - nonfic: title/zh/level/subtype/intro, ≥3 paragraphs each with an
//    aligned fullZh translation, ≥4 words (zh/pos/ph), ≥1 grammar
//    point, sourceName; sentences are the paragraphs split for audio
//  - bookrec: title/zh/author/publisher/year/intro/tip, ≥1 verified
//    link (http/https, no invented URL), sourceName; NO audio —
//    there is no spoken text, so the cron route skips audio for it
//    (see verifyItemFieldsOnly). A book fact may only come from the
//    hand-verified pool, never from the LLM branch.
// Missing any required field = generation failure: the item is NOT
// published and the failure is logged to daily_jobs.

import type { BookrecItem, Daily3Pack, GeneratedItem, LongDay, NonficItem, RampItem, WritingItem } from "./types";
import { splitSentences } from "../text";

function isNonEmpty(s: unknown): s is string {
  return typeof s === "string" && s.trim().length > 0;
}

function checkWord(w: any, errors: string[], where: string) {
  if (!w || !isNonEmpty(w.w)) errors.push(`${where}: missing word`);
  if (!isNonEmpty(w?.pos)) errors.push(`${where}: missing pos`);
  if (!isNonEmpty(w?.zh)) errors.push(`${where}: missing zh`);
  if (!isNonEmpty(w?.ph)) errors.push(`${where}: missing phonetic (ph)`);
  if (!isNonEmpty(w?.f)) errors.push(`${where}: missing feature note (f)`);
}

function checkRamp(r: RampItem, errors: string[]) {
  if (!isNonEmpty(r.title)) errors.push("ramp: missing title");
  if (!isNonEmpty(r.titleZh)) errors.push("ramp: missing titleZh");
  if (!isNonEmpty(r.levelLabel)) errors.push("ramp: missing levelLabel");
  if (!isNonEmpty(r.intro)) errors.push("ramp: missing intro");
  if (!Array.isArray(r.sentences) || r.sentences.length < 3) errors.push("ramp: need >=3 sentences");
  (r.sentences ?? []).forEach((s, i) => {
    if (!isNonEmpty(s.text)) errors.push(`ramp[${i}]: missing text`);
    if (!isNonEmpty(s.zh)) errors.push(`ramp[${i}]: missing sentence zh`);
    if (!Array.isArray(s.parts) || s.parts.length < 2) errors.push(`ramp[${i}]: missing parts segmentation`);
    else {
      const roles = new Set(s.parts.map((p) => p.role));
      if (!roles.has("subj") || !roles.has("pred")) errors.push(`ramp[${i}]: parts lack subj/pred`);
      if (s.parts.map((p) => p.t).join("") !== s.text) errors.push(`ramp[${i}]: parts do not join to text`);
    }
  });
  if (!isNonEmpty(r.fullZh)) errors.push("ramp: missing fullZh");
  if (!Array.isArray(r.words) || r.words.length < 3) errors.push("ramp: need >=3 words");
  (r.words ?? []).forEach((w, i) => checkWord(w, errors, `ramp word[${i}]`));
  if (!Array.isArray(r.grammar) || r.grammar.length < 1) errors.push("ramp: need >=1 grammar point");
  if (!isNonEmpty(r.sourceName)) errors.push("ramp: missing sourceName");
}

function checkDaily3(p: Daily3Pack, errors: string[]) {
  if (!isNonEmpty(p.level)) errors.push("daily3: missing level");
  if (!isNonEmpty(p.theme)) errors.push("daily3: missing theme");
  if (!Array.isArray(p.targetWords) || p.targetWords.length < 5) errors.push("daily3: need >=5 target words");
  (p.targetWords ?? []).forEach((w, i) => checkWord(w, errors, `daily3 word[${i}]`));
  if (!Array.isArray(p.passages) || p.passages.length !== 3) errors.push("daily3: need exactly 3 passages");
  (p.passages ?? []).forEach((ps, i) => {
    if (!isNonEmpty(ps.title)) errors.push(`daily3[${i}]: missing title`);
    if (!isNonEmpty(ps.text)) errors.push(`daily3[${i}]: missing text`);
    if (!isNonEmpty(ps.gist)) errors.push(`daily3[${i}]: missing gist`);
    if (!isNonEmpty(ps.ladder)) errors.push(`daily3[${i}]: missing ladder`);
    const n = splitSentences(ps.text).length;
    if (!Array.isArray(ps.sentenceZh) || ps.sentenceZh.length !== n)
      errors.push(`daily3[${i}]: sentenceZh (${ps.sentenceZh?.length ?? 0}) != sentences (${n})`);
    (p.targetWords ?? []).forEach((w) => {
      const f = ps.forms?.[w.w];
      if (!f || f.length !== 3 || !f.every(isNonEmpty))
        errors.push(`daily3[${i}]: missing forms for "${w.w}"`);
      else {
        // Guard against placeholder notes: the stated form must really
        // occur in the passage text, and the note must be a real grammar
        // point — never "未出现原形，用语境 implied" or similar.
        const joined = f.join(" ");
        if (/未出现|implied/i.test(joined))
          errors.push(`daily3[${i}]: forms for "${w.w}" use a placeholder note (word does not appear in this passage)`);
        const form = f[0].trim().toLowerCase();
        if (form && !ps.text.toLowerCase().includes(form))
          errors.push(`daily3[${i}]: forms for "${w.w}" state form "${f[0]}" which does not occur in the passage text`);
      }
    });
  });
}

function checkLong(l: LongDay, errors: string[]) {
  if (!isNonEmpty(l.theme)) errors.push("long: missing theme");
  checkWord(l.word, errors, "long target word");
  if (!Array.isArray(l.sentences) || l.sentences.length !== 3) errors.push("long: need exactly 3 sentences");
  (l.sentences ?? []).forEach((s, i) => {
    if (!isNonEmpty(s.text)) errors.push(`long[${i}]: missing text`);
    if (!isNonEmpty(s.translation)) errors.push(`long[${i}]: missing translation`);
    if (!isNonEmpty(s.backbone)) errors.push(`long[${i}]: missing backbone`);
    if (!Array.isArray(s.analysis) || s.analysis.length < 1) errors.push(`long[${i}]: missing analysis`);
    if (!Array.isArray(s.socratic) || s.socratic.length < 1) errors.push(`long[${i}]: missing socratic`);
  });
}

function checkWriting(w: WritingItem, errors: string[]) {
  if (!isNonEmpty(w.level)) errors.push("writing: missing level");
  if (!isNonEmpty(w.title)) errors.push("writing: missing title");
  if (!isNonEmpty(w.task)) errors.push("writing: missing task");
  if (!isNonEmpty(w.requirement)) errors.push("writing: missing requirement");
  if (!Array.isArray(w.words) || w.words.length < 5) errors.push("writing: need >=5 must-use words");
  (w.words ?? []).forEach((x, i) => checkWord(x, errors, `writing word[${i}]`));
  if (!Array.isArray(w.socratic) || w.socratic.length < 1) errors.push("writing: missing socratic");
  if (!Array.isArray(w.steps) || w.steps.length < 3) errors.push("writing: need >=3 steps");
  if (!isNonEmpty(w.sample)) errors.push("writing: missing sample");
  if (!isNonEmpty(w.sampleZh)) errors.push("writing: missing sampleZh");
  if (!Array.isArray(w.points) || w.points.length < 1) errors.push("writing: missing points");
}

function checkNonfic(n: NonficItem, errors: string[]) {
  if (!isNonEmpty(n.title)) errors.push("nonfic: missing title");
  if (!isNonEmpty(n.titleZh)) errors.push("nonfic: missing titleZh");
  if (!isNonEmpty(n.level)) errors.push("nonfic: missing level");
  if (n.subtype !== "finance" && n.subtype !== "business") errors.push("nonfic: subtype must be finance or business");
  if (!isNonEmpty(n.intro)) errors.push("nonfic: missing intro");
  if (!Array.isArray(n.paragraphs) || n.paragraphs.length < 3) errors.push("nonfic: need >=3 paragraphs");
  (n.paragraphs ?? []).forEach((p, i) => {
    if (!isNonEmpty(p)) errors.push(`nonfic[${i}]: missing paragraph text`);
    else if (splitSentences(p).length < 1) errors.push(`nonfic[${i}]: paragraph has no sentence`);
  });
  if (!Array.isArray(n.fullZh) || n.fullZh.length !== (n.paragraphs ?? []).length)
    errors.push(`nonfic: fullZh (${n.fullZh?.length ?? 0}) != paragraphs (${n.paragraphs?.length ?? 0})`);
  (n.fullZh ?? []).forEach((z, i) => {
    if (!isNonEmpty(z)) errors.push(`nonfic fullZh[${i}]: missing translation`);
  });
  if (!isNonEmpty(n.gist)) errors.push("nonfic: missing gist");
  if (!Array.isArray(n.words) || n.words.length < 4) errors.push("nonfic: need >=4 words");
  (n.words ?? []).forEach((w, i) => checkWord(w, errors, `nonfic word[${i}]`));
  if (!Array.isArray(n.grammar) || n.grammar.length < 1) errors.push("nonfic: need >=1 grammar point");
  (n.quiz ?? []).forEach((q, i) => {
    if (!isNonEmpty(q.q) || !Array.isArray(q.options) || q.options.length < 2 || q.answer < 0 || q.answer >= (q.options ?? []).length)
      errors.push(`nonfic quiz[${i}]: bad question/options/answer`);
  });
  if (!isNonEmpty(n.sourceName)) errors.push("nonfic: missing sourceName");
}

function checkBookrec(b: BookrecItem, errors: string[]) {
  if (!isNonEmpty(b.title)) errors.push("bookrec: missing title");
  if (!isNonEmpty(b.titleZh)) errors.push("bookrec: missing titleZh");
  if (!isNonEmpty(b.author)) errors.push("bookrec: missing author");
  if (!isNonEmpty(b.publisher)) errors.push("bookrec: missing publisher");
  if (!isNonEmpty(b.year) || !/^\d{4}$/.test(b.year.trim())) errors.push("bookrec: missing/invalid year");
  if (!isNonEmpty(b.level)) errors.push("bookrec: missing level");
  if (b.cat !== "story" && b.cat !== "nonfic") errors.push("bookrec: cat must be story or nonfic");
  if ((b.kind === "bookrec-story") !== (b.cat === "story")) errors.push("bookrec: kind/cat mismatch (bookrec-story must be cat story, bookrec-nonfic must be cat nonfic)");
  if (!isNonEmpty(b.rights)) errors.push("bookrec: missing rights note");
  if (!isNonEmpty(b.intro)) errors.push("bookrec: missing intro");
  if (!isNonEmpty(b.tip)) errors.push("bookrec: missing tip");
  if (!Array.isArray(b.links) || b.links.length < 1) errors.push("bookrec: need >=1 link");
  (b.links ?? []).forEach((l, i) => {
    if (!isNonEmpty(l.label)) errors.push(`bookrec link[${i}]: missing label`);
    if (!isNonEmpty(l.url) || !/^https?:\/\//.test(l.url.trim())) errors.push(`bookrec link[${i}]: missing/invalid url`);
  });
  if (!isNonEmpty(b.sourceName)) errors.push("bookrec: missing sourceName");
}

/** Returns [] when the item is publishable, else the list of failures. */
export function validateGenerated(item: GeneratedItem): string[] {
  const errors: string[] = [];
  if (item.kind === "ramp") checkRamp(item, errors);
  else if (item.kind === "daily3") checkDaily3(item, errors);
  else if (item.kind === "long") checkLong(item, errors);
  else if (item.kind === "writing") checkWriting(item, errors);
  else if (item.kind === "nonfic") checkNonfic(item, errors);
  else if (item.kind === "bookrec-story" || item.kind === "bookrec-nonfic") checkBookrec(item, errors);
  else errors.push(`unknown kind: ${(item as any).kind}`);
  return errors;
}
