// Daily 07:30 pipeline — Vercel Cron entry point.
// GET /api/cron/daily (cron "30 23 * * *" UTC = 07:30 Asia/Shanghai)
// Auth: Authorization: Bearer CRON_SECRET, or ?key=CRON_SECRET.
// Optional ?date=YYYY-MM-DD (default: today in Asia/Shanghai) and
// ?dry=1 (generate + validate only, no audio synthesis, no writes).
//
// Flow: generate (LLM if keyed, else pool, dedup-checked) → per-sentence
// Edge TTS → Storage upload → acceptance (fields + dedup re-check +
// audio; one silent re-synthesis per bad sentence) → publish only the
// items that pass (daily_content + content_history) → daily_jobs log.
// Seven kinds since 2026-12-02: ramp / daily3 / long / writing (as before)
// + nonfic (daily original finance/business essay) + bookrec-story
// (daily BL novel pick) + bookrec-nonfic (daily non-fiction writing
// book pick; no audio — field + dedup acceptance only).
// Plus an interest-chapter record (date-computed chapter, no text
// generated, no audio, no content_history — see lib/interest-daily).
// Silent on success: no notification anywhere. A failed kind is simply
// not published and the previous issue stays displayed.
// Never throws a 500 without a daily_jobs row (unless the DB itself
// is unreachable, in which case the error is returned as JSON).

import { NextResponse, type NextRequest } from "next/server";
import { getServiceClient, shanghaiDate } from "../../../../lib/daily-gen/supabase-server";
import { generateDay, itemSentences, itemTitle, itemToCandidate, loadUsedSets, KINDS, type Kind } from "../../../../lib/daily-gen/generate";
import { ensureItemAudio, AUDIO_VOICE } from "../../../../lib/daily-gen/audio";
import { attachAudio, verifyItem, verifyItemFieldsOnly } from "../../../../lib/daily-gen/verify";
import { dedupCheckScoped, emptyUsed, emptyWordHistory, markUsed, sentenceFingerprint } from "../../../../lib/daily-gen/dedup";
import type { GeneratedItem } from "../../../../lib/daily-gen/types";
import { ao3ChapterTitle, ao3ChapterUrl, interestScheduleFor } from "../../../../lib/interest-daily";
import { AO3_WORKS } from "../../../../lib/content";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

function authed(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const bearer = req.headers.get("authorization") ?? "";
  const key = req.nextUrl.searchParams.get("key") ?? "";
  return bearer === `Bearer ${secret}` || key === secret;
}

function itemLevel(item: GeneratedItem): string | null {
  if (item.kind === "ramp") return item.levelLabel;
  if (item.kind === "daily3") return item.level;
  if (item.kind === "long") return null;
  return item.level;
}

