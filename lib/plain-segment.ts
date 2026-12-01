// Port of analyzePlainSentence from the original space
// (client/src/cleanread.tsx). Rule-based one-word-one-predicate
// segmentation for plain-text sentences that carry no part/role data
// (daily passages, long sentences, writing samples). It never invents
// a predicate: when no verb is found it returns a single "plain"
// segment and the caller renders only the light block, no role colours.
export type PlainSeg = { t: string; role: "subj" | "pred" | "obj" | "clause" | "mod" | "plain" };

const AUX_WORDS = new Set(["is", "am", "are", "was", "were", "be", "been", "being", "has", "have", "had", "do", "does", "did", "will", "would", "can", "could", "may", "might", "must", "shall", "should", "ought"]);
const LINK_WORDS = new Set(["is", "am", "are", "was", "were", "be", "been", "seem", "seems", "seemed", "feel", "feels", "felt", "look", "looks", "looked", "become", "becomes", "became", "stay", "stays", "stayed", "remain", "remains", "remained", "grow", "grows", "grew", "turn", "turns", "turned"]);
const VERB_WORDS = new Set(("go goes went come comes came run runs ran eat eats ate drink drinks drank wake wakes woke sleep sleeps slept get gets got make makes made take takes took see sees saw like likes want wants need needs play plays read reads write writes worked works work live lives lived love loves stay stays stayed climb climbs has have had say says said tell tells told give gives gave find finds found think thinks thought know knows knew help helps look looks feel feels felt begin begins began start starts keep keeps kept put puts set sets call calls mean means seem seems ask asks try tries leave leaves left bring brings brought show shows hear hears let lets move moves grow grows grew become becomes became fall falls fell sit sits sat stand stands stood walk walks talk talks smile smiles laugh laughs cry cries wait waits watch watches wash washes cook cooks clean cleans open opens close closes buy buys bought sell sells pay pays paid spend spends spent save saves learn learns teach teaches taught study studies speak speaks spoke listen listens remember remembers forget forgets forgot hope hopes wish wishes enjoy enjoys hate hates continue continues stop stops finish finishes happen happens change changes follow follows turn turns turned travel travels travelled last lasts lasted carry carries carried study studied found opened disturb disturbs helps know watch watches checked use uses used measure measures measured exercised warn warns linked showed took prove proves causes want protect protects rested climb climbed ate say calm is are was were do does did will would can could may might must shall should has have had been being am").split(" "));
const SUBORD_WORDS = new Set(["when", "because", "if", "although", "though", "while", "since", "unless", "until", "after", "before", "as"]);
const PREP_WORDS = new Set(["in", "on", "at", "to", "for", "with", "from", "by", "of", "about", "after", "before", "into", "over", "under", "between", "among", "through", "during", "without", "within", "around", "behind", "near", "against"]);
const DET_WORDS = new Set(["a", "an", "the", "this", "that", "these", "those", "my", "your", "his", "her", "its", "our", "their", "some", "any", "no", "each", "every", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "many", "much", "more", "most", "all", "both", "another", "other"]);
const PRON_OBJ = new Set(["it", "them", "him", "her", "us", "me", "you"]);
const PARTICLES = new Set(["up", "out", "down", "off", "away", "back", "together"]);
const ADVERB_FIRST = new Set(["now", "today", "yesterday", "tomorrow", "then", "here", "there", "together", "always", "often", "sometimes", "never", "also", "just", "still", "again", "first", "later", "soon", "well"]);
const NOT_VERB_ING = new Set(["morning", "evening", "thing", "things", "something", "anything", "nothing", "everything", "king", "ring", "string", "spring", "ceiling", "during", "wedding", "building", "meaning"]);

function isVerbToken(w: string, prevIsSubjectPronoun: boolean): boolean {
  if (AUX_WORDS.has(w) || VERB_WORDS.has(w)) return true;
  if (NOT_VERB_ING.has(w)) return false;
  if (w.endsWith("ing") && w.length >= 5) return true;
  if (w.endsWith("ed") && w.length > 3) return true;
  if (prevIsSubjectPronoun && /(s|es)$/.test(w) && w.length > 2 && !DET_WORDS.has(w)) return true;
  return false;
}

