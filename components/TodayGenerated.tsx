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

type TodayItem = { kind: string; level: string | null; title: string; payload: any; audio: any };

function GeneratedRamp({ p }: { p: any }) {
  return (
    <article className="rounded border bg-white p-4">
      <h3 className="font-bold text-lg">{p.title} <span className="font-normal text-sm text-gray-500">{p.titleZh} · {p.levelLabel}</span></h3>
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
      <h3 className="font-bold text-lg">{p.theme} · 目标词 {p.word?.w} {p.word?.ph ?? ""}（{p.word?.zh ?? ""}）</h3>
      <p className="text-sm text-gray-600 mt-1">{p.word?.f}</p>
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
            <HiddenDetails label="先自己拆，再点开对照：翻译 / 主干 / 拆解 / 追问">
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
      <HiddenDetails label="苏格拉底追问（点开）">
        <ul className="text-sm list-disc pl-5 space-y-1">
          {(p.socratic ?? []).map((q: string, i: number) => <li key={i}>{q}</li>)}
        </ul>
      </HiddenDetails>
      <HiddenDetails label="五步支架（点开）">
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
      <HiddenDetails label="范文全文翻译（点开）">
        <p className="text-sm leading-7">{p.sampleZh}</p>
      </HiddenDetails>
      <HiddenDetails label="批改要点（点开）">
        <ul className="text-sm list-disc pl-5 space-y-1">
          {(p.points ?? []).map((x: string, i: number) => <li key={i}>{x}</li>)}
        </ul>
      </HiddenDetails>
    </article>
  );
}

export default function TodayGenerated() {
  const [state, setState] = useState<{ status: "loading" | "ready" | "empty"; date?: string; items?: TodayItem[]; note?: string }>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    fetch("/api/daily/today")
      .then((r) => r.json())
      .then((j) => {
        if (cancelled) return;
        if (j.available) setState({ status: "ready", date: j.date, items: j.items });
        else setState({ status: "empty", note: j.note ?? "今日生成尚未发布。" });
      })
      .catch(() => {
        if (!cancelled) setState({ status: "empty", note: "今日生成接口暂时不可用（Supabase 未配置或网络问题）。" });
      });
    return () => { cancelled = true; };
  }, []);

  if (state.status === "loading") {
    return <p className="mt-2 text-sm text-gray-500">今日生成加载中…</p>;
  }
  if (state.status === "empty" || !state.items?.length) {
    return (
      <p className="mt-2 text-sm text-gray-500">
        今日生成尚未发布{state.note ? `（${state.note}）` : ""}先看下面的静态存档；新一期发布后会在这里出现。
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
      {daily3 && <DailyPackView pack={{ ...daily3.payload, date: state.date }} />}
      {long && <GeneratedLong p={long.payload} />}
      {writing && <GeneratedWriting p={writing.payload} />}
    </div>
  );
}
