// 全站 7 天一周的循环：静态样本周 2026-12-01（周二）～12-07（周一），
// 每 7 天循环一次——不是只在 12-01～12-07 那一周有效。
//
// 样本周出现的地方（同一周，同一套日期，内容同源）：
// - /daily 每日三篇 42 组（6 个等级 × Day 1～7）
// - /sentences 与 /grammar 每日长难句 21 句（7 天 × 3 句）
// - /reading 分级阅读“每日一篇 · 一周示例”7 篇
// - /writing 写作打卡 7 篇
// - /listening 口语跟读 Day 1～7 选句（与长难句同源）
//
// 规则（用户 2026-12-02 定）：当天那期默认展开在模块首屏；
// 前一天及更早的期、以及还没到的期（超前学习）都默认折叠，
// 复习或超前学习时自己点开。日期口径与兴趣阅读一致：Asia/Shanghai。
//
// 今天 2026-12-02 → 第 2 天；12-08（新一周）→ 第 1 天，以此类推。
// 与 lib/daily-gen/pools.ts 的“days since 2026-12-01 mod 7”同一套算法。

import { shanghaiToday } from "./interest-daily";

/** 样本周起始日：2026-12-01 当天是第 1 天。 */
export const WEEK_CYCLE_START = "2026-12-01";

function parseDay(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

/** 给定日期（默认今天，上海口径）是一周循环里的第几天，1～7。 */
export function weekCycleDay(dateStr: string = shanghaiToday()): number {
  const idx = Math.floor((parseDay(dateStr) - parseDay(WEEK_CYCLE_START)) / 86400000);
  return ((idx % 7) + 7) % 7 + 1;
}
