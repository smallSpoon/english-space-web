// 兴趣阅读 · 每日新内容：非虚构和商业写作 + 书单推荐（new 2026-12-02）。
//
// 每天 07:30 管线新出一篇非虚构（kind nonfic）与两本书
// （kind bookrec-story 一本 BL 小说 + kind bookrec-nonfic 一本
// 非虚构写作），这里只展示管线已发布的内容，从 /api/daily/today
// 与 /api/daily/archive 读：
//  - 今天：首屏默认展开，放在两个静态模块之前；
//  - 往期：默认折叠（PastFold），复习/超前学习时自己点“展开 ↓”才
//    拉取、才显示；刷新后仍默认折叠。
// 管线没跑过、或线上库迁移未做导致当天无内容时，如实写“尚未发布”，
// 绝不拿静态材料冒充当天内容，也不编造文章、书名与链接。
// 渲染复用静态非虚构/书单同一套组件（PlainReader / AudioButton /
// HiddenDetails），字段与静态材料一致。

"use client";

import { useEffect, useState } from "react";
import { HiddenDetails, PlainReader } from "./reader";
import AudioButton from "./AudioButton";
import PastFold from "./PastFold";
import { splitSentences } from "../lib/text";

type DailyItem = { kind: string; level: string | null; title: string; payload: any; audio: any };

function wordCountOfParagraphs(paragraphs: string[]): number {
  return (paragraphs ?? []).join(" ").split(/\s+/).filter(Boolean).length;
}

function subtypeLabel(p: any): string {
  return p?.subtype === "business" ? "商业写作范文" : "非虚构 · 理财";
}

/* 今日非虚构全文：与静态非虚构同一套渲染（段落点词 + 段落翻译 +
   全文朗读 + 概念/语法/自测折叠）。sentenceAudio 按段落切分后传给
   PlainReader，有内置录音就播内置录音，没有就退回设备语音。 */
