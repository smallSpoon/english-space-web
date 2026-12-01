// 长难句 21 句的主谓宾分色数据 —— 按提取数据里每句核对过的 backbone
// (lib/content/extracted/extracted-long-sentences.json, grammar.backbone)
// 手写、逐句核对，不用规则分析器。
//
// 为什么不用 analyzePlainSentence：实测它在 21 句里 17 句能出分色，但
// 大多数都标错了——它找的是“从句首起第一个动词”，长难句的主语常常带
// 定语从句，于是它把从句里的动词当成了主句谓语，例如：
//   第 1 句直接没分色；第 2 句把主语从句里的 surprised 当谓语（真谓语是 was）；
//   第 3 句把句首分词 Standing 当谓语（真谓语是 realised）；第 5 句把 study
//   当谓语（真谓语是 have found）；第 6 句把 returned 当谓语（真谓语是 built）。
// 直接开它的颜色会教错主谓宾，所以这 21 句的分色以 backbone 为准手写。
//
// 分段规则（和原空间 cleanread.tsx 的 SENT_ROLE_STYLE 同一套颜色）：
//   subj  主语：主句主语本身；主语位置的名词性从句整体算主语
//         （如 What surprised the engineers most）；
//         但形式主语 it 后的 that 从句是后置的真正主语，表面上按
//         clause 标，真正的主语由下面“主干”文字说明（第 7 天第 2 句）。
//   pred  谓语：主句谓语组（助动词链 + 主动词 + 小品词，如 brought back）。
//   obj   宾语 / 表语：直接宾语、表语、宾语从句 / 表语从句整体
//         （如 that… / whether… / how to… 从句作宾语时整块算宾语）；
//         动词的必要补足介词短语也算宾语（如 begins with a single
//         decision、turned into an adventure），否则主干条会丢宾语。
//   clause 从句：定语从句、状语从句、非宾语的名词性从句，整块标。
//   mod   修饰语：句首状语、分词 / 不定式短语、介词短语。
//   plain 其余：连词、插入副词（如 nevertheless、sharply）、标点分隔。
//
// 核对标准（scripts 校验，见 lib/long-segments.check.mjs 的思路）：
//   ① 21 句每句各段原文拼起来必须与提取数据里的 text 一字不差；
//   ② 主干条 = subj / pred / obj 三类段按顺序拼（去首尾空格，末尾逗号
//      去掉），必须与 backbone 里写明的主干一致——副词 nevertheless、
//      sharply 留在原句里、不进主干条；第 3 天第 3 句是两个主句并列，
//      主干条里保留两个主干。
import type { PlainSeg } from "./plain-segment";

export type LongRole = PlainSeg["role"];

const S = (t: string): PlainSeg => ({ t, role: "subj" });
const P = (t: string): PlainSeg => ({ t, role: "pred" });
const O = (t: string): PlainSeg => ({ t, role: "obj" });
const C = (t: string): PlainSeg => ({ t, role: "clause" });
const M = (t: string): PlainSeg => ({ t, role: "mod" });
const PL = (t: string): PlainSeg => ({ t, role: "plain" });

