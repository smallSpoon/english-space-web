"use client";

import { useRef } from "react";
import Link from "next/link";
import { LONG_SENTENCES_FULL, LONG_DAYS, ANATOMIES, GRAMMAR_STAGES, SOCRATIC, LESSON_LINKS, REVIEW_CATALOG } from "../../lib/content";
import { weekCycleDay } from "../../lib/week-cycle";
import { useCenterOnOpen } from "../../lib/use-center-on-open";
import { PlainReader, HiddenDetails, TappableText } from "../../components/reader";
import AudioButton from "../../components/AudioButton";
import LongDayHeader from "../../components/LongDayHeader";
import PastFold from "../../components/PastFold";
import FeynmanBox from "../../components/FeynmanBox";
import LessonList from "../../components/LessonList";
import PredicateQuiz from "../../components/PredicateQuiz";
import { SourceCredit } from "../../components/SourceCredit";

const ROLE_STYLE: Record<string, { backgroundColor?: string; color?: string }> = {
  subj: { backgroundColor: "rgba(217,180,74,0.45)" },
  pred: { backgroundColor: "#C8432B", color: "#fff" },
  obj: { backgroundColor: "rgba(64,120,200,0.35)" },
  mod: { backgroundColor: "rgba(60,160,110,0.15)" },
  demoted: { backgroundColor: "rgba(0,0,0,0.06)", color: "#5C6B64" },
  plain: {},
};

