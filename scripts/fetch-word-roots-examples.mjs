#!/usr/bin/env node
/**
 * Fetch word roots/etymology + example sentences + antonyms for the
 * English learning site's word pool (8,732 words), from free sources:
 *   - Wiktionary Action API (wikitext): morphological breakdown
 *     (prefix/root/suffix via affix templates), {{ux}} usage examples
 *     and RQ/quote-* real quotations, {{infl of}} inflected-form base.
 *   - Free Dictionary API (dictionaryapi.dev, Wiktionary data):
 *     example sentences (fallback) + antonyms.
 * No key, no paid API. Polite: Wiktionary batched 50 titles/request
 * (~1 req/s); Free Dictionary ~2 req/s with retry + backoff on 429.
 *
 * Output: lib/content/word-roots-examples.json
 *   { "<lowercase word>": {
 *       "prefix"?: "in-", "root"?: "side", "suffix"?: "-ness",
 *       "rootMeaning"?: "in-：往里面",
 *       "antonyms"?: ["outside"],
 *       "examples"?: [{"text": "...", "source": "Wiktionary", "url": "https://en.wiktionary.org/wiki/<word>"}]
 *   } }
 * Words with no data at all are omitted (card shows 待核实 honestly).
 * The 58 IELTS words are skipped (they already have verified data).
 *
 * Resumable: progress is checkpointed to
 *   <repo>/../word-audio-work/fetch-checkpoint.json
 * after every batch. Re-running the script resumes from the checkpoint.
 * Use --limit N to process only the first N words (testing).
 * Use --words a,b,c to process only the listed words (testing).
 * Use --reset to ignore the checkpoint and start over.
 *
 * Usage:
 *   node scripts/fetch-word-roots-examples.mjs [--limit N] [--words a,b,c] [--reset]
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WORKDIR = path.resolve(REPO, "..", "word-audio-work");
const CHECKPOINT = path.join(WORKDIR, "fetch-checkpoint.json");
const OUTPUT = path.join(REPO, "lib", "content", "word-roots-examples.json");
const UA = "EnglishSpaceWordData/1.0 (https://english-space-web.vercel.app; contact: research for a free English learning site)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// fetch + JSON parse under ONE overall deadline. A plain fetch timeout is
// NOT enough: if the server sends headers but the body stalls, r.json()
// hangs forever (observed twice: Free Dictionary stalled ~7 min on one
// word). This races both steps against the same deadline and aborts the
// connection on timeout, so a bad word can never stall the batch.
async function fetchJson(url, options = {}, timeoutMs = 20000) {
  const ctrl = new AbortController();
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => { ctrl.abort(); reject(new Error("fetch-timeout")); }, timeoutMs);
  });
  try {
    const r = await Promise.race([fetch(url, { ...options, signal: ctrl.signal }), timeout]);
    const j = await Promise.race([r.json(), timeout]);
    return { r, j };
  } finally {
    clearTimeout(timer);
  }
}

const args = process.argv.slice(2);
const LIMIT = (() => { const i = args.indexOf("--limit"); return i >= 0 ? parseInt(args[i + 1], 10) : null; })();
const WORDS = (() => { const i = args.indexOf("--words"); return i >= 0 ? args[i + 1].split(",").map((s) => s.trim().toLowerCase()).filter(Boolean) : null; })();
const RESET = args.includes("--reset");

// ---------------------------------------------------------------- pool
const CEFR_RE = /A1|A2|B1|B2|C1|C2/;
function frqToLevel(frq) {
  if (!frq || frq <= 0) return "C2";
  if (frq <= 1500) return "A1";
  if (frq <= 3000) return "A2";
  if (frq <= 5000) return "B1";
  if (frq <= 9000) return "B2";
  if (frq <= 15000) return "C1";
  return "C2";
}

function buildPool() {
  // Site words: replicate WORD_LEVEL (lib/content.ts) — lowest level wins.
  const site = new Map();
  const order = { A1: 1, A2: 2, B1: 3, B2: 4, C1: 5, C2: 6 };
  const addSite = (w, level, source) => {
    const k = String(w ?? "").toLowerCase().trim();
    const m = String(level ?? "").match(CEFR_RE);
    if (!k || !m) return;
    const lv = m[0];
    if (!site.has(k) || order[lv] < order[site.get(k).level]) site.set(k, { level: lv, source });
  };
  const daily = JSON.parse(readFileSync(path.join(REPO, "lib/content/extracted/extracted-daily-three.json"), "utf8"));
  for (const p of daily.packs ?? []) for (const w of p.targetWords ?? []) addSite(w.w, p.level, `每日三篇 ${p.level}`);
  const writing = JSON.parse(readFileSync(path.join(REPO, "lib/content/extracted/extracted-writing.json"), "utf8"));
  for (const c of writing.checkins ?? []) for (const w of c.words ?? []) addSite(w.w, c.level, `写作打卡 ${c.level}`);
  const reading = JSON.parse(readFileSync(path.join(REPO, "lib/content/extracted/extracted-reading.json"), "utf8"));
  for (const a of reading.graded_reading?.articles ?? []) {
    const m = String(a.levelLabel ?? "").match(/CEFR\s+(A1|A2|B1|B2|C1|C2)/);
    if (!m) continue;
    const lv = m[1];
    for (const w of a.words ?? []) addSite(w.w, lv, `分级阅读 ${lv}`);
    for (const k of Object.keys(a.gloss ?? {})) addSite(k, lv, `分级阅读 ${lv}`);
  }
  for (const mat of reading.interest_reading?.materials ?? []) {
    for (const w of mat.words ?? []) addSite(w.w, mat.level, `兴趣阅读 ${mat.level}`);
    for (const k of Object.keys(mat.gloss ?? {})) addSite(k, mat.level, `兴趣阅读 ${mat.level}`);
  }
  // Tiers (ECDICT), site wins on conflict.
  const tiers = [["zk", "初中"], ["gk", "高中"], ["cet4", "四级"], ["cet6", "六级"], ["ielts", "雅思"], ["trade", "外贸电商"]];
  const pool = new Map();
  for (const [tid, label] of tiers) {
    const entries = JSON.parse(readFileSync(path.join(REPO, "lib/content/wordlists", `${tid}.json`), "utf8"));
    for (const e of entries) {
      const k = String(e.w ?? "").toLowerCase().trim();
      if (!k || pool.has(k) || site.has(k)) continue;
      pool.set(k, { word: e.w, level: frqToLevel(e.frq || 0), source: `${label}词表` });
    }
  }
  for (const [k, v] of [...site.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    pool.set(k, { word: k, level: v.level, source: v.source });
  }
  return [...pool.values()].sort((a, b) => a.word.toLowerCase().localeCompare(b.word.toLowerCase()));
}

function ielts58() {
  const raw = JSON.parse(readFileSync(path.join(REPO, "lib/content/extracted/extracted-ielts.json"), "utf8"));
  return new Set((raw.words ?? []).map((w) => String(w.word ?? "").toLowerCase().trim()).filter(Boolean));
}

// ------------------------------------------------- curated affix glosses
// Prefix -> Chinese gloss. Only unambiguous prefixes are listed here;
// in-/im-/il-/ir- and a-/an- are ambiguous and handled separately.
// Verified against standard prefix meanings (these are the textbook
// meanings; the pilot confirmed the breakdowns they attach to).
const PREFIX_GLOSS = {
  "un": "不、非；反向", "re": "再、重新；回", "dis": "不、相反；分开",
  "mis": "错、坏", "pre": "在…之前；预先", "post": "在…之后",
  "anti": "反对、抗", "non": "不、非", "over": "过度；在…之上",
  "under": "在…之下；不足", "out": "超出；在外", "fore": "在前",
  "inter": "在…之间；相互", "super": "在…之上；超级", "sub": "在…之下；次",
  "trans": "穿过、横过", "de": "向下；去掉；相反", "ex": "向外；前任",
  "co": "共同；一起", "com": "共同；一起", "con": "共同；一起",
  "en": "使…；放进", "em": "使…；放进", "bi": "二、双",
  "semi": "半", "mid": "中间", "counter": "反对、相反",
  "auto": "自己", "pro": "向前；赞成", "sur": "在…之上；超",
  "intra": "在…内部", "extra": "在…之外；超", "micro": "微小",
  "macro": "大", "mono": "单一", "multi": "多", "poly": "多",
  "tele": "远", "therm": "热", "bio": "生命", "geo": "大地",
  "hydro": "水", "photo": "光", "phon": "声音", "graph": "写、画",
  "scope": "看", "logy": "学说", "ology": "学说", "cide": "杀",
  "vore": "吃", "port": "拿、运", "dict": "说", "scrib": "写",
  "spect": "看", "vis": "看", "aud": "听", "mit": "送",
  "fer": "拿、带来", "ject": "投掷", "tract": "拉",
};
const PREFIX_SET = new Set(Object.keys(PREFIX_GLOSS));
// Ambiguous prefixes: in-/im-/il-/ir- (in/into vs not), a-/an- (not vs to).
const AMBIG_PREFIX = new Set(["in", "im", "il", "ir", "a", "an"]);
const SUFFIX_GLOSS = {
  "-ness": "…的状态、性质", "-ment": "…的行为、结果", "-tion": "…的行为、状态",
  "-sion": "…的行为、状态", "-ity": "…的性质、状态", "-er": "…的人；…物",
  "-or": "…的人；…物", "-ful": "充满…的", "-less": "没有…的",
  "-ly": "以…的方式", "-able": "能够…的", "-ible": "能够…的",
  "-ous": "充满…的", "-ive": "有…倾向的", "-al": "…的；…作用",
  "-ic": "…的", "-y": "充满…的", "-ish": "有点…的",
  "-ed": "过去式；被动", "-ing": "进行式；动名词", "-est": "最…",
  "-ism": "主义、学说", "-ist": "…主义者；…专家", "-ship": "…的身份、状态",
  "-hood": "…的身份、时期", "-dom": "…的领域、状态", "-age": "…的集合；费用",
  "-ance": "…的状态", "-ence": "…的状态", "-ant": "…的人；…的",
  "-ent": "…的人；…的", "-ary": "…的；…的地方", "-ery": "…的地方；…行为",
};

// ------------------------------------------------------- wikitext parsing
function englishSection(text) {
  if (!text) return "";
  const i = text.indexOf("==English==");
  if (i < 0) return "";
  const rest = text.slice(i);
  const m = rest.slice(11).search(/\n==[^=]/);
  return m < 0 ? rest : rest.slice(0, 11 + m);
}
function etymologySections(en) {
  const secs = [];
  const re = /===Etymology[^\n]*\n([\s\S]*?)(?=\n===|\n==[^=]|$)/g;
  let m;
  while ((m = re.exec(en))) secs.push(m[1]);
  return secs;
}
function splitTemplate(inner) {
  const parts = [];
  let depth = 0, cur = "";
  for (let i = 0; i < inner.length; i++) {
    const c = inner[i], n = inner[i + 1];
    if ((c === "{" && n === "{") || (c === "[" && n === "[")) { depth++; cur += c + n; i++; continue; }
    if ((c === "}" && n === "}") || (c === "]" && n === "]")) { depth--; cur += c + n; i++; continue; }
    if (c === "|" && depth === 0) { parts.push(cur); cur = ""; continue; }
    cur += c;
  }
  parts.push(cur);
  return parts;
}
function findTemplates(text, names) {
  // names: array of exact template names, or null to return ALL templates.
  const out = [];
  let i = 0;
  while (i < text.length) {
    const s = text.indexOf("{{", i);
    if (s < 0) break;
    let depth = 0, j = s;
    while (j < text.length) {
      if (text.startsWith("{{", j)) { depth++; j += 2; continue; }
      if (text.startsWith("}}", j)) { depth--; j += 2; if (depth === 0) break; continue; }
      j++;
    }
    const inner = text.slice(s + 2, j - 2);
    const parts = splitTemplate(inner);
    const name = (parts[0] || "").trim();
    if (!names || names.includes(name)) out.push({ name, params: parts.slice(1) });
    i = j;
  }
  return out;
}
function getNamedParam(params, key) {
  for (const p of params) {
    const t = p.trim();
    if (t.startsWith(key + "=")) return t.slice(key.length + 1).trim();
  }
  return null;
}
function stripTags(s) {
  const ids = [...s.matchAll(/<id:([^>]+)>/g)].map((m) => m[1]);
  return { text: s.replace(/<[^>]+>/g, ""), ids };
}
function cleanParams(params) {
  return params.filter((p) => !p.includes("=")).map((p) => p.trim()).filter(Boolean);
}
// A parsed prefix is only trusted if it ends with "-" in the source or
// its base form is a known prefix (guards against Wiktionary oddities
// like {{prefix|en|introspect|ion}} — "introspect" is not a prefix).
function isKnownPrefix(base) {
  return PREFIX_SET.has(base) || AMBIG_PREFIX.has(base);
}
function normPrefix(raw) {
  const { text, ids } = stripTags(raw);
  const t = text.trim();
  if (!t) return null;
  if (t.endsWith("-")) return { prefix: t, senseId: ids[0] || null };
  if (isKnownPrefix(t)) return { prefix: t + "-", senseId: ids[0] || null };
  return null;
}
// Morphological breakdown from one etymology section.
// Returns {prefix, root, suffix, senseId?} or null.
function parseMorph(etymText) {
  if (!etymText) return null;
  const affixParts = (parts) => {
    // parts: morphemes in order. Decide prefix / suffix / compound.
    if (parts.length < 2) return null;
    const first = stripTags(parts[0]);
    const last = stripTags(parts[parts.length - 1]);
    if (first.text.endsWith("-") || isKnownPrefix(first.text)) {
      const p = normPrefix(parts[0]);
      if (!p) return null;
      return { prefix: p.prefix, root: parts.slice(1).map((x) => stripTags(x).text).join("").replace(/-/g, ""), suffix: "", senseId: p.senseId };
    }
    if (last.text.startsWith("-")) {
      return { prefix: "", root: parts.slice(0, -1).map((x) => stripTags(x).text).join("").replace(/-/g, ""), suffix: last.text };
    }
    return { prefix: "", root: parts.map((x) => stripTags(x).text).join("+"), suffix: "" };
  };
  // New-style {{ety|en|:af|...}} / {{ety|en|:comp|...}} and old {{af|...}}
  for (const t of findTemplates(etymText, ["ety", "af"])) {
    const p = t.params.map((x) => x.trim());
    if (p[0] !== "en") continue;
    if (t.name === "ety") {
      const tag = p[1] || "";
      if (tag !== ":af" && tag !== ":comp") continue;
      const parts = cleanParams(p.slice(2));
      const r = affixParts(parts);
      if (r) return r;
      continue;
    }
    const parts = cleanParams(p.slice(1));
    const r = affixParts(parts);
    if (r) return r;
  }
  // Old-style affix templates
  const tpls = findTemplates(etymText, ["surf", "prefix", "pre", "suffix", "suf", "compound", "com+", "com", "confix", "blend"]);
  for (const t of tpls) {
    if ((t.params[0] || "").trim() !== "en") continue;
    const p = cleanParams(t.params.slice(1));
    if (t.name === "surf" || t.name === "prefix" || t.name === "pre" || t.name === "confix") {
      if (p.length < 2) continue;
      const np = normPrefix(p[0]);
      if (!np) continue;
      return { prefix: np.prefix, root: p.slice(1).map((x) => stripTags(x).text).join("").replace(/-/g, ""), suffix: "", senseId: np.senseId };
    }
    if (t.name === "suffix" || t.name === "suf") {
      if (p.length < 2) continue;
      const suf = stripTags(p[1]).text;
      return { prefix: "", root: stripTags(p[0]).text.replace(/-/g, ""), suffix: suf.startsWith("-") ? suf : "-" + suf };
    }
    if (t.name === "compound" || t.name === "com+" || t.name === "com" || t.name === "blend") {
      if (p.length < 2) continue;
      return { prefix: "", root: p.map((x) => stripTags(x).text).join("+"), suffix: "" };
    }
  }
  return null;
}
// Does `word` look like the stated inflection of `base`? Only applied to
// REGULAR forms (ed/ing/s/er/est). Without this, the first {{infl of}}
// template on a page is trusted blindly — e.g. "able" is listed as the
// "ing-form" of "can" on Wiktionary (a bad template), which produced the
// nonsense morph root "can" + suffix "-ing". Irregular past tenses
// ("ate" <- "eat", "thought" <- "think") do NOT match these rules and are
// deliberately NOT rejected here: for them the root=base is informational
// and the suffix is dropped at assembly time instead (see fixup notes).
const REGULAR_FORMS = new Set(["ed-form", "d-form", "ing-form", "s-form", "es-form", "er-form", "est-form", "s-verb-form", "s-noun-form"]);
function looksLikeInflection(word, base, form) {
  const w = word.toLowerCase(), b = base.toLowerCase().replace(/#.*/, "");
  if (form === "ed-form" || form === "d-form") {
    return w === b + "ed" || w === b + "d"
      || (b.endsWith("e") && w === b.slice(0, -1) + "ed")
      || (b.endsWith("y") && w === b.slice(0, -1) + "ied")
      || (b.length >= 2 && w === b + b[b.length - 1] + "ed");
  }
  if (form === "ing-form") {
    return w === b + "ing"
      || (b.endsWith("e") && w === b.slice(0, -1) + "ing")
      || (b.endsWith("ie") && w === b.slice(0, -2) + "ying")
      || (b.length >= 2 && w === b + b[b.length - 1] + "ing");
  }
  if (form === "s-form" || form === "es-form" || form === "s-verb-form" || form === "s-noun-form") {
    return w === b + "s" || w === b + "es"
      || (b.endsWith("y") && w === b.slice(0, -1) + "ies");
  }
  if (form === "er-form" || form === "est-form") {
    const suf = form === "er-form" ? "er" : "est";
    return w === b + suf
      || (b.endsWith("e") && w === b.slice(0, -1) + suf)
      || (b.endsWith("y") && w === b.slice(0, -1) + "i" + suf);
  }
  return true;
}
// {{infl of|en|BASE||FORM}} -> {base, form}
function parseFormOf(en, word) {
  if (!en) return null;
  for (const t of findTemplates(en, ["infl of"])) {
    const p = t.params.map((x) => x.trim());
    if (p[0] !== "en" || !p[1]) continue;
    const base = p[1].toLowerCase(), form = p[3] || "";
    if (REGULAR_FORMS.has(form) && word && !looksLikeInflection(word, base, form)) continue;
    return { base, form };
  }
  return null;
}
const INFL_SUFFIX = { "ed-form": "-ed", "d-form": "-d", "ing-form": "-ing", "s-form": "-s", "es-form": "-es", "er-form": "-er", "est-form": "-est", "s-verb-form": "-s", "s-noun-form": "-s" };
function cleanWikiText(s) {
  let t = s;
  // Long s (ſ, U+017F) is a historical spelling of "s" — normalise it so
  // learners don't read it as "f" (e.g. "happineſſe" -> "happiness").
  t = t.replace(/ſ/g, "s");
  // <br> marks a verse line break — keep it as a space, not a join.
  t = t.replace(/<br\s*\/?>/gi, " ");
  t = t.replace(/'''/g, "").replace(/''/g, "");
  t = t.replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2");
  t = t.replace(/\[\[([^\]]+)\]\]/g, "$1");
  let prev = "";
  while (prev !== t) { prev = t; t = t.replace(/\{\{[^{}]*\}\}/g, ""); }
  t = t.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
  return t;
}
// Clean a Wiktionary work label (RQ template name or quote title/author)
// into a plain title. Work names carry wiki markup, e.g.
// "w:Brain Droppings", "[[w:Federalist Papers|Federalist]]",
// "{{w|Juicy (The Notorious B.I.G. song)|Juicy}}", "en:New York Times".
// Without this, ~400 example sources show raw markup on the card.
function cleanWork(s) {
  if (!s) return null;
  let t = s.replace(/_/g, " ").trim();
  // {{w|Title|Display}} / {{w|Title}} -> Display / Title
  t = t.replace(/\{\{w\|([^{}]*)\}\}/g, (_, inner) => {
    const parts = inner.split("|");
    return parts.length >= 2 ? parts[parts.length - 1] : parts[0];
  });
  // [[w:Target|Display]] / [[Target|Display]] / [[Target]] -> Display / Target
  t = t.replace(/\[\[([^\]]+)\]\]/g, (_, inner) => {
    if (inner.includes("|")) return inner.split("|").slice(1).join("|");
    return inner.replace(/^[a-z]+:/, "");
  });
  let prev = "";
  while (prev !== t) { prev = t; t = t.replace(/\{\{[^{}]*\}\}/g, ""); }
  // stray prefixes at the start, possibly stacked ("w:en:The Meaning...") —
  // loop until none is left.
  prev = "";
  while (prev !== t) {
    prev = t;
    t = t.replace(/^(w|d|b|q|n|v|s|commons|species|[a-z]{2,3}):/, "");
  }
  t = t.replace(/:\s*$/, "");
  // decode a few HTML entities Wiktionary leaves in titles
  t = t.replace(/&aacute;/g, "á").replace(/&eacute;/g, "é").replace(/&iacute;/g, "í")
       .replace(/&oacute;/g, "ó").replace(/&uacute;/g, "ú").replace(/&amp;/g, "&")
       .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&rsquo;/g, "’");
  t = t.replace(/\s+/g, " ").trim().replace(/^[: ]+|[: ]+$/g, "");
  return t || null;
}
// Examples from wikitext: real quotations first (RQ:/quote-*), then {{ux}}.
// Uses proper template-param parsing (named params), so template metadata
// like |archiveurl= / |archivedate= never leaks into the sentence.
// Returns [{text, kind, work?}] kind = 'quote' | 'usage'.
function parseWikiExamples(en, word) {
  const out = [];
  const seen = new Set();
  const push = (text, kind, work) => {
    const t = cleanWikiText(text);
    if (t.length < 15 || seen.has(t)) return;
    seen.add(t);
    out.push({ text: t, kind, ...(work ? { work } : {}) });
  };
  const all = findTemplates(en, null);
  for (const t of all) {
    if (out.length >= 2) break;
    if (t.name.startsWith("RQ:")) {
      const passage = getNamedParam(t.params, "passage");
      const work = cleanWork(t.name.slice(3));
      if (passage) push(passage, "quote", work);
    } else if (/^quote-(book|journal|web|news|song|film|av|text)$/.test(t.name)) {
      const text = getNamedParam(t.params, "text");
      const title = getNamedParam(t.params, "title");
      const author = getNamedParam(t.params, "author");
      const work = cleanWork(title || author);
      if (text) push(text, "quote", work);
    }
  }
  for (const t of all) {
    if (out.length >= 2) break;
    if (t.name === "ux") {
      const p = t.params.map((x) => x.trim());
      if (p[0] !== "en" || !p[1]) continue;
      push(p[1], "usage", null);
    }
  }
  return out;
}

// ------------------------------------------------------------- fetching
async function wikiBatch(words) {
  const titles = words.map(encodeURIComponent).join("|");
  const url = `https://en.wiktionary.org/w/api.php?action=query&prop=revisions&rvprop=content&rvslots=main&format=json&formatversion=2&titles=${titles}&redirects=1`;
  const { r, j } = await fetchJson(url, { headers: { "User-Agent": UA } }, 30000);
  if (!r.ok) throw new Error(`Wiktionary HTTP ${r.status}`);
  const out = {};
  for (const p of j?.query?.pages ?? []) {
    const t = p?.revisions?.[0]?.slots?.main?.content ?? null;
    out[(p.title || "").toLowerCase()] = { missing: !!p.missing, title: p.title, text: t };
  }
  return out;
}
async function freeDict(word) {
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const { r, j } = await fetchJson(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`, { headers: { "User-Agent": UA } }, 20000);
      if (r.status === 429) { await sleep(2000 * (attempt + 1)); continue; }
      if (!r.ok) return { ok: false, status: r.status };
      const examples = [];
      const antonyms = new Set();
      let firstDef = "";
      for (const entry of j ?? []) {
        for (const m of entry?.meanings ?? []) {
          for (const a of m?.antonyms ?? []) antonyms.add(a);
          for (const d of m?.definitions ?? []) {
            if (!firstDef && d?.definition) firstDef = d.definition;
            if (d?.example && examples.length < 2) examples.push(d.example);
            for (const a of d?.antonyms ?? []) antonyms.add(a);
          }
        }
      }
      return { ok: true, examples, antonyms: [...antonyms], firstDef };
    } catch (e) {
      await sleep(1500 * (attempt + 1));
    }
  }
  return { ok: false, error: "retry-exhausted" };
}

// -------------------------------------------------------- rootMeaning
// Negative-sense heuristic for ambiguous prefixes (in-/a-): the word's
// first definition starts with a negation word.
const NEG_START = /^(not|without|lacking|unable|incapable|failure to|not to|never|no )\b/i;
function disambiguateIn(prefixBase, senseId, firstDef) {
  if (senseId === "inverse") return "not";
  if (firstDef && NEG_START.test(firstDef.trim())) return "not";
  return "in";
}
function rootMeaningFor(morph, firstDef) {
  if (!morph) return null;
  if (morph.prefix) {
    const base = morph.prefix.replace(/-$/, "");
    if (AMBIG_PREFIX.has(base)) {
      if (base === "a" || base === "an") {
        const sense = disambiguateIn(base, morph.senseId, firstDef);
        return sense === "not" ? `${morph.prefix}：不、无` : null;
      }
      const sense = disambiguateIn(base, morph.senseId, firstDef);
      return sense === "not" ? `${morph.prefix}：不、非` : `${morph.prefix}：往里面；在…内`;
    }
    if (PREFIX_GLOSS[base]) return `${morph.prefix}：${PREFIX_GLOSS[base]}`;
    return null;
  }
  if (morph.suffix && SUFFIX_GLOSS[morph.suffix]) return `${morph.suffix}：${SUFFIX_GLOSS[morph.suffix]}`;
  return null;
}

// ----------------------------------------------------------------- main
async function main() {
  mkdirSync(WORKDIR, { recursive: true });
  const pool = buildPool();
  const skip = ielts58();
  const todo = pool.filter((w) => !skip.has(w.word.toLowerCase()));
  const limited = WORDS
    ? todo.filter((w) => WORDS.includes(w.word.toLowerCase()))
    : LIMIT ? todo.slice(0, LIMIT) : todo;
  console.log(`pool=${pool.length} skipIELTS=${skip.size} toFetch=${todo.length} thisRun=${limited.length}`);

  let ckpt = { done: {}, bases: {}, stats: { wikiBatches: 0, fdRequests: 0, fd429: 0 } };
  if (!RESET && existsSync(CHECKPOINT)) {
    try { ckpt = JSON.parse(readFileSync(CHECKPOINT, "utf8")); } catch { /* start fresh */ }
  }
  const saveCkpt = () => writeFileSync(CHECKPOINT, JSON.stringify(ckpt));
  const key = (w) => w.toLowerCase();

  // ---- Phase A: Wiktionary batches (50 titles), parse morph/formOf/wiki examples
  const needWiki = limited.filter((w) => !ckpt.done[key(w.word)]?.wiki);
  console.log(`Phase A: Wiktionary for ${needWiki.length} words`);
  const BATCH = 50;
  for (let s = 0; s < needWiki.length; s += BATCH) {
    const chunk = needWiki.slice(s, s + BATCH);
    let wiki;
    try {
      wiki = await wikiBatch(chunk.map((w) => w.word));
    } catch (e) {
      console.error(`  wiki batch failed (${chunk[0].word}..): ${e.message}; retrying once after 5s`);
      await sleep(5000);
      wiki = await wikiBatch(chunk.map((w) => w.word));
    }
    ckpt.stats.wikiBatches++;
    for (const w of chunk) {
      const wk = wiki[key(w.word)] || {};
      const en = englishSection(wk.text || "");
      const etyms = etymologySections(en);
      const morph = etyms.length ? parseMorph(etyms[0]) : null;
      const formOf = parseFormOf(en, w.word);
      const wikiEx = parseWikiExamples(en, w.word);
      const d = (ckpt.done[key(w.word)] ??= {});
      d.wiki = true;
      d.wikiMissing = !!wk.missing;
      d.wikiTitle = wk.title || null;
      d.hasEtymology = etyms.length > 0;
      d.morph = morph;
      d.formOf = formOf;
      d.wikiExamples = wikiEx;
    }
    saveCkpt();
    console.log(`  A ${Math.min(s + BATCH, needWiki.length)}/${needWiki.length}`);
    await sleep(1000);
  }

  // ---- Phase B: inflected-form bases (fetch base pages not already done)
  const baseNeeded = new Map();
  for (const w of limited) {
    const d = ckpt.done[key(w.word)];
    if (d?.formOf?.base) {
      const b = d.formOf.base;
      if (!skip.has(b) && !ckpt.done[b]?.wiki && !baseNeeded.has(b)) baseNeeded.set(b, true);
    }
  }
  const bases = [...baseNeeded.keys()];
  console.log(`Phase B: ${bases.length} inflected-form base words to fetch`);
  for (let s = 0; s < bases.length; s += BATCH) {
    const chunk = bases.slice(s, s + BATCH);
    const wiki = await wikiBatch(chunk);
    ckpt.stats.wikiBatches++;
    for (const b of chunk) {
      const wk = wiki[b] || {};
      const en = englishSection(wk.text || "");
      const etyms = etymologySections(en);
      ckpt.bases[b] = {
        wiki: true, wikiMissing: !!wk.missing,
        morph: etyms.length ? parseMorph(etyms[0]) : null,
        wikiExamples: parseWikiExamples(en, b),
      };
    }
    saveCkpt();
    await sleep(1000);
  }

  // ---- Phase C: Free Dictionary for antonyms + example fallback
  const needFd = limited.filter((w) => !ckpt.done[key(w.word)]?.fd);
  console.log(`Phase C: Free Dictionary for ${needFd.length} words (~${Math.round(needFd.length * 0.35 / 60)} min at ~3/s)`);
  let i = 0;
  for (const w of needFd) {
    const fd = await freeDict(w.word);
    ckpt.stats.fdRequests++;
    if (fd.status === 429 || fd.error) ckpt.stats.fd429++;
    const d = (ckpt.done[key(w.word)] ??= {});
    d.fd = true;
    d.fdOk = !!fd.ok;
    d.fdStatus = fd.status || fd.error || null;
    d.fdExamples = fd.examples || [];
    d.fdAntonyms = fd.antonyms || [];
    d.firstDef = fd.firstDef || "";
    i++;
    if (i % 100 === 0) { saveCkpt(); console.log(`  C ${i}/${needFd.length}`); }
    await sleep(350);
  }
  saveCkpt();

  // ---- Phase D: assemble output
  const out = {};
  const stats = { total: limited.length, skippedIELTS: skip.size, withMorph: 0, withExample: 0, withAntonym: 0, withQuote: 0, noData: 0, formOfResolved: 0, formOfUnresolved: 0 };
  for (const w of limited) {
    const k = key(w.word);
    const d = ckpt.done[k];
    if (!d) { stats.noData++; continue; }
    // Resolve inflected forms via their base word.
    let morph = d.morph || null;
    let wikiEx = d.wikiExamples || [];
    let firstDef = d.firstDef || "";
    if (d.formOf?.base) {
      // The base may live in ckpt.bases (Phase B fetched it because it is
      // NOT in the pool) OR in ckpt.done (it IS in the pool and was fetched
      // in Phase A). Checking only bases left 549 forms "unresolved" and
      // cost them their base's quotes (fixed post-hoc by fixup2.py).
      const b = ckpt.bases[d.formOf.base] || ckpt.done[d.formOf.base];
      const inflSuf = INFL_SUFFIX[d.formOf.form] || "";
      if (b && !b.wikiMissing) {
        stats.formOfResolved++;
        const bm = b.morph;
        if (bm) {
          morph = { prefix: bm.prefix || "", root: bm.root || d.formOf.base, suffix: inflSuf || bm.suffix || "", ...(bm.senseId ? { senseId: bm.senseId } : {}) };
        } else {
          morph = { prefix: "", root: d.formOf.base, suffix: inflSuf };
        }
        if (!wikiEx.length && b.wikiExamples?.length) wikiEx = b.wikiExamples;
      } else {
        stats.formOfUnresolved++;
        morph = { prefix: "", root: d.formOf.base, suffix: inflSuf };
      }
    }
    // Examples: prefer real quotes, then usage examples, then FreeDict.
    const examples = [];
    const seen = new Set();
    const wikiUrl = `https://en.wiktionary.org/wiki/${encodeURIComponent(w.word)}`;
    const pushEx = (text, source, url) => {
      const t = String(text || "").trim();
      if (!t || seen.has(t.toLowerCase())) return;
      seen.add(t.toLowerCase());
      examples.push({ text: t, source, url });
    };
    for (const e of wikiEx.filter((x) => x.kind === "quote")) pushEx(e.text, e.work ? `${e.work}（Wiktionary 引文）` : "Wiktionary 引文", wikiUrl);
    for (const e of wikiEx.filter((x) => x.kind === "usage")) pushEx(e.text, "Wiktionary", wikiUrl);
    for (const t of d.fdExamples || []) pushEx(t, "Free Dictionary（Wiktionary 数据）", "https://dictionaryapi.dev/");
    const finalEx = examples.slice(0, 2);
    const antonyms = [...new Set(d.fdAntonyms || [])].slice(0, 6);
    const rm = rootMeaningFor(morph, firstDef);
    const entry = {};
    if (morph) {
      if (morph.prefix) entry.prefix = morph.prefix;
      if (morph.root) entry.root = morph.root;
      if (morph.suffix) entry.suffix = morph.suffix;
    }
    if (rm) entry.rootMeaning = rm;
    if (antonyms.length) entry.antonyms = antonyms;
    if (finalEx.length) entry.examples = finalEx;
    if (Object.keys(entry).length === 0) { stats.noData++; continue; }
    out[k] = entry;
    if (morph && (morph.prefix || morph.root || morph.suffix)) stats.withMorph++;
    if (finalEx.length) stats.withExample++;
    if (antonyms.length) stats.withAntonym++;
    if (finalEx.some((e) => /引文/.test(e.source))) stats.withQuote++;
  }
  writeFileSync(OUTPUT, JSON.stringify(out, null, 1));
  console.log("\n=== done ===");
  console.log(`output words: ${Object.keys(out).length} -> ${OUTPUT}`);
  console.log(stats);
  console.log("checkpoint:", CHECKPOINT);
}

main().catch((e) => { console.error(e); process.exit(1); });
