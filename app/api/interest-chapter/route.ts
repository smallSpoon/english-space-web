// 兴趣阅读当日章节正文接口。
// GET /api/interest-chapter → 只返回排期里今天那一章的正文
// （2026-12-07 是《Slow Show》第 6 章，明天自动第 7 章）。
// 不接受任意章节参数：整本书/全部章节不从这里出，只出当天一章。
//
// 来源顺序：与当天吻合的静态快照（手动抓取脚本写）→ 服务端
// 抓 AO3 章节页（内存缓存 6 小时）→ 抓不到如实返回 found:false
// 与 AO3 原文链接，不编造正文。

import { NextResponse } from "next/server";
import { AO3_WORKS } from "../../../lib/content";
import {
  ao3Chapter,
  interestScheduleFor,
  shanghaiToday,
} from "../../../lib/interest-daily";
import { fetchAo3ChapterText } from "../../../lib/ao3-chapter-text";
import snapshotRaw from "../../../lib/content/ao3-today-chapter.json";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Snapshot = {
  date: string;
  workId: string;
  chapter: number;
  title: string;
  sourceUrl: string;
  fetchedAt: string;
  paragraphs: string[];
};

const snapshot = snapshotRaw as Snapshot;

// 进程内缓存：同一章 6 小时内只抓一次 AO3，避免反复请求被拦。
const cache = new Map<string, { at: number; payload: Record<string, unknown> }>();
const CACHE_MS = 6 * 60 * 60 * 1000;

export async function GET() {
  const today = shanghaiToday();
  const day = interestScheduleFor(
    today,
    AO3_WORKS.map((w: any) => ({
      id: w.id,
      title: w.title,
      chapterCount: w.chapterCount,
      workUrl: w.workUrl,
    }))
  );
  const cur = day.current;
  if (!cur) {
    return NextResponse.json({ found: false, date: today, reason: "no_chapter_today" });
  }
  const work: any = AO3_WORKS.find((w: any) => w.id === cur.work.id);
  const entry = ao3Chapter(cur.work.id, cur.chapter);
  const sourceUrl = entry?.url ?? work?.workUrl ?? "";
  const base = {
    date: today,
    workId: cur.work.id,
    workTitle: work?.title ?? cur.work.title,
    author: work?.author ?? "",
    chapter: cur.chapter,
    totalChapters: cur.totalChapters,
    chapterTitle: entry?.title ?? "",
    sourceUrl,
  };

  // 1) 静态快照与当天吻合就直接用（手动抓取的兜底通道）。
  if (
    snapshot.date === today &&
    snapshot.workId === cur.work.id &&
    snapshot.chapter === cur.chapter &&
    snapshot.paragraphs.length > 0
  ) {
    const wordCount = snapshot.paragraphs.join(" ").split(/\s+/).filter(Boolean).length;
    return NextResponse.json(
      { found: true, ...base, paragraphs: snapshot.paragraphs, wordCount, via: "snapshot" },
      { headers: { "Cache-Control": "public, max-age=3600, s-maxage=3600" } }
    );
  }

  // 2) 内存缓存。
  const cacheKey = `${today}:${cur.work.id}:${cur.chapter}`;
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.at < CACHE_MS) {
    return NextResponse.json(hit.payload, {
      headers: { "Cache-Control": "public, max-age=3600, s-maxage=3600" },
    });
  }

  // 3) 服务端抓 AO3 当日章节页。
  if (!sourceUrl) {
    return NextResponse.json({ found: false, ...base, reason: "no_source_url" });
  }
  const result = await fetchAo3ChapterText(sourceUrl);
  if (!result.ok) {
    // 抓不到就如实说；短缓存避免每次打开都去撞 AO3 拦截。
    return NextResponse.json(
      { found: false, ...base, reason: result.reason, status: result.status ?? null },
      { headers: { "Cache-Control": "public, max-age=600, s-maxage=600" } }
    );
  }
  const payload = {
    found: true,
    ...base,
    paragraphs: result.text.paragraphs,
    wordCount: result.text.wordCount,
    via: "ao3_fetch",
  };
  cache.set(cacheKey, { at: Date.now(), payload });
  return NextResponse.json(payload, {
    headers: { "Cache-Control": "public, max-age=3600, s-maxage=3600" },
  });
}