/** key: `${day}-${index}`，与 LONG_SENTENCES_FULL 的 day / index 一致。 */
export const LONG_SEGMENTS: Record<string, PlainSeg[]> = {
  "1-1": [
    S("The old stone bridge "),
    C("that my grandfather helped to build when he was a young man "),
    P("still carries "),
    O("the villagers "),
    C("who cross the river every morning "),
    M("to sell vegetables in the town market."),
  ],
  "1-2": [
    S("What surprised the engineers most "),
    P("was "),
    O("that the bridge, designed more than a century ago, had survived floods that destroyed far stronger structures built in recent years."),
  ],
  "1-3": [
    M("Standing on the bridge at sunset, "),
    S("Maria "),
    P("realised "),
    O("that language, like a bridge, could either connect two distant worlds or leave them forever apart."),
  ],
  "2-1": [
    S("The photograph "),
    C("that hung in the hallway, "),
    C("faded though it was, "),
    P("brought back "),
    O("a memory "),
    M("so vivid "),
    C("that Anna could almost hear her mother's voice calling her home for dinner."),
  ],
  "2-2": [
    S("Scientists "),
    C("who study how memory works "),
    P("have found "),
    O("that the stories we tell ourselves about the past are rebuilt every time we remember them, rather than played back like a film."),
  ],
  "2-3": [
    M("In memory of those who never returned from the sea, "),
    S("the town "),
    P("built "),
    O("a small lighthouse "),
    C("whose light, visible for miles, reminds every sailor that home is waiting."),
  ],
  "3-1": [
    S("The promise "),
    C("that the mayor made to the flood victims, "),
    C("though welcomed by the press, "),
    P("would mean "),
    O("little "),
    C("unless the money promised in the budget actually reached the villages that needed it most."),
  ],
  "3-2": [
    S("She "),
    P("kept "),
    O("the promise "),
    C("she had made to herself on the night her father died"),
    PL(": "),
    O("that no matter how hard life became, she would finish her studies and come back to teach in the village school."),
  ],
  "3-3": [
    S("What the young doctor could not promise "),
    P("was "),
    O("a cure, "),
    PL("but "),
    S("the honesty "),
    C("with which he explained the risks "),
    P("gave "),
    O("the family "),
    O("more comfort "),
    C("than any empty promise could have done."),
  ],
  "4-1": [
    S("The journey "),
    C("that had begun as a simple holiday "),
    P("turned"),
    PL(", "),
    C("after the train broke down in the mountains"),
    PL(", "),
    O("into an adventure "),
    C("that none of the passengers would ever forget."),
  ],
  "4-2": [
    PL("It is not the speed of the journey but "),
    S("the attention "),
    C("we pay along the way "),
    PL("that "),
    P("determines "),
    O("whether a traveller returns home merely tired or genuinely changed."),
  ],
  "4-3": [
    S("Every great journey"),
    C(", whether it crosses oceans or simply moves from ignorance to understanding, "),
    P("begins "),
    O("with a single decision "),
    C("that the traveller must make alone."),
  ],
  "5-1": [
    S("The silence "),
    C("that followed the announcement "),
    P("was "),
    O("so complete "),
    C("that even the rain, tapping gently against the windows, seemed to apologise for disturbing it."),
  ],
  "5-2": [
    S("What the old fisherman taught his grandson "),
    P("was "),
    O("not how to read the sea, "),
    PL("but "),
    O("how to listen to its silence, "),
    C("in which every coming storm first announces itself."),
  ],
  "5-3": [
    M("Ordered to keep silence about what they had seen, "),
    S("the witnesses "),
    PL("nevertheless "),
    P("found "),
    O("ways to tell the truth, "),
    M("proving that silence imposed from above rarely survives the courage of ordinary people."),
  ],
  "6-1": [
    S("The evidence "),
    C("that the committee had gathered over two years, "),
    C("though largely circumstantial, "),
    P("was "),
    O("strong enough to convince even those members "),
    C("who had doubted the report from the beginning."),
  ],
  "6-2": [
    S("What counts as evidence in a courtroom "),
    P("differs "),
    PL("sharply "),
    O("from what passes for evidence online, "),
    C("where a screenshot shared a thousand times can feel like proof even when it shows nothing at all."),
  ],
  "6-3": [
    M("Gathering evidence patiently, "),
    S("the young historian "),
    P("uncovered "),
    O("letters "),
    C("that proved the official story, repeated in textbooks for decades, had left out the voices of the women who built the town."),
  ],
  "7-1": [
    M("Curious about the light that appeared on the hill every midnight, "),
    S("the children "),
    P("decided "),
    O("to climb up one night and discover who was living in the house that everyone said was empty."),
  ],
  "7-2": [
    S("It "),
    P("is "),
    O("a curious fact of learning "),
    C("that the students who ask the most questions, far from slowing the class down, often carry the whole room forward with them."),
  ],
  "7-3": [
    C("The more curious she became about the old maps, "),
    PL("the more "),
    S("she "),
    P("realised "),
    O("that history is not a list of dates but a conversation between the dead and the living that never truly ends."),
  ],
};

export function longSegmentsFor(day: number, index: number): PlainSeg[] | null {
  return LONG_SEGMENTS[`${day}-${index}`] ?? null;
}

/** 主干条：只取 subj / pred / obj 三类段，按顺序拼成主干句。 */
export function longTrunkSegments(segs: PlainSeg[]): PlainSeg[] {
  return segs
    .filter((s) => s.role === "subj" || s.role === "pred" || s.role === "obj")
    .map((s) => ({ ...s, t: s.t.trim() }))
    .filter((s) => s.t.length > 0);
}

/** 主干条文本：各段用一个空格连起来，末尾多余的逗号去掉。 */
export function longTrunkText(segs: PlainSeg[]): string {
  const text = longTrunkSegments(segs)
    .map((s) => s.t)
    .join(" ")
    .trim();
  return text.endsWith(",") ? text.slice(0, -1) : text;
}
