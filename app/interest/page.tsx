"use client";

import { useRef } from "react";
import { INTEREST_MATERIALS, AO3_WORKS, INTEREST_BOOKS, MATERIAL_FULL_ZH, AO3_NOTES, SOCRATIC } from "../../lib/content";
import { ArticleReader, PlainReader, HiddenDetails } from "../../components/reader";
import AudioButton from "../../components/AudioButton";
import FeynmanBox from "../../components/FeynmanBox";
import { SourceCredit } from "../../components/SourceCredit";
import InterestDaily from "../../components/InterestDaily";
import InterestChapterText from "../../components/InterestChapterText";
import InterestDailyExtras from "../../components/InterestDailyExtras";
import PastFold from "../../components/PastFold";
import { interestScheduleFor, shanghaiToday, ao3ChapterList, interestAddDays } from "../../lib/interest-daily";
import { useCenterOnOpen } from "../../lib/use-center-on-open";

function wordCountOfSentences(sentences: any[]): number {
  return (sentences ?? [])
    .flatMap((s: any) => s.parts.map((p: any) => p.t))
    .join(" ")
    .split(/\s+/)
    .filter(Boolean).length;
}

function wordCountOfParagraphs(paragraphs: string[]): number {
  return (paragraphs ?? []).join(" ").split(/\s+/).filter(Boolean).length;
}

/* 当日轮换的日期口径：与全站一周循环一致，2026-12-01 为第 1 天。 */
function daysSinceDec1(dateStr: string): number {
  const toDay = (s: string) => {
    const [y, m, d] = s.split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.floor((toDay(dateStr) - toDay("2026-12-01")) / 86400000);
}

/* AO3 作品信息面板：照搬原空间 reading.tsx（dl 两栏、13px、红底白字入口按钮） */
function Ao3Meta({ work }: { work: any }) {
  if (!work) return null;
  return (
    <div className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3">
      <p className="text-xs font-black tracking-wide text-[var(--dim)]">AO3 作品信息（据 AO3 作品页与 Fanlore / AO3Wiki 交叉核对，2026-12-01）</p>
      <dl className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1 text-[13px] leading-relaxed sm:grid-cols-2">
        <div><dt className="inline font-bold">作者：</dt><dd className="inline">{work.author}</dd></div>
        <div><dt className="inline font-bold">评级：</dt><dd className="inline">{work.rating}</dd></div>
        <div><dt className="inline font-bold">状态：</dt><dd className="inline">{work.status} · {work.chapters}</dd></div>
        <div><dt className="inline font-bold">字数：</dt><dd className="inline">{work.totalWords}</dd></div>
        <div><dt className="inline font-bold">原作圈：</dt><dd className="inline">{work.fandom}</dd></div>
        <div><dt className="inline font-bold">配对：</dt><dd className="inline">{work.ship}</dd></div>
        <div className="sm:col-span-2"><dt className="inline font-bold">内容警告：</dt><dd className="inline">{work.warnings}</dd></div>
        <div className="sm:col-span-2"><dt className="inline font-bold">标签：</dt><dd className="inline">{(work.tags ?? []).join(" · ")}</dd></div>
      </dl>
      <a href={work.workUrl} target="_blank" rel="noreferrer" className="mt-3 inline-block rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-black text-white">去 AO3 免费阅读全文 ↗</a>
      <p className="mt-2 text-xs leading-relaxed text-[var(--dim)]">全文由作者本人在 AO3 免费发布；本页只放原文开头节选。</p>
    </div>
  );
}

function SectionHead({ title, note, id }: { title: string; note?: string; id?: string }) {
  return (
    <div id={id} className={id ? "scroll-mt-40 lg:scroll-mt-28" : undefined}>
      <h3 className="font-serif-d mt-8 text-lg font-black">{title}</h3>
      {note && <p className="mt-0.5 text-[13px] leading-relaxed text-[var(--dim)]">{note}</p>}
    </div>
  );
}

/* 章节列表：第 1 章、第 2 章、第 3 章……全部列出（2026-12-07 用户要求补上）。
   每行章号 + 章节标题 + 排期日期 + 状态（已读 / 今日 / 待读，按排期日期算），
   点行去 AO3 该章原文（与原版 AO3 入口一致）。今日那行金底高亮。
   章数多时（188 章）按全站折叠规则：往期、待读默认折叠，只留今日展开；
   还没轮到的书整表折叠。样式只用原版已有的 surface/border/gold/accent 与药丸。 */
function ChapterList({ workId, startsOn, todayStr }: { workId: string; startsOn: string; todayStr: string }) {
  const chapters = ao3ChapterList(workId);
  if (chapters.length === 0) return null;
  const rows = chapters.map((c) => {
    const date = interestAddDays(startsOn, c.chapter - 1);
    const status = date < todayStr ? "已读" : date === todayStr ? "今日" : "待读";
    return { ...c, date, status };
  });
  const row = (r: (typeof rows)[number]) => (
    <a
      key={r.chapter}
      href={r.url}
      target="_blank"
      rel="noreferrer"
      aria-current={r.status === "今日" ? "true" : undefined}
      className={`flex flex-wrap items-center gap-1.5 rounded-lg border px-3 py-2 text-[13px] leading-relaxed ${
        r.status === "今日"
          ? "border-[var(--gold)] bg-[var(--gold-soft)] font-black"
          : "border-[var(--border)] bg-[var(--bg)]"
      }`}
    >
      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-black ${r.status === "今日" ? "bg-[var(--accent)] text-white" : "bg-[var(--surface2)]"}`}>
        第 {r.chapter} 章
      </span>
      <span className="en">{r.title}</span>
      <span className="ml-auto flex items-center gap-1.5">
        <span className="text-xs text-[var(--dim)]">{r.date}</span>
        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-black ${r.status === "今日" ? "bg-[var(--gold-soft)] text-[var(--gold)]" : r.status === "已读" ? "bg-[var(--gold-soft)] text-[var(--gold)]" : "bg-[var(--surface2)]"}`}>
          {r.status}
        </span>
      </span>
    </a>
  );
  const list = (items: typeof rows) => <div className="space-y-1.5">{items.map(row)}</div>;
  if (rows.length <= 20) return <div className="mt-3">{list(rows)}</div>;
  const past = rows.filter((r) => r.status === "已读");
  const today = rows.filter((r) => r.status === "今日");
  const future = rows.filter((r) => r.status === "待读");
  if (today.length === 0) {
    return (
      <div className="mt-3">
        <PastFold title={`章节列表 · 共 ${rows.length} 章`} headingClassName="text-sm font-black">
          {list(rows)}
        </PastFold>
      </div>
    );
  }
  return (
    <div className="mt-3 space-y-3">
      {past.length > 0 && (
        <PastFold title={`往期章节 · 第 ${past[0].chapter}–${past[past.length - 1].chapter} 章`} headingClassName="text-sm font-black">
          {list(past)}
        </PastFold>
      )}
      {list(today)}
      {future.length > 0 && (
        <PastFold title={`待读章节 · 第 ${future[0].chapter}–${future[future.length - 1].chapter} 章`} headingClassName="text-sm font-black">
          {list(future)}
        </PastFold>
      )}
    </div>
  );
}