export default function GrammarPage() {
  const grammarPoints = REVIEW_CATALOG.filter((c: any) => c.kind === "grammar");
  // 与 /sentences 同源的 7 天长难句：当天默认展开，其他 6 天默认折叠。
  const todayLongDay = weekCycleDay();
  // 一打开，句子解剖演示就落在屏幕正中间（2026-12-02 用户要求，分级阅读同款）。
  const anatomyRef = useRef<HTMLDivElement | null>(null);
  useCenterOnOpen(anatomyRef);
  return (
    <div>
      <h1 className="text-3xl font-bold">语法篇 · 一词一谓</h1>
      <p className="lede mt-2">
        第一篇 · 语法：一词一谓：谓语只有一个。为什么成立？因为英语的时态、语气、否定、提问全都挂在谓语这一个点上——一个小句只能有一个「开关」。多出来的动作没有位置，只能降级或另起小句。这一条推出从句和非谓语的全部存在理由。
      </p>
      <div className="mt-3">
        <SourceCredit compact />
      </div>
      <div className="mt-4 rounded border-2 border-[#9A7414] bg-[#F5ECD2] p-4">
        <p className="text-xs font-bold tracking-widest text-[#9A7414]">先讲本质 · 底层逻辑</p>
        <p className="mt-1 text-sm leading-relaxed">
          语法篇的本质：先有骨架，再有规则。不要把语法当规则清单。语法的本质是回答一个问题：一句话的承重结构是什么？答案是一词一谓——每个小句只有一个谓语撑起时间、否定和提问。下面每一课都先用苏格拉底追问让你自己猜，再讲底层逻辑，最后一课的费曼输出里要说清它和前面什么连上了。
        </p>
      </div>

      <div ref={anatomyRef}>
        <h2 className="text-xl font-bold mt-8">句子解剖演示 · 先看三句怎么拆</h2>
        <div className="mt-3 space-y-3">
          {ANATOMIES.map((a: any) => (
          <article key={a.id} className="rounded border bg-white p-4">
            <p className="en text-base leading-8">
              {a.tokens.map((t: any, i: number) => (
                <span key={i} className="rounded px-0.5 py-px" style={ROLE_STYLE[t.role] ?? {}} title={t.role}>
                  <TappableText text={t.t} />
                </span>
              ))}
            </p>
            <p className="mt-1 text-sm text-gray-600">中文：{a.zh}</p>
            <div className="flex gap-2 mt-2">
              <AudioButton text={a.tokens.map((t: any) => t.t).join(" ")} label="🔊 点读整句" />
            </div>
            <p className="mt-1 text-sm leading-relaxed">{a.note}</p>
            <p className="mt-2 text-[11px] text-gray-400">
              图例：<span className="rounded px-1" style={ROLE_STYLE.subj}>主语</span>{" "}
              <span className="rounded px-1" style={ROLE_STYLE.pred}>谓语</span>{" "}
              <span className="rounded px-1" style={ROLE_STYLE.obj}>宾语</span>{" "}
              <span className="rounded px-1" style={ROLE_STYLE.mod}>修饰</span>{" "}
              <span className="rounded px-1" style={ROLE_STYLE.demoted}>降级（非谓语）</span>
            </p>
          </article>
        ))}
        </div>
      </div>

      <h2 className="text-xl font-bold mt-8">谓语自测 · 4 题找谓语</h2>
      <p className="mt-1 text-sm text-gray-600">每句只有一个谓语（组）。</p>
      <div className="mt-3">
        <PredicateQuiz />
      </div>

      <h2 className="text-xl font-bold mt-8">课程 · 6 层 17 课（先问后讲）</h2>
      <div className="mt-3">
        <LessonList stages={GRAMMAR_STAGES} pillar="grammar" socratic={SOCRATIC} links={LESSON_LINKS} />
      </div>

      <h2 className="text-xl font-bold mt-8">语法点 · 16 项（与复习目录同源）</h2>
      <p className="mt-1 text-sm text-gray-600">也在复习·错题页按艾宾浩斯排期。</p>
      <div className="mt-3 space-y-3">
        {grammarPoints.map((g: any) => (
          <article key={g.key} className="rounded border bg-white p-4">
            <h3 className="font-bold">{g.title}</h3>
            <p className="mt-1 text-sm text-gray-700">先自测：{g.prompt}</p>
            <HiddenDetails label="底层逻辑答案">
              <p className="text-sm whitespace-pre-wrap">{g.answer}</p>
            </HiddenDetails>
          </article>
        ))}
      </div>

      <h2 className="text-xl font-bold mt-8">每日长难句 · 21 句全量</h2>
      <p className="lede mt-2">
        一句话先找一词一谓，再挂修饰。每日长难句：每天 3 句，三句共用一个目标词，语法分析与翻译默认隐藏。
        全量 21 句（7 天 × 3 句），与 <Link href="/sentences" className="underline">长难句页</Link> 同源。
      </p>
      <div className="mt-4 space-y-6">
        {LONG_DAYS.map((d: any) =>
          d.day === todayLongDay ? (
            <section key={d.day}>
              <p className="text-xs font-black tracking-[0.18em] text-[var(--accent)]">今天 · 第 {d.day} 天</p>
              <LongDayHeader day={d.day} date={d.date} theme={d.theme} word={d.word} />
              <div className="space-y-4 mt-3">
                {LONG_SENTENCES_FULL.filter((s: any) => s.day === d.day).map((s: any) => (
                  <article key={`${s.day}-${s.index}`} className="rounded border bg-white p-4">
                    <PlainReader
                      text={s.text}
                      words={[{ w: s.targetWord?.w, pos: s.targetWord?.pos, zh: s.targetWord?.zh, f: s.targetWord?.f }]}
                      cardNote={s.grammar?.backbone}
                    />
                    <div className="flex gap-2 mt-2">
                      <AudioButton text={s.text} label="🔊 点读整句" />
                    </div>
                    <HiddenDetails label="翻译 / 主干 / 拆解 / 追问">
                      <p className="text-sm">翻译：{s.translation}</p>
                      <p className="text-sm mt-1">主干：{s.grammar?.backbone}</p>
                      <ul className="text-sm mt-1 list-disc pl-5 space-y-1">
                        {(s.analysis?.parts ?? []).map((a: string, i: number) => (
                          <li key={i}>{a}</li>
                        ))}
                      </ul>
                      <p className="text-sm mt-1 text-gray-600">追问：{(s.socratic ?? []).join(" / ")}</p>
                    </HiddenDetails>
                  </article>
                ))}
              </div>
            </section>
          ) : (
            <PastFold
              key={d.day}
              title={`第 ${d.day} 天 · ${d.date} · ${d.theme}`}
              headingClassName="font-bold text-lg"
            >
              <LongDayHeader day={d.day} date={d.date} theme={d.theme} word={d.word} />
              <div className="space-y-4 mt-3">
                {LONG_SENTENCES_FULL.filter((s: any) => s.day === d.day).map((s: any) => (
                  <article key={`${s.day}-${s.index}`} className="rounded border bg-white p-4">
                    <PlainReader
                      text={s.text}
                      words={[{ w: s.targetWord?.w, pos: s.targetWord?.pos, zh: s.targetWord?.zh, f: s.targetWord?.f }]}
                      cardNote={s.grammar?.backbone}
                    />
                    <div className="flex gap-2 mt-2">
                      <AudioButton text={s.text} label="🔊 点读整句" />
                    </div>
                    <HiddenDetails label="翻译 / 主干 / 拆解 / 追问">
                      <p className="text-sm">翻译：{s.translation}</p>
                      <p className="text-sm mt-1">主干：{s.grammar?.backbone}</p>
                      <ul className="text-sm mt-1 list-disc pl-5 space-y-1">
                        {(s.analysis?.parts ?? []).map((a: string, i: number) => (
                          <li key={i}>{a}</li>
                        ))}
                      </ul>
                      <p className="text-sm mt-1 text-gray-600">追问：{(s.socratic ?? []).join(" / ")}</p>
                    </HiddenDetails>
                  </article>
                ))}
              </div>
            </PastFold>
          )
        )}
      </div>
      <FeynmanBox refKey="grammar" label="语法篇" pillar="grammar" />
    </div>
  );
}
