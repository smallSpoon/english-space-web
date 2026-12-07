// 兴趣阅读「今日章节」卡片 + 读完打卡（client）。
// 打卡保存复用站内已有的一套（LessonList 同款）：登录用户写 progress
// 表（key `interest-<workId>-ch<N>`），未登录先存本机 esw-progress，
// 文案如实标“仅本机”。
"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/auth";
import { interestChapterKey, ao3ChapterTitle, ao3ChapterUrl, type InterestDay } from "../lib/interest-daily";

const LOCAL_KEY = "esw-progress";

export default function InterestDaily({
  day,
  work,
}: {
  day: InterestDay;
  work: any;
}) {
  const { user } = useAuth();
  const cur = day.current;
  const [done, setDone] = useState(false);
  const [err, setErr] = useState("");
  const [savedMsg, setSavedMsg] = useState("");

  const key = cur ? interestChapterKey(cur.work.id, cur.chapter) : "";

  const loadDone = useCallback(async () => {
    if (!key) return;
    if (supabase && user) {
      const { data, error } = await supabase
        .from("progress")
        .select("key")
        .eq("user_id", user.id)
        .eq("key", key)
        .eq("done", true);
      if (!error) setDone((data ?? []).length > 0);
      return;
    }
    try {
      const curKeys = JSON.parse(localStorage.getItem(LOCAL_KEY) ?? "[]") as string[];
      setDone(curKeys.includes(key));
    } catch { /* noop */ }
  }, [key, user]);

  useEffect(() => { loadDone(); }, [loadDone]);

  const toggle = async (next: boolean) => {
    if (!key || !cur) return;
    setDone(next);
    setErr("");
    setSavedMsg("");
    if (supabase && user) {
      if (next) {
        const { error } = await supabase.from("progress").upsert(
          { user_id: user.id, key, done: true, pillar: "interest" },
          { onConflict: "user_id,key" }
        );
        if (error) { setErr(`保存进度失败：${error.message}`); setDone(false); }
        else setSavedMsg("已打卡，进度已同步到账号。");
      } else {
        const { error } = await supabase.from("progress").delete().eq("user_id", user.id).eq("key", key);
        if (error) { setErr(`取消进度失败：${error.message}`); setDone(true); }
      }
      return;
    }
    try {
      const curKeys = JSON.parse(localStorage.getItem(LOCAL_KEY) ?? "[]") as string[];
      const nextKeys = next ? [...new Set([...curKeys, key])] : curKeys.filter((k) => k !== key);
      localStorage.setItem(LOCAL_KEY, JSON.stringify(nextKeys));
      if (next) setSavedMsg("已打卡，仅保存在本机（未登录）。登录后可同步到账号。");
    } catch {
      setErr("本机保存失败。");
      setDone(!next);
    }
  };

  if (!cur) {
    return (
      <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
        <p className="text-xs font-black tracking-wide text-[var(--gold)]">今日章节 · 每日一章</p>
        {day.done ? (
          <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
            三本都读完了（最后一本《All the Young Dudes》读完于 2027-06-19）。下一本还没排，先去 AO3 接着读，或等新书单。
          </p>
        ) : (
          <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
            每日一章从 2026-12-01 开始，第一本《In Another Life》。
          </p>
        )}
      </div>
    );
  }

  const queuePct = Math.round(((day.dayIndex + 1) / day.totalDays) * 100);
  const bookPct = Math.round((cur.chapter / cur.totalChapters) * 100);
  const chapterTitle = ao3ChapterTitle(cur.work.id, cur.chapter);
  const chapterUrl = ao3ChapterUrl(work ?? cur.work, cur.chapter);

  return (
    <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
      <p className="text-xs font-black tracking-wide text-[var(--gold)]">今日章节 · 每日一章 · {day.date}</p>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-black text-[var(--accent)]">第 {cur.chapter} / {cur.totalChapters} 章</span>
        <span className="rounded-full bg-[var(--surface2)] px-2.5 py-0.5 text-[11px] font-black">本书进度 {bookPct}%</span>
        <span className="rounded-full bg-[var(--surface2)] px-2.5 py-0.5 text-[11px] font-black">三本共 {day.totalDays} 天 · 已到第 {day.dayIndex + 1} 天（{queuePct}%）</span>
      </div>
      <h4 className="en font-serif-d mt-2 text-lg font-black leading-snug">{work?.title ?? cur.work.title}</h4>
      <p className="mt-1 text-xs leading-relaxed text-[var(--dim)]">
        每天 07:30 推进一章，读完打卡，读完一本自动换下一本。本书 {cur.startsOn} 开始，读完于 {cur.endsOn}。
      </p>
      <div className="mt-2 rounded-lg bg-[var(--gold-soft)] p-3">
        <p className="en text-xs font-black tracking-wide text-[var(--gold)]">
          今日第 {cur.chapter} 章{chapterTitle ? ` · ${chapterTitle}` : ""}
        </p>
        <p className="mt-1 text-[13px] leading-relaxed">
          今天只放第 {cur.chapter} 章正文到站内，下方直接读
          {cur.chapter < cur.totalChapters ? `；明天自动换第 ${cur.chapter + 1} 章` : "；这是本书最后一章"}。
          原文由作者本人在 AO3 免费发布。
        </p>
        <a href="#story" className="mt-2 inline-block rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-black text-white">
          在站内读第 {cur.chapter} 章 ↓
        </a>
        {chapterUrl && (
          <a href={chapterUrl} target="_blank" rel="noreferrer" className="ml-3 text-xs font-bold text-[var(--dim)] underline">
            AO3 原文来源 ↗
          </a>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => toggle(!done)}
          aria-pressed={done}
          className={`rounded-full border px-4 py-2 text-sm font-black ${done ? "border-[var(--gold)] bg-[var(--gold-soft)] text-[var(--gold)]" : "border-[var(--border)] bg-white"}`}
        >
          {done ? "✓ 今日已读" : "读完打卡"}
        </button>
        {savedMsg && <span className="text-xs text-[var(--dim)]">{savedMsg}</span>}
        {err && <span className="text-xs text-[var(--accent)]">{err}</span>}
      </div>
    </div>
  );
}
