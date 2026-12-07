// 兴趣阅读当日章节正文（站内读，只放当天一章）。
// 正文由 /api/interest-chapter 按排期返回今天那一章
// （2026-12-07《Slow Show》第 6 章，明天自动第 7 章），
// 段落用站内 PlainReader 渲染：点词弹词卡、点句末小点看句子卡，
// 与其他阅读页同一套。抓不到时如实提示并保留 AO3 原文来源链接。
"use client";

import { useEffect, useState } from "react";
import {
  PlainReader,
  WordCardSheet,
  MinimalWordTip,
  useWordTap,
  type FocusWord,
} from "./reader";

type ChapterPayload = {
  found: boolean;
  date: string;
  workTitle?: string;
  author?: string;
  chapter?: number;
  totalChapters?: number;
  chapterTitle?: string;
  sourceUrl?: string;
  paragraphs?: string[];
  wordCount?: number;
  reason?: string;
};

export default function InterestChapterText({
  chapter,
  words,
}: {
  chapter: number;
  words: FocusWord[];
}) {
  const [data, setData] = useState<ChapterPayload | null>(null);
  const [failed, setFailed] = useState(false);
  const tap = useWordTap(words);

  useEffect(() => {
    let alive = true;
    fetch("/api/interest-chapter")
      .then((r) => r.json())
      .then((j) => {
        if (alive) setData(j);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  if (!data && !failed) {
    return (
      <p className="mt-3 text-[13px] leading-relaxed text-[var(--dim)]">
        正在把今天第 {chapter} 章正文抓到站内…
      </p>
    );
  }

  if (failed || !data?.found || !data.paragraphs?.length) {
    return (
      <div className="mt-3 rounded-lg bg-[var(--gold-soft)] p-3">
        <p className="text-[13px] leading-relaxed">
          今天第 {chapter} 章正文暂时没抓到站内（AO3 对服务器请求有机器人拦截）。
          正文没有编造，先从 AO3 原文读本章，抓取恢复后这里会自动显示。
        </p>
        {data?.sourceUrl && (
          <a
            href={data.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-block rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-black text-white"
          >
            去 AO3 读第 {chapter} 章 ↗
          </a>
        )}
      </div>
    );
  }

  return (
    <div className="mt-3">
      <p className="text-xs font-black tracking-wide text-[var(--dim)]">
        今日第 {data.chapter} 章正文 · 站内读
        {data.wordCount ? ` · 约 ${data.wordCount.toLocaleString()} 词` : ""}
      </p>
      {data.chapterTitle && (
        <h5 className="en font-serif-d mt-1 text-base font-black leading-snug">
          {data.chapterTitle}
        </h5>
      )}
      <p className="mt-1 text-xs leading-relaxed text-[var(--dim)]">
        作者 {data.author} · 原文由作者本人在 AO3 免费发布
        {data.sourceUrl && (
          <>
            {" · "}
            <a href={data.sourceUrl} target="_blank" rel="noreferrer" className="font-bold text-[var(--accent)] underline">
              AO3 原文来源 ↗
            </a>
          </>
        )}
      </p>
      <div className="mt-3 space-y-3">
        {data.paragraphs.map((para, i) =>
          para === "***" || para === "—" ? (
            <p key={i} className="py-1 text-center text-sm tracking-[0.5em] text-[var(--dim)]" aria-hidden="true">
              ***
            </p>
          ) : (
            <PlainReader key={i} text={para} words={words} tap={tap} showWordPanel={false} />
          )
        )}
      </div>
      <WordCardSheet active={tap.activeWord} anchor={tap.anchor} onClose={() => tap.handleSelect(null)} />
      <MinimalWordTip tip={tap.minimalTip} anchor={tap.anchor} onClose={() => tap.handleSelect(null)} />
      <p className="mt-4 text-xs leading-relaxed text-[var(--dim)]">
        本页只放当天这一章，明天自动换下一章。
        {data.sourceUrl && (
          <>
            {" "}原文出处：
            <a href={data.sourceUrl} target="_blank" rel="noreferrer" className="font-bold text-[var(--accent)] underline">
              AO3 本章页面 ↗
            </a>
          </>
        )}
      </p>
    </div>
  );
}