function NonficArticle({ p, date }: { p: any; date?: string }) {
  const words = (p.words ?? []).map((w: any) => ({ w: w.w, pos: w.pos, zh: w.zh, f: w.f, colloc: w.colloc }));
  const fullZh: string[] = p.fullZh ?? [];
  // sentenceAudio 与 itemSentences（段落按句切分）一一对应，按段落切分。
  const audio: (string | null)[] = p.sentenceAudio ?? [];
  let offset = 0;
  const perParaAudio = (p.paragraphs ?? []).map((para: string) => {
    const n = splitSentences(para).length;
    const slice = audio.slice(offset, offset + n);
    offset += n;
    return slice;
  });
  return (
    <article className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="rounded-full bg-[var(--gold-soft)] px-2.5 py-0.5 text-[11px] font-black text-[var(--gold)]">{subtypeLabel(p)}</span>
        <span className="rounded-full bg-[var(--surface2)] px-2.5 py-0.5 text-[11px] font-black">难度 {p.level}</span>
        <span className="rounded-full bg-[var(--surface2)] px-2.5 py-0.5 text-[11px] font-black">约 {wordCountOfParagraphs(p.paragraphs)} 词</span>
        {date && <span className="rounded-full bg-[var(--surface2)] px-2.5 py-0.5 text-[11px] font-black">{date}</span>}
      </div>
      <h4 className="en font-serif-d mt-2 text-lg font-black leading-snug">{p.title}</h4>
      <p className="mt-0.5 text-xs text-[var(--dim)]">{p.titleZh}</p>
      <div className="mt-2 rounded-lg bg-[var(--gold-soft)] p-3">
        <p className="text-xs font-black tracking-wide text-[var(--gold)]">导读</p>
        <p className="mt-1 text-[13px] leading-relaxed">{p.intro}</p>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-[var(--dim)]">来源：{p.sourceName ?? "每日生成原创短文"} · {p.sourceDate ?? ""}</p>
      {p.gist && <p className="mt-2 text-[13px] leading-relaxed text-[var(--dim)]">{p.gist}</p>}
      <div className="mt-3 space-y-2.5">
        {(p.paragraphs ?? []).map((para: string, i: number) => (
          <PlainReader
            key={i}
            text={para}
            words={words}
            cardNote={fullZh[i] ? `本段翻译：${fullZh[i]}` : undefined}
            sentenceAudio={perParaAudio[i]}
          />
        ))}
      </div>
      <div className="mt-3">
        <AudioButton text={(p.paragraphs ?? []).join(" ")} label="🔊 全文朗读" />
      </div>
      <HiddenDetails label="全文翻译">
        {(fullZh ?? []).map((z: string, i: number) => (
          <p key={i} className="mt-1 text-[13px] leading-relaxed">{z}</p>
        ))}
      </HiddenDetails>
      {p.concepts && (
        <HiddenDetails label="概念讲解">
          <ul className="list-disc pl-5 space-y-1 text-[13px] leading-relaxed text-[var(--dim)]">
            {p.concepts.map((c: any, i: number) => (
              <li key={i}>{typeof c === "string" ? c : `${c.term ?? ""}：${c.plain ?? ""}`}</li>
            ))}
          </ul>
        </HiddenDetails>
      )}
      {p.grammar && (
        <HiddenDetails label="语法解析">
          <ul className="list-disc pl-5 space-y-1 text-[13px] leading-relaxed text-[var(--dim)]">
            {p.grammar.map((g: string, i: number) => (
              <li key={i}>{g}</li>
            ))}
          </ul>
        </HiddenDetails>
      )}
      {p.quiz && (
        <HiddenDetails label="理解自测">
          {p.quiz.map((q: any, i: number) => (
            <div key={i} className="mt-1 text-sm">
              <p>{i + 1}. {q.q}</p>
              <p className="text-[var(--dim)]">{(q.options ?? []).join(" / ")}</p>
              <details className="mt-1">
                <summary className="min-h-0 cursor-pointer text-xs font-bold text-[var(--dim)] underline decoration-dotted underline-offset-4">答案</summary>
                <p className="mt-1">{q.options?.[q.answer]}{q.explain ? ` —— ${q.explain}` : ""}</p>
              </details>
            </div>
          ))}
        </HiddenDetails>
      )}
      <p className="mt-2 text-xs text-gray-400">{p.sourceNote ?? ""}</p>
    </article>
  );
}

