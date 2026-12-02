// 外部考试词表（初中 / 高中 / 四级 / 六级 / 雅思），只做一件事：
// 按需加载对应档位的词表 JSON（dynamic import，首屏不打包）。
//
// 来源：ECDICT 开源英汉词典数据库（skywind3000/ECDICT，MIT 协议），
// 按其考试标签筛选：zk=中考（初中）、gk=高考（高中）、cet4=四级、
// cet6=六级、ielts=雅思。每条只有词、中文释义首行、音标、词频 rank，
// 生成脚本见 lib/content/wordlists/NOTICE.md。ECDICT 的标签是“考纲
// 相关词”，不是官方考试大纲原文——页面上如实标注，不宣称为官方词表。
// 词数（2026-12-02 生成时核对）：初中 1,598 / 高中 3,671 /
// 四级 3,846 / 六级 5,406 / 雅思 5,038。
// 等级：ECDICT 不带 CEFR，这里按词频 rank 对照估计，仅用于筛选，
// 页面上写明是估计：rank 越小（越常用）等级越低。

export type ExternalTierId = "zk" | "gk" | "cet4" | "cet6" | "ielts";

export type TierEntry = { w: string; zh: string; ph: string; frq: number };

export const EXTERNAL_TIERS: { id: ExternalTierId; label: string; count: number }[] = [
  { id: "zk", label: "初中", count: 1598 },
  { id: "gk", label: "高中", count: 3671 },
  { id: "cet4", label: "四级", count: 3846 },
  { id: "cet6", label: "六级", count: 5406 },
  { id: "ielts", label: "雅思", count: 5038 },
];

/** 词频 rank → CEFR 估计（仅用于筛选，页面上标注为估计）。 */
export function frqToLevel(frq: number): string {
  if (!frq || frq <= 0) return "C2";
  if (frq <= 1500) return "A1";
  if (frq <= 3000) return "A2";
  if (frq <= 5000) return "B1";
  if (frq <= 9000) return "B2";
  if (frq <= 15000) return "C1";
  return "C2";
}

/** 按需加载一档词表（JSON chunk，首屏不打包）。 */
export async function loadTier(id: ExternalTierId): Promise<TierEntry[]> {
  const mod: any = await import(`./content/wordlists/${id}.json`);
  const arr = (mod?.default ?? mod) as TierEntry[];
  return Array.isArray(arr) ? arr : [];
}
