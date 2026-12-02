// "今日生成" — renders the latest published generated issue from
// /api/daily/today with the SAME components the static pages use
// (ArticleReader / DailyPackView / PlainReader + AudioButton), so a
// generated item is never a simplified render. When nothing has been
// published yet it says so plainly and points at the static archive;
// it never invents content.

"use client";

import { useEffect, useState } from "react";
import { ArticleReader, PlainReader, HiddenDetails } from "./reader";
import AudioButton from "./AudioButton";
import DailyPackView from "./DailyPackView";
import LongDayHeader from "./LongDayHeader";

type TodayItem = { kind: string; level: string | null; title: string; payload: any; audio: any };

function GeneratedRamp({ p }: { p: any }) {
  return (
    <article className="rounded border bg-white p-4">
      <h3 className="font-bold text-lg">{p.title} <span className="font-normal aux">{p.titleZh} · {p.levelLabel}</span></h3>
      <p className="text-sm text-gray-600 mt-1">{p.intro}</p>
      <div className="mt-2">
        <ArticleReader
          sentences={(p.sentences ?? []).map((s: any) => ({ parts: s.parts, zh: s.zh }))}
          words={(p.words ?? []).map((w: any) => ({ w: w.w, pos: w.pos, zh: w.zh, f: w.f, phonetic: w.ph, colloc: w.colloc }))}
          fullZh={p.fullZh}
          grammar={p.grammar}
          quiz={p.quiz}
          sentenceAudio={(p.sentences ?? []).map((s: any) => s.audioUrl ?? null)}
        />
      </div>
      <p className="mt-2 text-xs text-gray-400">{p.sourceNote ?? ""} · {p.sourceDate ?? ""}</p>
    </article>
  );
}

function GeneratedLong({ p }: { p: any }) {
  return (
    <section>
      <LongDayHeader theme={p.theme} word={p.word} variant="generated" />
      <div className="space-y-4 mt-3">
        {(p.sentences ?? []).map((s: any, i: number) => (
          <article key={i} className="rounded border bg-white p-4">
            <PlainReader
              text={s.text}
              words={[{ w: p.word?.w, pos: p.word?.pos, zh: p.word?.zh, f: p.word?.f, phonetic: p.word?.ph }]}
              cardNote={s.backbone}
              sentenceAudio={[s.audioUrl ?? null]}
            />
            <div className="flex gap-2 mt-2">
              <AudioButton src={s.audioUrl ?? null} text={s.text} label="🔊 点读整句" />
              <AudioButton src={s.audioUrl ?? null} text={s.text} label="🐢 慢速跟读" rate={0.55} />
            </div>
            <HiddenDetails label="翻译 / 主干 / 拆解 / 追问">
              <p className="text-sm">翻译：{s.translation}</p>
              <p className="text-sm mt-1">主干：{s.backbone}</p>
              {(s.analysis ?? []).length > 0 && (
                <ul className="text-sm mt-1 list-disc pl-5 space-y-1">
                  {s.analysis.map((a: string, j: number) => <li key={j}>{a}</li>)}
                </ul>
              )}
              {(s.socratic ?? []).length > 0 && (
                <p className="text-sm mt-1 text-gray-600">追问：{s.socratic.join(" / ")}</p>
              )}
            </HiddenDetails>
          </article>
        ))}
      </div>
    </section>
  );
}

