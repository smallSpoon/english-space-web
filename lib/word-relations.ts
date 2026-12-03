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

/** The root-family key of a word (IELTS verified data only), e.g. analyse → "lys". */
export function familyOf(word: string): string | undefined {
  return FAMILY[norm(word)] || undefined;
}

/** Other verified words sharing the same root family (IELTS data only).
 * Used by the word card's 词根记忆 section (同类词）. */
export function sameFamilyWords(word: string, limit = 6): string[] {
  const f = FAMILY[norm(word)];
  if (!f) return [];
  const out: string[] = [];
  for (const [w, fam] of Object.entries(FAMILY)) {
    if (fam === f && w !== norm(word)) {
      out.push(w);
      if (out.length >= limit) break;
    }
  }
  return out;
}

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

// 哪些词“有联系”：在给定词表里，至少和另一个词有同义词 / 同词根 /
// 同前缀关系。按分组算（O(n)，不两两比对），大词表也不慢。
// 用在玩一玩“有关联单词”筛选（2026-12-03 用户要求）：只留这些词
// 进这批，点哪个词都有相关词在同批、都出网。返回原词形集合。
export function wordsWithRelations(poolWords: string[]): Set<string> {
  const normToOrig = new Map<string, string>();
  for (const w of poolWords) {
    const n = norm(w);
    if (!n) continue;
    if (!normToOrig.has(n)) normToOrig.set(n, w);
  }
  const normed = [...normToOrig.keys()];
  const inPool = new Set(normed);
  const hasNorm = new Set<string>();
  // 同前缀：按前缀键分组，一组 ≥2 个就有关系。
  const byPrefix = new Map<string, string[]>();
  for (const w of normed) {
    const p = prefixOf(w);
    if (!p) continue;
    const arr = byPrefix.get(p.key) ?? [];
    arr.push(w);
    byPrefix.set(p.key, arr);
  }
  for (const arr of byPrefix.values()) {
    if (arr.length >= 2) for (const w of arr) hasNorm.add(w);
  }
  // 同义词：58 词的同义词里有在池子里的，双方都有关系。
  for (const [w, syns] of Object.entries(SYNONYMS)) {
    if (!inPool.has(w)) continue;
    for (const s of syns) {
      if (inPool.has(s)) { hasNorm.add(w); hasNorm.add(s); }
    }
  }
  // 同词根：58 词按 family 分组，一组 ≥2 个就有关系。
  const byFamily = new Map<string, string[]>();
  for (const [w, f] of Object.entries(FAMILY)) {
    if (!inPool.has(w)) continue;
    const arr = byFamily.get(f) ?? [];
    arr.push(w);
    byFamily.set(f, arr);
  }
  for (const arr of byFamily.values()) {
    if (arr.length >= 2) for (const w of arr) hasNorm.add(w);
  }
  const out = new Set<string>();
  for (const n of hasNorm) {
    const orig = normToOrig.get(n);
    if (orig) out.add(orig);
  }
  return out;
}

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
    // 同前缀（58 词已核实，其余按拼写推算）。线上只写前缀本身
    // （如 in-），不写“同前缀”三个字——看到 in- 就知道是前缀，
    // 每条线都重复写一遍太啰嗦（2026-12-03 用户要求：重复的集中
    // 一块表达、只要有效信息）。
    const a = prefixOf(center);
    const b = prefixOf(o);
    if (a && b && a.key === b.key) {
      const bothVerified = a.verified && b.verified;
      push(other, "prefix", `${a.key}-${bothVerified ? "" : "（推算）"}`, bothVerified);
    }
  }
  return edges;
}