export async function GET(req: NextRequest) {
  if (!process.env.CRON_SECRET) {
    return NextResponse.json(
      { ok: false, error: "CRON_SECRET is not configured on the server. Set it in Vercel env vars (see README)." },
      { status: 503 }
    );
  }
  if (!authed(req)) {
    return NextResponse.json({ ok: false, error: "unauthorized: pass Authorization: Bearer CRON_SECRET or ?key=CRON_SECRET" }, { status: 401 });
  }
  const dateStr = req.nextUrl.searchParams.get("date") ?? shanghaiDate();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return NextResponse.json({ ok: false, error: `bad ?date=: ${dateStr} (want YYYY-MM-DD)` }, { status: 400 });
  }
  const dry = req.nextUrl.searchParams.get("dry") === "1";
  const client = getServiceClient();
  if (!client) {
    return NextResponse.json(
      { ok: false, error: "Supabase service client unavailable: NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY missing." },
      { status: 503 }
    );
  }

  const startedAt = new Date().toISOString();
  const detail: Record<string, unknown> = { date: dateStr, dry, startedAt, rotation: null, attempts: {}, published: [], failed: [] };

  try {
    const { usedAll, wordHist, dbRows, sources } = await loadUsedSets(client);
    detail.dbHistoryRows = dbRows;
    detail.staticSources = sources;

    const gen = await generateDay(dateStr, usedAll, wordHist);
    detail.rotation = gen.rotation;
    detail.attempts = gen.attempts;
    (detail.failed as string[]).push(...gen.failures);

    // Verification base: fresh history + items published earlier in THIS
    // run only. (generateDay already marked picked items used, so
    // re-using its sets would flag every item against itself.)
    const { usedAll: verifyAll, wordHist: verifyWords } = await loadUsedSets(client);
    const publishedThisRun = emptyUsed();

    for (const kind of KINDS) {
      const item = gen.items[kind];
      if (!item) continue;
      const sentences = itemSentences(item);
      if (dry) {
        const dup = dedupCheckScoped(itemToCandidate(item), kind, verifyAll, verifyWords);
        if (dup) (detail.failed as string[]).push(`${kind}: dry-run dedup: ${dup}`);
        else (detail.published as string[]).push(`${kind}: ${itemTitle(item)} (dry run — not written)`);
        continue;
      }
      // bookrec-story / bookrec-nonfic have no spoken text: field +
      // dedup acceptance only, no audio synthesis, no audio gate
      // (see verifyItemFieldsOnly). Everything else goes through the
      // full audio acceptance.
      if (kind === "bookrec-story" || kind === "bookrec-nonfic") {
        const crossDup = dedupCheckScoped(itemToCandidate(item), kind, publishedThisRun, emptyWordHistory());
        if (crossDup) {
          (detail.failed as string[]).push(`${kind}: dedup vs earlier item today: ${crossDup}`);
          continue;
        }
        const fields = await verifyItemFieldsOnly(kind, item, verifyAll, verifyWords);
        if (!fields.ok) {
          (detail.failed as string[]).push(...fields.errors.map((e) => `${kind}: ${e}`));
          continue;
        }
        const cand = itemToCandidate(item);
        const { error: upErr } = await client.from("daily_content").upsert(
          {
            date: dateStr,
            kind,
            level: itemLevel(item),
            title: itemTitle(item),
            payload: item,
            audio: {},
            used_topics: [cand.theme],
            used_words: cand.targetWords,
            status: "published",
          },
          { onConflict: "date,kind" }
        );
        if (upErr) {
          (detail.failed as string[]).push(`${kind}: daily_content write failed: ${upErr.message}`);
          continue;
        }
        const { error: histErr } = await client.from("content_history").upsert(
          sentences.map((s) => ({ kind, fingerprint: sentenceFingerprint(s), theme: cand.theme, words: cand.targetWords, date: dateStr })),
          { onConflict: "fingerprint", ignoreDuplicates: true }
        );
        if (histErr) {
          (detail.failed as string[]).push(`${kind}: content_history write failed: ${histErr.message}`);
          continue;
        }
        markUsed(cand, publishedThisRun);
        (detail.published as string[]).push(`${kind}: ${itemTitle(item)} (no audio — book recommendation)`);
        continue;
      }
      const firstPass = await ensureItemAudio(client, dateStr, kind, sentences);
      // Dedup vs items already published earlier in THIS run: theme +
      // sentence fingerprint only — target words may repeat across
      // kinds within the same day (see dedup.ts), so the word history
      // passed here is deliberately empty.
      const crossDup = dedupCheckScoped(itemToCandidate(item), kind, publishedThisRun, emptyWordHistory());
      if (crossDup) {
        (detail.failed as string[]).push(`${kind}: dedup vs earlier item today: ${crossDup}`);
        continue;
      }
      const check = await verifyItem(client, dateStr, kind, item, firstPass, verifyAll, verifyWords);
      if (!check.ok) {
        (detail.failed as string[]).push(...check.errors.map((e) => `${kind}: ${e}`));
        continue;
      }
      const withAudio = attachAudio(item, check.audioUrls);
      const cand = itemToCandidate(item);
      const { error: upErr } = await client.from("daily_content").upsert(
        {
          date: dateStr,
          kind,
          level: itemLevel(item),
          title: itemTitle(item),
          payload: withAudio,
          audio: { urls: check.audioUrls, voice: AUDIO_VOICE, retried: check.audio.filter((a) => a.retried).length },
          used_topics: [cand.theme],
          used_words: cand.targetWords,
          status: "published",
        },
        { onConflict: "date,kind" }
      );
      if (upErr) {
        (detail.failed as string[]).push(`${kind}: daily_content write failed: ${upErr.message}`);
        continue;
      }
      const histRows = sentences.map((s) => ({
        kind,
        fingerprint: sentenceFingerprint(s),
        theme: cand.theme,
        words: cand.targetWords,
        date: dateStr,
      }));
      const { error: histErr } = await client
        .from("content_history")
        .upsert(histRows, { onConflict: "fingerprint", ignoreDuplicates: true });
      if (histErr) {
        (detail.failed as string[]).push(`${kind}: content_history write failed: ${histErr.message}`);
        continue;
      }
      markUsed(cand, publishedThisRun);
      (detail.published as string[]).push(`${kind}: ${itemTitle(item)} (${sentences.length} sentences, audio ${check.audio.filter((a) => a.ok).length}/${sentences.length} ok)`);
    }

    // 兴趣阅读每日一章：只记发布记录，不生成文本。
    // 章节推进是按日期算出来的（lib/interest-daily：2026-12-01 起每天
    // 一章，三本共 201 天），站内没有第 2 章起的节选文本；章节标题与
    // 直达链接已于 2026-12-07 核实（lib/content/ao3-chapters.json），这里不写
    // content_history、不合成音频，只把当天的 {workId, chapter} 写进
    // daily_content 供核对；页面本身按日期算当天章节，管线没跑过也能显示。
    // 本步失败只记进 detail.interest，不计入七种的 ok/partial 判定，
    // 不影响其余七种的发布。
    // 前置条件：线上库 daily_content 的 kind 约束须先加上 'interest'
    //（见 supabase/schema.sql 的迁移注释）；未加之前本步会写失败，
    // 页面按日期兜底，阅读不受影响。
    try {
      const sched = interestScheduleFor(
        dateStr,
        AO3_WORKS.map((w: any) => ({ id: w.id, title: w.title, chapterCount: w.chapterCount, workUrl: w.workUrl }))
      );
      if (!sched.current) {
        detail.interest = { ok: true, date: dateStr, done: sched.done, note: sched.done ? "三本都读完了" : "排期未开始" };
      } else {
        const c = sched.current;
        const payload = {
          workId: c.work.id,
          workTitle: c.work.title,
          chapter: c.chapter,
          chapterTitle: ao3ChapterTitle(c.work.id, c.chapter),
          chapterUrl: ao3ChapterUrl(c.work, c.chapter),
          totalChapters: c.totalChapters,
          startsOn: c.startsOn,
          endsOn: c.endsOn,
          queueDay: sched.dayIndex + 1,
          totalDays: sched.totalDays,
          note: "章节标题已核实，chapterUrl 直达当日具体章节；站内只放第 1 章开头节选，本章全文在 AO3。",
        };
        if (dry) {
          detail.interest = { ok: true, date: dateStr, dry: true, ...payload, note: `${payload.note}（dry run — not written）` };
        } else {
          const { error: intErr } = await client.from("daily_content").upsert(
            {
              date: dateStr,
              kind: "interest",
              level: null,
              title: `兴趣阅读 · ${c.work.title} 第 ${c.chapter} / ${c.totalChapters} 章`,
              payload,
              audio: {},
              used_topics: [],
              used_words: [],
              status: "published",
            },
            { onConflict: "date,kind" }
          );
          if (intErr) {
            detail.interest = { ok: false, date: dateStr, ...payload, error: intErr.message };
          } else {
            detail.interest = { ok: true, date: dateStr, ...payload };
          }
        }
      }
    } catch (e: any) {
      detail.interest = { ok: false, date: dateStr, error: e?.message ?? String(e) };
    }

    const published = detail.published as string[];
    const failed = detail.failed as string[];
    const status = failed.length === 0 && published.length === KINDS.length ? "ok" : published.length > 0 ? "partial" : "failed";
    detail.status = status;
    detail.finishedAt = new Date().toISOString();
    if (!dry) {
      const { error: jobErr } = await client.from("daily_jobs").insert({ date: dateStr, status, detail });
      if (jobErr) {
        return NextResponse.json({ ok: false, error: `job finished (${status}) but daily_jobs write failed: ${jobErr.message}`, detail }, { status: 500 });
      }
    }
    return NextResponse.json(
      { ok: status !== "failed", status, date: dateStr, dry, published, failed, interest: detail.interest },
      { status: status === "failed" ? 500 : 200 }
    );
  } catch (e: any) {
    detail.error = e?.message ?? String(e);
    detail.finishedAt = new Date().toISOString();
    if (!dry) {
      try {
        await client.from("daily_jobs").insert({ date: dateStr, status: "failed", detail });
      } catch { /* DB unreachable — nothing else to do */ }
    }
    return NextResponse.json({ ok: false, error: detail.error, detail }, { status: 500 });
  }
}