function GeneratedWriting({ p }: { p: any }) {
  return (
    <article className="rounded border bg-white p-4">
      <h3 className="font-bold text-lg">{p.title}（{p.level}）</h3>
      <p className="mt-2 text-sm"><span className="text-gray-500">任务：</span>{p.task}</p>
      <p className="mt-1 text-sm"><span className="text-gray-500">要求：</span>{p.requirement}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {(p.words ?? []).map((w: any) => (
          <span key={w.w} className="text-sm bg-[#f7e9b8] px-2 py-0.5 rounded-sm">
            {w.w} {w.ph ?? ""} {w.pos} {w.zh}
          </span>
        ))}
      </div>
      <HiddenDetails label="苏格拉底追问">
        <ul className="text-sm list-disc pl-5 space-y-1">
          {(p.socratic ?? []).map((q: string, i: number) => <li key={i}>{q}</li>)}
        </ul>
      </HiddenDetails>
      <HiddenDetails label="五步支架">
        <ol className="text-sm list-decimal pl-5 space-y-1">
          {(p.steps ?? []).map((s: string, i: number) => <li key={i}>{s}</li>)}
        </ol>
      </HiddenDetails>
      <h4 className="font-bold mt-4">参考范文</h4>
      <div className="mt-2">
        <PlainReader
          text={p.sample}
          words={(p.words ?? []).map((w: any) => ({ w: w.w, pos: w.pos, zh: w.zh, phonetic: w.ph }))}
          sentenceAudio={p.sampleAudio}
          showSpeakAll
        />
      </div>
      <HiddenDetails label="范文全文翻译">
        <p className="text-sm leading-7">{p.sampleZh}</p>
      </HiddenDetails>
      <HiddenDetails label="批改要点">
        <ul className="text-sm list-disc pl-5 space-y-1">
          {(p.points ?? []).map((x: string, i: number) => <li key={i}>{x}</li>)}
        </ul>
      </HiddenDetails>
    </article>
  );
}

export default function TodayGenerated({ date }: { date?: string }) {
  const [state, setState] = useState<{ status: "loading" | "ready" | "empty"; date?: string; items?: TodayItem[]; note?: string }>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    setState({ status: "loading" });
    fetch(date ? `/api/daily/today?date=${date}` : "/api/daily/today")
      .then((r) => r.json())
      .then((j) => {
        if (cancelled) return;
        if (j.available) setState({ status: "ready", date: j.date, items: j.items });
        else setState({ status: "empty", note: j.note ?? "该日期尚无生成内容。" });
      })
      .catch(() => {
        if (!cancelled) setState({ status: "empty", note: "今日生成接口暂时不可用（Supabase 未配置或网络问题）。" });
      });
    return () => { cancelled = true; };
  }, [date]);

  if (state.status === "loading") {
    return <p className="mt-2 text-xs text-[var(--dim)]">今日生成加载中…</p>;
  }
  if (state.status === "empty" || !state.items?.length) {
    return (
      <p className="mt-2 text-xs text-[var(--dim)]">
        {date ? `${date} 这一期尚未发布` : "今日生成尚未发布"}{state.note ? `（${state.note}）` : ""}{date ? "。" : "新一期发布后会在这里出现。"}
      </p>
    );
  }
  const byKind = (k: string) => state.items!.find((i) => i.kind === k);
  const ramp = byKind("ramp");
  const daily3 = byKind("daily3");
  const long = byKind("long");
  const writing = byKind("writing");
  return (
    <div className="space-y-6">
      <p className="text-sm text-gray-600">
        {state.date} 一期（定时生成，分级阅读 / 每日三篇 / 长难句 / 写作打卡各一篇，点读为内置男声录音）。
      </p>
      {ramp && <GeneratedRamp p={ramp.payload} />}
      {/* 今日三篇：原空间 daily-gen.tsx TodayDailyCard 的卡片原样——
          2px 红边卡片 + “今日新篇 · 定时刷新”红色小字 badge（11px 加粗）
          + 等级金色 pill + 日期灰色 pill。旧版网站直接裸放 DailyPackView，
          没有这张卡。 */}
      {daily3 && (
        <div className="rounded-[var(--radius)] border-2 border-[var(--accent)] bg-[var(--surface)] p-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-[var(--accent)] px-2.5 py-0.5 text-[11px] font-black text-white">今日新篇 · 定时刷新</span>
            <span className="rounded-full bg-[var(--gold-soft)] px-2.5 py-0.5 text-[11px] font-black text-[var(--gold)]">{daily3.payload?.level}</span>
            <span className="rounded-full bg-[var(--surface2)] px-2.5 py-0.5 text-[11px] font-black">{state.date}</span>
          </div>
          <div className="mt-2">
            <DailyPackView pack={{ ...daily3.payload, date: state.date }} />
          </div>
        </div>
      )}
      {long && <GeneratedLong p={long.payload} />}
      {writing && <GeneratedWriting p={writing.payload} />}
    </div>
  );
}
