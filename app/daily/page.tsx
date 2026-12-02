"use client";

import { useMemo, useState } from "react";
import { DAILY_PACKS, GENERATED_1201_ITEMS } from "../../lib/content";
import { weekCycleDay } from "../../lib/week-cycle";
import DailyPackView from "../../components/DailyPackView";
import { SourceCredit } from "../../components/SourceCredit";

const LEVELS = ["全部", "A1", "A2", "B1", "B2", "C1", "C2"];
const DAYS = ["全部", "1", "2", "3", "4", "5", "6", "7"];
/* Day 折叠：标题本身就是按钮，点红字“Day N”展开/收起，右侧不另加按钮。 */
function DayFold({ d, children }: { d: number; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}
        className="flex min-h-[44px] items-center text-left font-bold text-lg text-[var(--accent)]">
        Day {d}
      </button>
      {open && <div className="mt-3 space-y-6">{children}</div>}
    </div>
  );
}

export default function DailyPage() {
  const [level, setLevel] = useState("全部");
  const [day, setDay] = useState("全部");
  const packs = useMemo(
    () =>
      DAILY_PACKS.filter(
        (p: any) =>
          (level === "全部" || p.level === level) && (day === "全部" || String(p.day) === day)
      ),
    [level, day]
  );
  // 7 天一周循环：今天是第几天（2026-12-02 是第 2 天，12-08 新一周是第 1 天）。
  // 42 组按天分组：当天那组默认展开在首屏；其他 6 天默认折叠，复习或超前学习时自己点开。
  const today = weekCycleDay();
  const packsByDay = useMemo(() => {
    const m = new Map<number, any[]>();
    for (const p of packs as any[]) {
      const arr = m.get(Number(p.day)) ?? [];
      arr.push(p);
      m.set(Number(p.day), arr);
    }
    return [...m.entries()].sort((a, b) => a[0] - b[0]);
  }, [packs]);
  const dayDates = useMemo(() => {
    const m = new Map<string, string>();
    for (const p of DAILY_PACKS as any[]) m.set(String(p.day), p.date);
    return m;
  }, []);
  const levelInfo = useMemo(() => {
    if (level === "全部") return null;
    return (DAILY_PACKS as any[]).find((p: any) => p.level === level) ?? null;
  }, [level]);

  return (
    <div>
      <h1 className="text-3xl font-bold">每日三篇</h1>

      {/* 页首总纲盒：照搬原空间 daily.tsx:172-203 的金边盒原样——2px 金边、
          浅色底、12px 加粗金色小字眉题、宋体 20px 加粗标题、等级筛选、
          日期归档。网站旧版是 16px 宋体 lede 导读 + 黑底筛选按钮，不是
          原空间样式。长篇玩法说明按全站极简规则不恢复（已删的说明文字
          不加回来），只保留结构与筛选功能。 */}
      <div className="mt-4 rounded-[var(--radius)] border-2 border-[var(--gold)] bg-[var(--surface)] p-4">
        <p className="text-xs font-black tracking-[0.18em] text-[var(--gold)]">每日三篇 · 按等级分层</p>
        <h3 className="font-serif-d mt-1 text-xl font-black">每天三篇短文，一组词反复遇见</h3>
        {/* 等级筛选：原空间 px-3.5 py-1.5 text-sm font-black，选中墨底米字；
            旧版网站是黑底白字、无加粗、间距不对。 */}
        <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="按等级筛选">
          {LEVELS.map((l) => (
            <button key={l} type="button" aria-pressed={level === l} onClick={() => { setLevel(l); }}
              className={`rounded-full px-3.5 py-1.5 text-sm font-black ${level === l ? "bg-[var(--ink)] text-[var(--bg)]" : "border border-[var(--border)]"}`}>
              {l}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-xs text-[var(--dim)]">
          {levelInfo ? `${levelInfo.levelDesc ?? ""} · ${levelInfo.lengthNote ?? ""}` : "6 个等级 × 7 天 · 每组 8 个目标词"}
        </p>
        {/* 日期归档：原空间 px-3 py-1.5 text-xs font-bold，选中红底白字；
            旧版网站是黑底白字、无加粗。 */}
        <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="按日期归档">
          {DAYS.map((d) => (
            <button key={d} type="button" aria-pressed={day === d} onClick={() => { setDay(d); }}
              className={`rounded-full px-3 py-1.5 text-xs font-bold ${day === d ? "bg-[var(--accent)] text-white" : "border border-[var(--border)]"}`}>
              {d === "全部" ? "全部" : `Day ${d} · ${dayDates.get(d) ?? ""}`}
            </button>
          ))}
          <span className="ml-2 self-center text-xs text-[var(--dim)]">共 {packs.length} 组</span>
        </div>
      </div>

      <div className="mt-3">
        <SourceCredit compact />
      </div>
      <div className="space-y-6 mt-4">
        {packsByDay.map(([d, dayPacks]: [number, any[]]) =>
          // 页首点日期选中的那天、当天那天，都直接展开显示（原空间就是点日期出现当天内容）；
          // 只有“全部”状态下、非当天的天才默认折叠。
          d === today || day !== "全部" ? (
            <div key={d} className="space-y-6">
              <p className="text-xs font-black tracking-[0.18em] text-[var(--accent)]">{d === today ? "今天" : "已选"} · Day {d} · {dayPacks[0]?.date ?? ""}</p>
              {dayPacks.map((p: any) => (
                <DailyPackView key={`${p.level}-${p.day}`} pack={p} />
              ))}
            </div>
          ) : (
            <DayFold key={d} d={d}>
              {dayPacks.map((p: any) => (
                <DailyPackView key={`${p.level}-${p.day}`} pack={p} />
              ))}
            </DayFold>
          )
        )}
      </div>

      <section className="rounded border bg-white p-4 mt-6">
        <h2 className="text-xl font-bold">每日定时生成 · 仅 2026-12-01 一期真实</h2>
        <p className="mt-1 text-sm text-gray-600">
          以下是 2026-12-01 当天真实生成的一期（4 条）。12-02 至 12-07 在原空间只会回落返回这一期，不是新内容，故不在此按日期展示。
        </p>
        <ul className="mt-2 text-sm space-y-1 list-disc pl-5">
          {GENERATED_1201_ITEMS.map((it: any, i: number) => (
            <li key={i}>
              {it.kind === "ramp" && `分级阅读：${it.payload?.title ?? ""}（${it.payload?.levelLabel ?? ""}）`}
              {it.kind === "daily3" && `每日三篇 ${it.level}：${it.payload?.theme ?? ""}`}
              {it.kind === "long" && `长难句：${it.payload?.theme ?? ""}`}
              {it.kind === "writing" && `写作打卡 ${it.level}：${it.payload?.title ?? ""}`}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
