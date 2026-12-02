"use client";

import { useRef, useState } from "react";
import { LONG_SENTENCES_FULL, LONG_DAYS } from "../../lib/content";
import { weekCycleDay } from "../../lib/week-cycle";
import { useCenterOnOpen } from "../../lib/use-center-on-open";
import { longSegmentsFor } from "../../lib/long-segments";
import { PlainReader, HiddenDetails, RoleLegendCompact } from "../../components/reader";
import AudioButton from "../../components/AudioButton";
import LongDayHeader from "../../components/LongDayHeader";
import { SourceCredit } from "../../components/SourceCredit";

function LongItem({ s }: { s: any }) {
  const analysisParts: string[] = s.analysis?.parts ?? [];
  return (
    <article className="rounded border bg-white p-4">
      <PlainReader
        text={s.text}
        words={[{ w: s.targetWord?.w, pos: s.targetWord?.pos, zh: s.targetWord?.zh, f: s.targetWord?.f }]}
        cardNote={s.grammar?.backbone}
        alwaysSegments={longSegmentsFor(s.day, s.index)}
      />
      <div className="flex gap-2 mt-2">
        <AudioButton text={s.text} label="🔊 点读整句" />
        <AudioButton text={s.text} label="🐢 慢速跟读" rate={0.55} />
      </div>
      <HiddenDetails label="翻译 / 主干 / 拆解 / 追问">
        <p className="text-sm">翻译：{s.translation}</p>
        <p className="text-sm mt-1">主干：{s.grammar?.backbone}</p>
        {analysisParts.length > 0 && (
          <ul className="text-sm mt-1 list-disc pl-5 space-y-1">
            {analysisParts.map((a, i) => (
              <li key={i}>{a}</li>
            ))}
          </ul>
        )}
        {(s.socratic ?? []).length > 0 && (
          <p className="text-sm mt-1 text-gray-600">追问：{(s.socratic ?? []).join(" / ")}</p>
        )}
      </HiddenDetails>
    </article>
  );
}

export default function SentencesPage() {
  // 7 天一周循环：今天是第几天（2026-12-02 是第 2 天，12-08 新一周是第 1 天）。
  // 跟每日三篇、写作篇一样：不折叠，首屏只显示当天那天；页首加日期按钮，
  // 点哪天显示哪天，一周走完管线自动生成新内容。样式继承每日三篇那组日期按钮。
  const today = weekCycleDay();
  // 当天日期自动点亮（2026-12-03 用户要求）：打开就默认选中今天
  // 那天，Day N 按钮自动变红，不用自己点；内容仍是当天那篇。
  const [day, setDay] = useState<number | "全部">(today);
  const shown = LONG_DAYS.filter((d: any) => day === "全部" ? d.day === today : d.day === day);
  // 一打开，今天这天的内容就落在屏幕正中间（2026-12-02 用户要求，分级阅读同款）。
  const todayRef = useRef<HTMLElement | null>(null);
  useCenterOnOpen(todayRef);
  return (
    <div>
      <h1 className="text-3xl font-bold">长难句</h1>
      <p className="lede mt-2">
        每日 3 句长难句，三句共用一个目标词。语法分析（一词一谓主干 + 修饰/从句/非谓语）与翻译默认隐藏。
        全量 21 句（7 天 × 3 句）。
      </p>
      <RoleLegendCompact />
      <div className="mt-3">
        <SourceCredit compact />
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="按日期回顾">
        {(["全部", ...LONG_DAYS.map((d: any) => d.day)] as const).map((d) => {
          const dd = d === "全部" ? null : LONG_DAYS.find((x: any) => x.day === d);
          const w = dd?.word?.w ?? "";
          const capW = w ? w.charAt(0).toUpperCase() + w.slice(1) : "";
          return (
            <button key={String(d)} type="button" aria-pressed={day === d} onClick={() => setDay(d)}
              className={`rounded-full px-3 py-1.5 text-xs font-bold ${day === d ? "bg-[var(--accent)] text-white" : "border border-[var(--border)]"}`}>
              {d === "全部" ? "全部" : `Day ${d} · ${dd?.date ?? ""}${capW ? ` · ${capW}` : ""}`}
            </button>
          );
        })}
      </div>
      <div className="mt-4 space-y-6">
        {shown.map((d: any) => (
          <section key={d.day} ref={d.day === today ? todayRef : undefined}>
            <p className="text-xs font-black tracking-[0.18em] text-[var(--accent)]">{d.day === today ? "今天" : "已选"} · 第 {d.day} 天</p>
            <LongDayHeader day={d.day} date={d.date} theme={d.theme} word={d.word} />
            <div className="space-y-4 mt-3">
              {LONG_SENTENCES_FULL.filter((s: any) => s.day === d.day).map((s: any) => (
                <LongItem key={`${s.day}-${s.index}`} s={s} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