/* 当天在读的故事卡片。
   showExcerpt 为 true（第 1 章）时放站内已有的开头节选 + 朗读 + 仿写追问；
   为 false（第 2 章起）时不放节选——站内没有第 2 章起的节选文本，
   章节标题也未核实（AO3 章节目录此前抓取返回 HTTP 429），不编造，
   只留导读、作品信息与 AO3 原文入口，阅读请走 AO3。 */
function StoryArticle({ m, work, showExcerpt, chapter }: { m: any; work: any; showExcerpt: boolean; chapter: number }) {
  return (
    <article className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-black text-[var(--accent)]">{m.kind}</span>
        <span className="rounded-full bg-[var(--surface2)] px-2.5 py-0.5 text-[11px] font-black">难度 {m.level}</span>
        <span className="rounded-full bg-[var(--surface2)] px-2.5 py-0.5 text-[11px] font-black">AO3 全文 {work?.totalWords} · 本页节选约 {wordCountOfSentences(m.sentences)} 词</span>
      </div>
      <h4 className="en font-serif-d mt-2 text-lg font-black leading-snug">{m.title}</h4>
      {/* 中文导读（v10 简洁版）：照搬原空间的浅金底导读块，标签 12px 加粗金字、正文 13px */}
      <div className="mt-2 rounded-lg bg-[var(--gold-soft)] p-3">
        <p className="text-xs font-black tracking-wide text-[var(--gold)]">中文导读 · 不剧透结局</p>
        <p className="mt-1 text-[13px] leading-relaxed">{m.intro}</p>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-[var(--dim)]">来源：{m.source}</p>
      <Ao3Meta work={work} />
      {showExcerpt ? (
        <>
          <p className="mt-3 text-xs font-black tracking-wide text-[var(--dim)]">英文原文节选（AO3 原文 · 不是翻译）</p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--dim)]">{m.excerptNote}</p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--dim)]">
            节选 {m.sentences?.length ?? 0} 句 · 全文 {work?.totalWords ?? ""} · 来源：{m.source}
          </p>
          <div className="mt-3">
            <ArticleReader
              sentences={m.sentences ?? []}
              words={(m.words ?? []).map((w: any) => ({ w: w.w, pos: w.pos, zh: w.zh, f: w.f, colloc: w.colloc }))}
              sentenceNotes={AO3_NOTES[m.id]}
              grammar={m.grammar}
              quiz={m.quiz}
            />
          </div>
          <div className="mt-3">
            <AudioButton
              text={(m.sentences ?? []).map((s: any) => s.parts.map((p: any) => p.t).join("")).join(" ")}
              label="🔊 节选朗读"
            />
          </div>
          <HiddenDetails label="仿写 / 追问">
            {m.imitate && <p className="text-[13px] leading-relaxed text-[var(--dim)]">仿写：{m.imitate}</p>}
            {m.inquiry && <p className="mt-1 text-[13px] leading-relaxed text-[var(--dim)]">追问：{m.inquiry}</p>}
            {m.gist && <p className="mt-1 text-[13px] leading-relaxed text-[var(--dim)]">大意：{m.gist}</p>}
            {(SOCRATIC[m.id] ?? []).length > 0 && (
              <div className="mt-2">
                <p className="text-sm font-bold">苏格拉底追问（自己先猜）：</p>
                <ul className="list-disc pl-5 space-y-1 text-sm">
                  {SOCRATIC[m.id].map((q: string, i: number) => (
                    <li key={i}>{q}</li>
                  ))}
                </ul>
              </div>
            )}
          </HiddenDetails>
        </>
      ) : (
        /* 原版结构不变，唯一新增：内容区放当天这一章的正文
           （抓取当天章节，今天第 6 章就放第 6 章，不拿第 1 章
           节选冒充）。抓不到时 fallback 原样显示下面这段原版
           文字，页面与原版一模一样。 */
        <InterestChapterText
          chapter={chapter}
          words={(m.words ?? []).map((w: any) => ({ w: w.w, pos: w.pos, zh: w.zh, f: w.f, colloc: w.colloc }))}
          fallback={
            <p className="mt-3 text-[13px] leading-relaxed text-[var(--dim)]">
              今日是第 {chapter} 章：本章的章节标题与节选尚未核实（AO3 章节目录此前抓取返回 HTTP 429），站内不编造；请点上方「今日章节」卡片里的 AO3 入口读本章全文。
            </p>
          }
        />
      )}
    </article>
  );
}

