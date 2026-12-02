"use client";

import { useState } from "react";
import { WRITING_CHECKINS } from "../../lib/content";
import { weekCycleDay } from "../../lib/week-cycle";
import { PlainReader, HiddenDetails } from "../../components/reader";
import AudioButton from "../../components/AudioButton";
import FeynmanBox from "../../components/FeynmanBox";
import { SourceCredit } from "../../components/SourceCredit";

function CheckinArticle({ c }: { c: any }) {
  return (
    <article className="rounded border bg-white p-4">
      <h2 className="font-bold text-lg">
        第 {c.day} 天
        <span className="text-sm font-normal text-[var(--dim)]">（{c.date}）</span>· {c.title}（{c.level}）
      </h2>
      <p className="aux mt-1">{c.mapLayer}</p>
      <p className="mt-2 text-sm"><span className="text-gray-500">任务：</span>{c.task}</p>
      <p className="mt-1 text-sm"><span className="text-gray-500">要求：</span>{c.requirement}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {(c.words ?? []).map((w: any) => (
          <span key={w.w} className="text-sm bg-[#f7e9b8] px-2 py-0.5 rounded-sm">
            {w.w} {w.phonetic ?? ""} {w.pos} {w.zh}
          </span>
        ))}
      </div>
      <HiddenDetails label="苏格拉底追问">
        <ul className="text-sm list-disc pl-5 space-y-1">
          {(c.socratic ?? []).map((q: string, i: number) => (
            <li key={i}>{q}</li>
          ))}
        </ul>
      </HiddenDetails>
      <HiddenDetails label="五步支架">
        <ol className="text-sm list-decimal pl-5 space-y-1">
          {(c.steps ?? []).map((s: string, i: number) => (
            <li key={i}>{s}</li>
          ))}
        </ol>
      </HiddenDetails>
      <h3 className="font-bold mt-4">参考范文</h3>
      <div className="mt-2">
        <PlainReader
          text={c.sample}
          words={(c.words ?? []).map((w: any) => ({ w: w.w, pos: w.pos, zh: w.zh, phonetic: w.phonetic }))}
          showSpeakAll
        />
      </div>
      <HiddenDetails label="范文全文翻译">
        <p className="text-sm leading-7">{c.sampleZh}</p>
      </HiddenDetails>
      <HiddenDetails label="批改要点">
        <ul className="text-sm list-disc pl-5 space-y-1">
          {(c.points ?? []).map((p: string, i: number) => (
            <li key={i}>{p}</li>
          ))}
        </ul>
      </HiddenDetails>
    </article>
  );
}

export default function WritingPage() {
  // 7 天一周循环：今天是第几天（2026-12-02 是第 2 天）。
  // 跟每日三篇一样：不折叠，首屏只显示当天那篇；往期不另列折叠，
  // 页首日期按钮点哪天就显示哪天，一周走完管线自动生成新内容。
  const today = weekCycleDay();
  // 当天日期自动点亮（2026-12-03 用户要求）：打开就默认选中今天
  // 那天，Day N 按钮自动变红，不用自己点；内容仍是当天那篇。
  const [day, setDay] = useState<number | "全部">(today);
  const shown = WRITING_CHECKINS.filter((c: any) => day === "全部" ? c.day === today : c.day === day);
  return (
    <div>
      <h1 className="text-3xl font-bold">写作篇</h1>
      <p className="lede mt-2">
        第三篇 · 写作：先立主干，再挂修饰。写作的底层逻辑和读长句是同一件事的正反面：读的时候拆到主干，写的时候从主干长出来。句子写不长、写不对，病根几乎都在主干还没立稳。
      </p>
      <div className="mt-3">
        <SourceCredit compact />
      </div>
      <p className="mt-3 text-xs text-[var(--dim)]">
        每日写作打卡：7 篇，按 A1–C2 分层。范文共 39 句（1 句为切分口径差，正文无缺失）。
      </p>
      <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="按日期回顾">
        {(["全部", ...WRITING_CHECKINS.map((c: any) => c.day)] as const).map((d) => {
          const c = d === "全部" ? null : WRITING_CHECKINS.find((x: any) => x.day === d);
          return (
            <button key={String(d)} type="button" aria-pressed={day === d} onClick={() => setDay(d)}
              className={`rounded-full px-3 py-1.5 text-xs font-bold ${day === d ? "bg-[var(--accent)] text-white" : "border border-[var(--border)]"}`}>
              {d === "全部" ? "全部" : `Day ${d} · ${c?.date ?? ""}`}
            </button>
          );
        })}
      </div>
      <div className="space-y-6 mt-4">
        {shown.map((c: any) => (
          <div key={c.day}>
            <p className="text-xs font-black tracking-[0.18em] text-[var(--accent)]">{c.day === today ? "今天" : "已选"} · 第 {c.day} 天</p>
            <div className="mt-1">
              <CheckinArticle c={c} />
            </div>
          </div>
        ))}
      </div>
      <FeynmanBox refKey="writing" label="写作篇" />
    </div>
  );
}