/* 书单推荐卡片：与静态书单同一套字段与样式（只给合法入口）。 */
function BookCard({ p, date }: { p: any; date?: string }) {
  return (
    <article className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-black ${p.cat === "story" ? "bg-[var(--accent-soft)] text-[var(--accent)]" : "bg-[var(--gold-soft)] text-[var(--gold)]"}`}>{p.cat === "story" ? "故事类" : "非虚构 · 理财"}</span>
        <span className="rounded-full bg-[var(--surface2)] px-2.5 py-0.5 text-[11px] font-black">难度 {p.level}（本空间估计）</span>
        <span className="rounded-full bg-[var(--surface2)] px-2.5 py-0.5 text-[11px] font-black">{p.rights}</span>
        {date && <span className="rounded-full bg-[var(--surface2)] px-2.5 py-0.5 text-[11px] font-black">{date}</span>}
      </div>
      <p className="en font-serif-d mt-2 text-base font-bold leading-snug">{p.title}</p>
      <p className="mt-0.5 text-xs text-[var(--dim)]">作者：{p.author} · 出版社：{p.publisher} · 出版年份：{p.year}</p>
      <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--dim)]">{p.intro}</p>
      <p className="mt-1 text-xs leading-relaxed text-[var(--dim)]">读法建议：{p.tip}</p>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {(p.links ?? []).map((l: any, j: number) => (
          <a key={j} href={l.url} target="_blank" rel="noreferrer" className="font-bold text-[var(--accent)] underline">
            {l.label} →
          </a>
        ))}
      </p>
      {p.authorNote && <p className="mt-1 text-xs text-[var(--dim)]">{p.authorNote}</p>}
      <p className="mt-2 text-xs text-gray-400">{p.sourceName ?? ""} · {p.sourceDate ?? ""} · {p.sourceNote ?? ""}</p>
    </article>
  );
}

type PastEntry = { date: string; nonfic?: any; bookStory?: any; bookNonfic?: any };

export default function InterestDailyExtras() {
  const [today, setToday] = useState<{ status: "loading" | "ready" | "empty"; date?: string; nonfic?: DailyItem; bookStory?: DailyItem; bookNonfic?: DailyItem; note?: string }>({ status: "loading" });
  const [past, setPast] = useState<{ status: "idle" | "loading" | "ready" | "empty"; entries: PastEntry[]; note?: string }>({ status: "idle", entries: [] });

  useEffect(() => {
    let cancelled = false;
    fetch("/api/daily/today")
      .then((r) => r.json())
      .then((j) => {
        if (cancelled) return;
        if (!j.available) {
          setToday({ status: "empty", note: j.note ?? "今日生成尚未发布。" });
          return;
        }
        const items: DailyItem[] = j.items ?? [];
        setToday({
          status: "ready",
          date: j.date,
          nonfic: items.find((i) => i.kind === "nonfic"),
          bookStory: items.find((i) => i.kind === "bookrec-story"),
          bookNonfic: items.find((i) => i.kind === "bookrec-nonfic"),
          note: !items.some((i) => i.kind === "nonfic" || i.kind === "bookrec-story" || i.kind === "bookrec-nonfic") ? "今天这期里还没有非虚构与书单推荐（定时生成未出这三类，或线上库迁移未做）。" : undefined,
        });
      })
      .catch(() => {
        if (!cancelled) setToday({ status: "empty", note: "今日生成接口暂时不可用（Supabase 未配置或网络问题）。" });
      });
    return () => { cancelled = true; };
  }, []);

  // 往期只在用户点开折叠后才拉取：先拿 archive 的日期列表（只含
  // 有 nonfic/bookrec-story/bookrec-nonfic 的日期），再按日期逐个取当期内容；最近 30 期。
  const loadPast = () => {
    if (past.status !== "idle") return;
    setPast({ status: "loading", entries: [] });
    fetch("/api/daily/archive")
      .then((r) => r.json())
      .then(async (j) => {
        if (!j.available) {
          setPast({ status: "empty", entries: [], note: j.note ?? "往期接口暂时不可用。" });
          return;
        }
        const dates: { date: string; extraKinds: string[] }[] = (j.dates ?? []).filter((d: any) => (d.extraKinds ?? []).some((k: string) => k === "nonfic" || k === "bookrec-story" || k === "bookrec-nonfic"));
        const mine = dates.filter((d) => d.date !== today.date).slice(0, 30);
        if (mine.length === 0) {
          setPast({ status: "empty", entries: [], note: "暂无往期非虚构与书单推荐——从每日管线开始出这两类那天起，这里才会按日期留下来。" });
          return;
        }
        const entries: PastEntry[] = [];
        for (const d of mine) {
          try {
            const r = await fetch(`/api/daily/today?date=${d.date}`);
            const jj = await r.json();
            if (!jj.available) continue;
            const items: DailyItem[] = jj.items ?? [];
            const nonfic = items.find((i) => i.kind === "nonfic");
            const bookStory = items.find((i) => i.kind === "bookrec-story");
            const bookNonfic = items.find((i) => i.kind === "bookrec-nonfic");
            if (nonfic || bookStory || bookNonfic) entries.push({ date: d.date, nonfic: nonfic?.payload, bookStory: bookStory?.payload, bookNonfic: bookNonfic?.payload });
          } catch { /* 单日拉取失败就跳过，不拦住其他日期 */ }
        }
        setPast({ status: entries.length ? "ready" : "empty", entries, note: entries.length ? undefined : "往期内容拉取失败，稍后再试。" });
      })
      .catch(() => setPast({ status: "empty", entries: [], note: "往期接口暂时不可用。" }));
  };

  // 往期内容在 PastFold 展开、子组件首次挂载时才拉取（PastFold
  // 只在展开时渲染 children，所以挂载即等于用户点开了折叠）。
  function PastContent() {
    useEffect(() => {
      loadPast();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    return (
      <>
        {past.status === "idle" && <p className="text-[13px] leading-relaxed text-[var(--dim)]">往期内容加载中…</p>}
        {past.status === "loading" && <p className="text-[13px] leading-relaxed text-[var(--dim)]">往期内容加载中…</p>}
        {past.status === "empty" && <p className="text-[13px] leading-relaxed text-[var(--dim)]">{past.note ?? "暂无往期内容。"}</p>}
        {past.status === "ready" && (
          <div className="space-y-6">
            {past.entries.map((e) => (
              <div key={e.date} className="space-y-3">
                <p className="text-xs font-black tracking-wide text-[var(--dim)]">{e.date}</p>
                {e.nonfic && <NonficArticle p={e.nonfic} date={e.date} />}
                {e.bookStory && <BookCard p={e.bookStory} date={e.date} />}
                {e.bookNonfic && <BookCard p={e.bookNonfic} date={e.date} />}
              </div>
            ))}
          </div>
        )}
      </>
    );
  }

  return (
    <div className="space-y-8">
      <section>
        <h3 className="font-serif-d mt-8 text-lg font-black">今日非虚构 · 每日新篇</h3>
        <p className="mt-0.5 text-[13px] leading-relaxed text-[var(--dim)]">每天 07:30 定时生成一篇新的非虚构短文或商业写作范文（原创，非转载）。</p>
        <div className="mt-3">
          {today.status === "loading" && <p className="text-xs text-[var(--dim)]">今日非虚构加载中…</p>}
          {today.status === "empty" && (
            <p className="text-[13px] leading-relaxed text-[var(--dim)]">今日非虚构尚未发布{today.note ? `（${today.note}）` : ""}先看下面原有的非虚构材料。</p>
          )}
          {today.status === "ready" && !today.nonfic && (
            <p className="text-[13px] leading-relaxed text-[var(--dim)]">{today.note ?? "今天这期里还没有非虚构。"}先看下面原有的非虚构材料。</p>
          )}
          {today.status === "ready" && today.nonfic && <NonficArticle p={today.nonfic.payload} date={today.date} />}
        </div>
      </section>

      <section>
        <h3 className="font-serif-d mt-8 text-lg font-black">今日书单推荐 · 每日两本</h3>
        <p className="mt-0.5 text-[13px] leading-relaxed text-[var(--dim)]">每天 07:30 定时推荐两本真实出版的书：一本 BL 小说 + 一本非虚构写作（作者、出版社、年份均已核实，只给合法购买/借阅入口）。</p>
        <div className="mt-3 space-y-3">
          {today.status === "loading" && <p className="text-xs text-[var(--dim)]">今日书单推荐加载中…</p>}
          {today.status === "empty" && (
            <p className="text-[13px] leading-relaxed text-[var(--dim)]">今日书单推荐尚未发布{today.note ? `（${today.note}）` : ""}先看下面原有的书单。</p>
          )}
          {today.status === "ready" && !today.bookStory && !today.bookNonfic && (
            <p className="text-[13px] leading-relaxed text-[var(--dim)]">{today.note ?? "今天这期里还没有书单推荐。"}先看下面原有的书单。</p>
          )}
          {today.status === "ready" && today.bookStory && (
            <div>
              <p className="mb-2 text-xs font-black tracking-wide text-[var(--gold)]">今日 BL 小说</p>
              <BookCard p={today.bookStory.payload} date={today.date} />
            </div>
          )}
          {today.status === "ready" && today.bookNonfic && (
            <div>
              <p className="mb-2 text-xs font-black tracking-wide text-[var(--gold)]">今日非虚构写作</p>
              <BookCard p={today.bookNonfic.payload} date={today.date} />
            </div>
          )}
        </div>
      </section>

      <div>
        <PastFold
          title="往期非虚构与书单推荐 · 留痕回顾"
          note="以前每天的非虚构与书单推荐按日期留在这里，能翻回去复习；复习或超前学习时自己点“展开 ↓”才看，默认不展开。"
          headingClassName="font-serif-d text-lg font-black"
        >
          <PastContent />
        </PastFold>
      </div>
    </div>
  );
}