export function analyzePlainSentence(text: string): PlainSeg[] {
  type Tok = { w: string; start: number; end: number };
  const toks: Tok[] = [];
  const re = /[A-Za-z][A-Za-z'-]*/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) toks.push({ w: m[0].toLowerCase().replace(/'+$/, ""), start: m.index, end: m.index + m[0].length });
  if (toks.length < 2) return [{ t: text, role: "plain" }];
  const role: PlainSeg["role"][] = toks.map(() => "plain" as const);
  const commaAfter = (i: number) => text.slice(toks[i]!.end, toks[i + 1]?.start ?? text.length).includes(",");
  let i = 0;
  // 句首从句：从属连词开头 → 到第一个逗号为止整块是 clause
  if (SUBORD_WORDS.has(toks[0]!.w)) {
    let j = 0;
    while (j < toks.length - 1 && !commaAfter(j)) j++;
    if (j < toks.length - 1 && commaAfter(j)) { for (let k = 0; k <= j; k++) role[k] = "clause"; i = j + 1; }
  }
  // 句首状语：介词短语 / 时间副词开头 → 到逗号为止是 mod；单个时间副词也是 mod
  if (i === 0 && (PREP_WORDS.has(toks[0]!.w) || ["now", "today", "yesterday", "tomorrow", "then", "still", "first"].includes(toks[0]!.w))) {
    let j = 0;
    while (j < toks.length - 1 && !commaAfter(j) && j < 5) j++;
    if (commaAfter(j) || j === 0) { for (let k = 0; k <= j; k++) role[k] = "mod"; i = j + 1; }
  }
  if (i >= toks.length) return [{ t: text, role: "plain" }];
  // There be 句型：There + be 动词是谓语组，其后的名词短语是主语
  if (toks[i]!.w === "there" && toks[i + 1] && AUX_WORDS.has(toks[i + 1]!.w)) {
    role[i] = "pred"; role[i + 1] = "pred";
    let j = i + 2;
    while (j < toks.length) {
      if (PREP_WORDS.has(toks[j]!.w) || commaAfter(j - 1)) break;
      const isDet = DET_WORDS.has(toks[j]!.w);
      role[j] = "subj"; j++;
      if (!isDet) {
        const nx = toks[j];
        if (!nx || PREP_WORDS.has(nx.w) || isVerbToken(nx.w, false)) break;
        if (j - (i + 2) >= 3) break;
      }
    }
    for (let k = j; k < toks.length; k++) if (PREP_WORDS.has(toks[k]!.w)) { let q = k; while (q < toks.length && !commaAfter(q) && q - k < 4) { role[q] = "mod"; q++; } if (q < toks.length) role[q] = "mod"; k = q; }
    return buildSegs(text, toks, role);
  }
  // 找谓语：从 i 起第一个动词性词
  const PRON_SUBJ = new Set(["i", "you", "he", "she", "it", "we", "they", "this", "that", "who"]);
  let v = -1;
  for (let k = i; k < Math.min(toks.length, i + 7); k++) {
    const prevPron = k > i && PRON_SUBJ.has(toks[k - 1]!.w);
    if (isVerbToken(toks[k]!.w, prevPron || PRON_SUBJ.has(toks[i]!.w))) { v = k; break; }
    if (commaAfter(k)) break;
  }
  if (v < 0) return [{ t: text, role: "plain" }];
  for (let k = i; k < v; k++) role[k] = "subj";
  // 谓语组：助动词链 + 主动词 + 小品词，可带 not
  let vend = v;
  role[v] = "pred";
  while (vend + 1 < toks.length) {
    const nx = toks[vend + 1]!.w;
    if (nx === "not" || AUX_WORDS.has(nx) || (role[vend] === "pred" && AUX_WORDS.has(toks[vend]!.w) && isVerbToken(nx, false)) || PARTICLES.has(nx)) { vend++; role[vend] = "pred"; continue; }
    break;
  }
  const isLink = LINK_WORDS.has(toks[v]!.w) || (AUX_WORDS.has(toks[v]!.w) && vend === v);
  // 宾语 / 表语：谓语后第一个名词短语
  let o = vend + 1;
  if (o < toks.length && !PREP_WORDS.has(toks[o]!.w) && !SUBORD_WORDS.has(toks[o]!.w) && toks[o]!.w !== "and" && toks[o]!.w !== "but" && !(ADVERB_FIRST.has(toks[o]!.w) && !isLink)) {
    if (PRON_OBJ.has(toks[o]!.w)) { role[o] = "obj"; o++; }
    else {
      let steps = 0;
      while (o < toks.length && steps < 5) {
        const w = toks[o]!.w;
        if (PREP_WORDS.has(w) || SUBORD_WORDS.has(w) || w === "and" || w === "but" || w === "to" || commaAfter(o - 1)) break;
        if (steps > 0 && isVerbToken(w, false) && !isLink) break;
        role[o] = "obj"; o++; steps++;
        if (!DET_WORDS.has(w) && steps >= 1 && !(isLink && o < toks.length && !PREP_WORDS.has(toks[o]!.w) && !SUBORD_WORDS.has(toks[o]!.w) && toks[o]!.w !== "and")) break;
        if (isLink) { /* 系动词表语可多收几个词（形容词 + 名词） */ }
        else if (steps >= 2 && !DET_WORDS.has(toks[o - 1]!.w)) break;
      }
    }
  }
  // 其后：从属连词起整块 clause；介词短语 mod；其余留在整句浅底上（plain）
  for (let k = o; k < toks.length; k++) {
    if (role[k] !== "plain") continue;
    if (SUBORD_WORDS.has(toks[k]!.w) && toks[k]!.w !== "as") { for (let q = k; q < toks.length; q++) role[q] = "clause"; break; }
    if (PREP_WORDS.has(toks[k]!.w)) { let q = k; while (q < toks.length && role[q] === "plain" && !commaAfter(q) && q - k < 4) { role[q] = "mod"; q++; } if (q < toks.length && role[q] === "plain" && q - k <= 4) role[q] = "mod"; k = q - 1; }
  }
  return buildSegs(text, toks, role);
}

function buildSegs(text: string, toks: { start: number; end: number }[], role: PlainSeg["role"][]): PlainSeg[] {
  const segs: PlainSeg[] = [];
  let pos = 0;
  for (let idx = 0; idx < toks.length; idx++) {
    const end = idx + 1 < toks.length ? toks[idx + 1]!.start : text.length;
    const chunk = text.slice(pos, end);
    pos = end;
    const last = segs[segs.length - 1];
    if (last && last.role === role[idx]) last.t += chunk;
    else segs.push({ t: chunk, role: role[idx]! });
  }
  if (pos < text.length) {
    const tail = text.slice(pos);
    const last = segs[segs.length - 1];
    if (last) last.t += tail; else segs.push({ t: tail, role: "plain" });
  }
  return segs.filter((s) => s.t.length > 0);
}

/** True when the analyser actually found a predicate (i.e. role colours are real, not invented). */
export function hasRoleSegmentation(segs: PlainSeg[]): boolean {
  return segs.some((s) => s.role === "pred");
}
