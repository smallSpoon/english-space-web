// 兴趣阅读当日章节内容（原版页面结构里唯一的新增件）。
// 页面按原版恢复：布局、导读、打卡、按钮文案都不变；这里只负责
// 把内容区换成当天那一章（今天《Slow Show》第 6 章就放第 6 章，
// 不再拿第 1 章节选冒充当天内容）。
// 正文由 /api/interest-chapter 按排期返回今天那一章，段落用站内
// PlainReader 渲染（点词弹词卡，与其他阅读页同一套）。
// 抓不到（AO3 机器人拦截）或还在加载时，原样渲染调用方传入的
// fallback——即原版那段文字，页面看起来与原版一模一样，不新增
// 提示框、不编造正文。
"use client";

import { useEffect, useState, type ReactNode } from "react";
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
  fallback,
}: {
  chapter: number;
  words: FocusWord[];
  /** 原版内容区（第 1 章节选 / 第 2 章起的原版说明），抓不到当天正文时原样显示。 */
  fallback: ReactNode;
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

  // 还没抓到 / 抓不到 / 返回的不是今天这一章：原版原样，不冒充。
  if (failed || !data?.found || !data.paragraphs?.length || data.chapter !== chapter) {
    return <>{fallback}</>;
  }

  return (
    <div className="mt-3">
      <p className="text-xs font-black tracking-wide text-[var(--dim)]">
        英文原文（AO3 原文 · 不是翻译）· 第 {data.chapter} 章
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
    </div>
  );
}