/* 非虚构/商业写作单篇文章卡片：与原先列表里逐篇渲染的 JSX 一字不动，
   只是抽成组件，好让“今日一篇展开、其余进往期折叠”复用同一份渲染。 */
function NonficArticle({ m, hideTitle = false }: { m: any; hideTitle?: boolean }) {
  const fullZh: string[] = MATERIAL_FULL_ZH[m.id] ?? [];
  return (
    <article className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="rounded-full bg-[var(--gold-soft)] px-2.5 py-0.5 text-[11px] font-black text-[var(--gold)]">{m.kind}</span>
        <span className="rounded-full bg-[var(--surface2)] px-2.5 py-0.5 text-[11px] font-black">难度 {m.level}</span>
        <span className="rounded-full bg-[var(--surface2)] px-2.5 py-0.5 text-[11px] font-black">约 {wordCountOfParagraphs(m.paragraphs)} 词</span>
      </div>
      {!hideTitle && <h4 className="en font-serif-d mt-2 text-lg font-black leading-snug">{m.title}</h4>}
      <div className="mt-2 rounded-lg bg-[var(--gold-soft)] p-3">
        <p className="text-xs font-black tracking-wide text-[var(--gold)]">导读</p>
        <p className="mt-1 text-[13px] leading-relaxed">{m.intro}</p>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-[var(--dim)]">来源：{m.source}</p>
      {m.gist && <p className="mt-2 text-[13px] leading-relaxed text-[var(--dim)]">{m.gist}</p>}
      <div className="mt-3 space-y-2.5">
        {(m.paragraphs ?? []).map((para: string, i: number) => (
          <PlainReader
            key={i}
            text={para}
            words={(m.words ?? []).map((w: any) => ({ w: w.w, pos: w.pos, zh: w.zh, f: w.f, colloc: w.colloc }))}
            cardNote={fullZh[i] ? `本段翻译：${fullZh[i]}` : undefined}
          />
        ))}
      </div>
      <div className="mt-3">
        <AudioButton text={(m.paragraphs ?? []).join(" ")} label="🔊 全文朗读" />
      </div>
      <HiddenDetails label="全文翻译">
        {(fullZh ?? []).map((z: string, i: number) => (
          <p key={i} className="mt-1 text-[13px] leading-relaxed">{z}</p>
        ))}
      </HiddenDetails>
      {m.concepts && (
        <HiddenDetails label="概念讲解">
          <ul className="list-disc pl-5 space-y-1 text-[13px] leading-relaxed text-[var(--dim)]">
            {m.concepts.map((c: any, i: number) => (
              <li key={i}>{typeof c === "string" ? c : `${c.term ?? ""}：${c.explain ?? c.desc ?? ""}`}</li>
            ))}
          </ul>
        </HiddenDetails>
      )}
      {m.grammar && (
        <HiddenDetails label="语法解析">
          <ul className="list-disc pl-5 space-y-1 text-[13px] leading-relaxed text-[var(--dim)]">
            {m.grammar.map((g: string, i: number) => (
              <li key={i}>{g}</li>
            ))}
          </ul>
        </HiddenDetails>
      )}
      {m.quiz && (
        <HiddenDetails label="理解自测">
          {m.quiz.map((q: any, i: number) => (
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
    </article>
  );
}

/* 书单单本卡片：与原先列表里逐本渲染的 JSX 一字不动，只是抽成组件。 */
function BookCard({ b, hideTitle = false }: { b: any; hideTitle?: boolean }) {
  return (
    <article className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-black ${b.cat === "story" ? "bg-[var(--accent-soft)] text-[var(--accent)]" : "bg-[var(--gold-soft)] text-[var(--gold)]"}`}>{b.cat === "story" ? "故事类 · BL" : "非虚构 · 理财"}</span>
        <span className="rounded-full bg-[var(--surface2)] px-2.5 py-0.5 text-[11px] font-black">难度 {b.level}（本空间估计）</span>
        <span className="rounded-full bg-[var(--surface2)] px-2.5 py-0.5 text-[11px] font-black">{b.rights}</span>
      </div>
      {!hideTitle && <p className="en font-serif-d mt-2 text-base font-bold leading-snug">{b.title}</p>}
      <p className="mt-0.5 text-xs text-[var(--dim)]">作者：{b.author} · 出版社：{b.publisher} · 出版年份：{b.year}</p>
      <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--dim)]">{b.intro}</p>
      <p className="mt-1 text-xs leading-relaxed text-[var(--dim)]">读法建议：{b.tip}</p>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {(b.links ?? []).map((l: any, j: number) => (
          <a key={j} href={l.url} target="_blank" rel="noreferrer" className="font-bold text-[var(--accent)] underline">
            {l.label} →
          </a>
        ))}
      </p>
      {b.authorNote && <p className="mt-1 text-xs text-[var(--dim)]">{b.authorNote}</p>}
    </article>
  );
}

export default function InterestPage() {
  const stories = INTEREST_MATERIALS.filter((m: any) => m.cat === "story");
  const nonfic = INTEREST_MATERIALS.filter((m: any) => m.cat !== "story");
  const ao3ById = new Map(AO3_WORKS.map((w: any) => [w.id, w]));

  // 每日一章排期：按当天日期（Asia/Shanghai）算出今天读哪本、第几章。
  const day = interestScheduleFor(
    shanghaiToday(),
    AO3_WORKS.map((w: any) => ({ id: w.id, title: w.title, chapterCount: w.chapterCount, workUrl: w.workUrl }))
  );
  const currentMaterial = day.current ? stories.find((m: any) => m.id === day.current!.work.id) : undefined;
  const currentWork = day.current ? ao3ById.get(day.current.work.id) : undefined;

  // 非虚构与书单的当日/往期（过渡方案）：管线每天生成新内容之前，
  // 现有的 4 篇非虚构按 4 天轮换、书单每天 2 本（故事类 4 本按 4 天
  // 轮换一本 BL、非虚构 3 本按 3 天轮换一本），起始日与全站一周循环
  // 一致（2026-12-01 为第 1 天），今天这篇/这两本展开在模块首屏，
  // 其余进往期折叠。管线接通后，“今天”改为管线当天生成的内容；
  // 本轮换只保留作无数据时的回退，不改更新逻辑、不编造内容。
  const todayStr = shanghaiToday();
  const rotateIdx = (len: number) => ((daysSinceDec1(todayStr) % len) + len) % len;
  const nonficTodayIdx = rotateIdx(nonfic.length);
  const nonficToday = nonfic[nonficTodayIdx];
  const nonficPast = nonfic.filter((_: any, i: number) => i !== nonficTodayIdx);
  const storyBooks = INTEREST_BOOKS.filter((b: any) => b.cat === "story");
  const nonficBooks = INTEREST_BOOKS.filter((b: any) => b.cat === "nonfic");
  const bookStoryToday = storyBooks[rotateIdx(storyBooks.length)];
  const bookNonficToday = nonficBooks[rotateIdx(nonficBooks.length)];
  const booksPast = INTEREST_BOOKS.filter((b: any) => b !== bookStoryToday && b !== bookNonficToday);
  // 一打开，今天这章就落在屏幕正中间（2026-12-02 用户要求，分级阅读同款）。
  const chapterRef = useRef<HTMLDivElement | null>(null);
  useCenterOnOpen(chapterRef);

  return (
    <div>
      {/* 页首总纲：照搬原空间 reading.tsx 的金边大框 */}
      <div className="rounded-[var(--radius)] border-2 border-[var(--gold)] bg-[var(--surface)] p-4">
        <p className="text-xs font-black tracking-[0.18em] text-[var(--gold)]">按你的兴趣选材料 · 读得下去，才读得进去</p>
        <h3 className="font-serif-d mt-1 text-xl font-black">两条线：你爱看的故事，和你正在学的理财</h3>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
          两大类：<a href="#story" className="font-black text-[var(--accent)] underline">故事类</a>（BL 小说，AO3 作者免费发布作品）与<a href="#nonfiction" className="font-black text-[var(--accent)] underline">非虚构和商业写作</a>（理财类非虚构 + 商业写作范文），另有<a href="#booklist" className="font-black text-[var(--accent)] underline">书单推荐</a>。
          故事类只放自写中文导读 + 英文原文短节选，完整版走 AO3 原文入口，绝不转载全文。
        </p>
      </div>

      <div className="mt-5 flex justify-center">
        <SourceCredit compact />
      </div>

      <div className="mt-5">
        <InterestDaily day={day} work={currentWork} />
      </div>

      {currentMaterial && day.current && (
        <div ref={chapterRef}>
          <SectionHead title="今日章节" id="story" />
          <div className="mt-3 space-y-4">
            <StoryArticle m={currentMaterial} work={currentWork} showExcerpt={day.current.chapter === 1} chapter={day.current.chapter} />
          </div>
          <SectionHead
            title="章节列表"
            note={`共 ${day.current.totalChapters} 章，每天一章，今天第 ${day.current.chapter} 章。`}
          />
          <article className="mt-3 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
            <ChapterList workId={day.current.work.id} startsOn={day.current.startsOn} todayStr={todayStr} />
          </article>
        </div>
      )}


      {day.finished.length > 0 && (
        <>
          <SectionHead
            title="已读完☑️"
            note="读完一本留一个标记，再自动换下一本。"
          />          <div className="mt-3 space-y-3">
            {day.finished.map(({ work, finishedOn }: any) => {
              const w: any = ao3ById.get(work.id);
              return (
                <article key={work.id} className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-[var(--gold-soft)] px-2.5 py-0.5 text-[11px] font-black text-[var(--gold)]">已完结 · 读完于 {finishedOn}</span>
                    <span className="rounded-full bg-[var(--surface2)] px-2.5 py-0.5 text-[11px] font-black">共 {work.chapterCount} 章</span>
                  </div>
                  <p className="en font-serif-d mt-2 text-base font-bold leading-snug">{w?.title ?? work.title}</p>
                  <p className="mt-0.5 text-xs text-[var(--dim)]">作者：{w?.author} · {w?.fandom}</p>
                  {w?.workUrl && (
                    <a href={w.workUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-bold text-[var(--accent)] underline">
                      去 AO3 重读全文 →
                    </a>
                  )}
                  <ChapterList workId={work.id} startsOn={interestAddDays(finishedOn, -(work.chapterCount - 1))} todayStr={todayStr} />
                </article>
              );
            })}
          </div>
        </>
      )}

      {day.upcoming.length > 0 && (
        <>
          <SectionHead
            title="待读队列 · 读完自动换下一本"
            note="还没轮到的书只留书名与开始日，不提前放节选。"
          />
          <div className="mt-3 space-y-3">
            {day.upcoming.map(({ work, startsOn }: any) => {
              const w: any = ao3ById.get(work.id);
              return (
                <article key={work.id} className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-[var(--surface2)] px-2.5 py-0.5 text-[11px] font-black">待读 · 从 {startsOn} 开始</span>
                    <span className="rounded-full bg-[var(--surface2)] px-2.5 py-0.5 text-[11px] font-black">共 {work.chapterCount} 章</span>
                  </div>
                  <p className="en font-serif-d mt-2 text-base font-bold leading-snug">{w?.title ?? work.title}</p>
                  <p className="mt-0.5 text-xs text-[var(--dim)]">作者：{w?.author} · {w?.fandom}</p>
                  <ChapterList workId={work.id} startsOn={startsOn} todayStr={todayStr} />
                </article>
              );
            })}
          </div>
        </>
      )}

      {/* 每日新内容（管线生成，2026-12-02 接入）：今天的非虚构新篇与
          书单新推荐在上面，往期按日期折叠留痕。下面的 4 篇 / 7 本是
          原有静态材料库（锚点 agent 的 4 天 / 7 天轮换过渡方案保留，
          管线未出内容时它仍是当天的可读内容）。 */}
      <InterestDailyExtras />

      <SectionHead
        title="理财类非虚构 + 商业写作范文"
        id="nonfiction"
        note={`共 ${nonfic.length} 篇：公版《巴比伦最富有的人》节选 1 篇、原创理财短文 2 篇、商业写作范文 1 篇。`}
      />
      <p className="mt-3 text-xs font-black tracking-wide text-[var(--gold)]">今日 · {todayStr}</p>
      <div className="mt-3 space-y-4">
        {nonficToday && <NonficArticle m={nonficToday} />}
      </div>
      <div className="mt-8">
        <h3 className="font-serif-d text-lg font-black">往期 · 非虚构和商业写作</h3>
        <div className="mt-3 space-y-4">
          {nonficPast.map((m: any) => (
            <PastFold key={m.id} title={m.title} headingClassName="text-sm font-normal text-[var(--dim)]">
              <NonficArticle m={m} hideTitle />
            </PastFold>
          ))}
        </div>
      </div>

      <SectionHead
        title={`书单 · ${INTEREST_BOOKS.length} 本`}
        id="booklist"
        note="只附书目信息与购买/借阅入口，不转载受版权保护的全文。"
      />
      <p className="mt-3 text-xs font-black tracking-wide text-[var(--gold)]">今日 · {todayStr} · 两本：一本 BL 小说 + 一本非虚构写作</p>
      <div className="mt-3 space-y-3">
        {bookStoryToday && (
          <div>
            <p className="mb-2 text-xs font-black tracking-wide text-[var(--gold)]">今日 BL 小说</p>
            <BookCard b={bookStoryToday} />
          </div>
        )}
        {bookNonficToday && (
          <div>
            <p className="mb-2 text-xs font-black tracking-wide text-[var(--gold)]">今日非虚构写作</p>
            <BookCard b={bookNonficToday} />
          </div>
        )}
      </div>
      <div className="mt-8">
        <h3 className="font-serif-d text-lg font-black">往期 · 书单推荐</h3>
        <div className="mt-3 space-y-4">
          {booksPast.map((b: any) => (
            <PastFold key={b.title} title={b.title} headingClassName="text-sm font-normal text-[var(--dim)]">
              <BookCard b={b} hideTitle />
            </PastFold>
          ))}
        </div>
      </div>
      <FeynmanBox refKey="interest" label="兴趣阅读" pillar="reading" />
    </div>
  );
}
