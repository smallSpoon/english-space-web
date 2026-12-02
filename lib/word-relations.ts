// 单词关系：同义词 / 同前缀 / 同词根（2026-12-02 用户要求——
// 词之间有逻辑关系时，点词出现一张网、可以拉扯）。
//
// 数据口径（只用已核实的，不编造）：
//   - 同义词、同词根：只来自雅思 58 词的已核实数据
//     （extracted-ielts.json：synonyms / family）；其他词没有
//     已核实数据，不连线。
//   - 同前缀：58 词用已核实的 prefix（WORD_ROOT）；其他词按拼写
//     推算（常见前缀表 + 词干至少 3 个字母），线上标“（推算）”
//     ——按拼写算会误判，所以必须标出来，不能当已核实。

import { IELTS_WORDS, WORD_ROOT } from "./content";

export type RelationKind = "synonym" | "prefix" | "root";
export type RelationEdge = {
  to: string; // 目标词（原词形）
  kind: RelationKind;
  label: string; // 线上显示的字：同义词 / 同前缀 un- / 同词根 lys
  verified: boolean; // false = 按拼写推算，未核实
};

const norm = (w: string) => w.toLowerCase().trim();

// —— 同义词：双向查（A 的同义词里有 B，或 B 的同义词里有 A）——
const SYNONYMS: Record<string, Set<string>> = (() => {
  const m: Record<string, Set<string>> = {};
  for (const w of IELTS_WORDS) {
    const k = norm(String(w.word ?? ""));
    if (!k) continue;
    m[k] = new Set(((w.synonyms ?? []) as string[]).map(norm));
  }
  return m;
})();

// —— 同词根：family 字段就是词根键（如 lys）——
const FAMILY: Record<string, string> = (() => {
  const m: Record<string, string> = {};
  for (const w of IELTS_WORDS) {
    const k = norm(String(w.word ?? ""));
    const f = norm(String(w.family ?? ""));
    if (k && f) m[k] = f;
  }
  return m;
})();

// —— 前缀归一：ad- 的变体（ap-/as-/ac-/af-/ag-/al-/an-/ar-/at-）
//    与 con- 的变体（com-/col-/cor-/co-）按数据里注明的“= ad-”
//    “= con-”归到一起；其余按字面。
const PREFIX_ALIAS: Record<string, string> = {
  ap: "ad", as: "ad", ac: "ad", af: "ad", ag: "ad", al: "ad", an: "ad", ar: "ad", at: "ad",
  com: "con", col: "con", cor: "con", co: "con",
};
const normPrefix = (p: string) => {
  const base = norm(p).split("（")[0].replace(/-$/, "");
  return PREFIX_ALIAS[base] ?? base;
};

// 58 词已核实的前缀（WORD_ROOT.prefix，如 "ana-（向上、贯穿始终）"）
const VERIFIED_PREFIX: Record<string, string> = (() => {
  const m: Record<string, string> = {};
  for (const [k, info] of Object.entries(WORD_ROOT)) {
    if (info.prefix) m[norm(k)] = normPrefix(info.prefix);
  }
  return m;
})();

// 按拼写推算用的常见前缀表（词干至少留 3 个字母才算，防误判）。
// 匹配时按前缀长度从长到短试，免得 "understand" 被认成 "un-"。
const SPELL_PREFIXES = [
  "under", "over", "super", "inter", "trans", "counter", "micro", "macro",
  "multi", "anti", "auto", "fore", "post", "semi", "pre", "dis", "mis",
  "sub", "out", "pro", "non", "mid", "per", "sur", "down", "un", "re",
  "de", "co", "ex", "en", "em", "in", "im", "il", "ir", "ab", "be", "by",
  "up", "off",
];
const SPELL_PREFIXES_SORTED = [...SPELL_PREFIXES].sort((a, b) => b.length - a.length);

function spellPrefix(word: string): string | null {
  const w = norm(word);
  for (const p of SPELL_PREFIXES_SORTED) {
    if (w.startsWith(p) && w.length - p.length >= 3) return PREFIX_ALIAS[p] ?? p;
  }
  return null;
}

// 某词的前缀键 + 是否已核实。
function prefixOf(word: string): { key: string; verified: boolean } | null {
  const k = norm(word);
  if (VERIFIED_PREFIX[k]) return { key: VERIFIED_PREFIX[k], verified: true };
  const sp = spellPrefix(k);
  return sp ? { key: sp, verified: false } : null;
}

// 一对词之间只留一条线，关系强度：同义词 > 同词根 > 同前缀。
export function findRelations(word: string, batchWords: string[]): RelationEdge[] {
  const center = norm(word);
  const seen = new Set<string>();
  const edges: RelationEdge[] = [];
  const push = (to: string, kind: RelationKind, label: string, verified: boolean) => {
    const k = norm(to);
    if (k === center || seen.has(k)) return;
    seen.add(k);
    edges.push({ to, kind, label, verified });
  };
  for (const other of batchWords) {
    const o = norm(other);
    if (!o || o === center) continue;
    // 同义词最强，先占位。
    if (SYNONYMS[center]?.has(o) || SYNONYMS[o]?.has(center)) {
      push(other, "synonym", "同义词", true);
      continue;
    }
    // 同词根（只 58 词有已核实 family）。
    if (FAMILY[center] && FAMILY[center] === FAMILY[o]) {
      push(other, "root", `同词根 ${FAMILY[center]}`, true);
      continue;
    }
    // 同前缀（58 词已核实，其余按拼写推算）。
    const a = prefixOf(center);
    const b = prefixOf(o);
    if (a && b && a.key === b.key) {
      const bothVerified = a.verified && b.verified;
      push(other, "prefix", `同前缀 ${a.key}-${bothVerified ? "" : "（推算）"}`, bothVerified);
    }
  }
  return edges;
}
