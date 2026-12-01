"use client";

import { useMemo, useState } from "react";
import { DAILY_LEVELS, DAILY_PACKS, GENERATED_1201_ITEMS } from "../../lib/content";
import { HiddenDetails } from "../../components/reader";
import DailyPackView from "../../components/DailyPackView";
import TodayGenerated from "../../components/TodayGenerated";
import { SourceCredit } from "../../components/SourceCredit";

const LEVELS = ["全部", "A1", "A2", "B1", "B2", "C1", "C2"];
const DAYS = ["全部", "1", "2", "3", "4", "5", "6", "7"];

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

  return (
    <div>
      <h1 className="text-2xl font-bold">每日三篇</h1>
      <p className="mt-2 text-gray-700">
        同一组目标单词在三篇中以不同时态和语法出现、难度依次增加：第 1 篇最简单（一般现在时、简单句），第 2 篇换时态或句式，第 3 篇再难一点（完成时、从句、被动、非谓语）。三篇末尾附“同一词三种用法”对照表。
        全量 42 组（6 级 × 7 天），共 126 篇。
      </p>
      <div className="mt-3">
        <SourceCredit compact />
      </div>
      <p className="mt-2 text-sm rounded border bg-white px-3 py-2">
        每日 07:30 定时生成已接通（Vercel Cron → /api/cron/daily，见 README）：新一期（分级阅读 / 每日三篇 / 长难句 / 写作打卡各一篇）发布后出现在下方“今日生成”，点读为内置男声录音。原空间库里仅有 2026-12-01 一期真实生成内容（见本页底部），12-02 至 12-07 的请求会回落返回 12-01 的同一期内容，本站不把回落内容当成当日内容展示。
      </p>

      <section className="mt-6">
        <h2 className="font-bold text-lg">今日生成</h2>
        <TodayGenerated />
      </section>

      <h2 className="font-bold text-lg mt-8">静态存档 · 每日三篇全量</h2>
      <div className="flex flex-wrap gap-2 mt-4 items-center text-sm">
        <span>级别：</span>
        {LEVELS.map((l) => (
          <button key={l} onClick={() => setLevel(l)} className={`rounded-full border px-3 py-1 ${level === l ? "bg-black text-white" : "bg-white"}`}>{l}</button>
        ))}
        <span className="ml-2">第几天：</span>
        {DAYS.map((d) => (
          <button key={d} onClick={() => setDay(d)} className={`rounded-full border px-3 py-1 ${day === d ? "bg-black text-white" : "bg-white"}`}>{d === "全部" ? "全部" : `第 ${d} 天`}</button>
        ))}
        <span className="text-gray-500 ml-2">共 {packs.length} 组</span>
      </div>

      <div className="space-y-6 mt-4">
        {packs.map((p: any) => (
          <DailyPackView key={`${p.level}-${p.day}`} pack={p} />
        ))}
      </div>

      <section className="rounded border bg-white p-4 mt-6">
        <h2 className="font-bold">每日定时生成 · 仅 2026-12-01 一期真实</h2>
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
