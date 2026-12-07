// 兴趣阅读每日一章：按日期推进的排期表（纯函数，无 IO，可单测）。
//
// 规则（用户 2026-12-02 定）：
// - 从 2026-12-01 起，每天推进一章：当天第 N 章，次日第 N+1 章，
//   一本读完后留下书名标记（已完结、读完日期），再自动换下一本。
// - 排队顺序就是 AO3_WORKS 的顺序：
//   《In Another Life》1 章（2026-12-01 当天读完）→
//   《Slow Show》12 章（2026-12-02～2026-12-13）→
//   《All the Young Dudes》188 章（2026-12-14～2027-06-19），
//   三本共 201 天。
//
// 诚实边界（不编造）：
// - 章节标题与每章链接已于 2026-12-07 从 AO3 三本书的
//   navigate 章节目录页核实，存于 lib/content/ao3-chapters.json。
// - 正文只放当天一章到站内公开读（用户 2026-12-07 确认：
//   不是整本书全文，今天第六章就放第六章，明天自动换第七章），
//   由 /api/interest-chapter 按排期抓当日章节，注明作者与来源。
// - 07:30 定时生成时，cron 路由只把当天的 {workId, chapter} 写进
//   daily_content 做发布记录（不生成文本、不写 content_history、
//   不合成音频）；页面本身按日期算出当天章节，管线没跑过也能显示。

import ao3ChaptersRaw from "./content/ao3-chapters.json";

/** 每日一章排期的起始日：2026-12-01 当天读《In Another Life》唯一一章。 */
export const INTEREST_START_DATE = "2026-12-01";

export type InterestWorkInput = {
  id: string;
  title: string;
  /** AO3 作品页的章节数（ao3_works.chapterCount）。缺失时按 1 章算。 */
  chapterCount?: number;
  workUrl?: string;
};

export type InterestCurrent = {
  work: InterestWorkInput;
  chapter: number;
  totalChapters: number;
  /** 本书在排期里的起止日（YYYY-MM-DD）。 */
  startsOn: string;
  endsOn: string;
};

export type InterestDay = {
  date: string;
  /** 从起始日起的天数（起始日为 0）。 */
  dayIndex: number;
  /** 三本读完一共需要的天数。 */
  totalDays: number;
  /** 当天要读的章节；排期未开始或已读完时为 null。 */
  current: InterestCurrent | null;
  /** 已读完的书（按读完顺序），带读完日期。 */
  finished: { work: InterestWorkInput; finishedOn: string }[];
  /** 还没轮到的书（按排队顺序），带开始日。 */
  upcoming: { work: InterestWorkInput; startsOn: string }[];
  /** 三本是否都读完了。 */
  done: boolean;
};

function parseDay(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

function formatDay(ms: number): string {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

/** dateStr 往后 n 天（YYYY-MM-DD，UTC 口径，只算日期不算时刻）。 */
export function interestAddDays(dateStr: string, n: number): string {
  return formatDay(parseDay(dateStr) + n * 86400000);
}

/** 今天（Asia/Shanghai）的日期，供服务端页面计算当天章节。 */
export function shanghaiToday(d = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

function chapterCountOf(w: InterestWorkInput): number {
  const n = Math.floor(Number(w.chapterCount));
  return Number.isFinite(n) && n > 0 ? n : 1;
}

/** 按日期算出当天的兴趣阅读排期。works 按排队顺序传（AO3_WORKS 的顺序）。 */
export function interestScheduleFor(dateStr: string, works: InterestWorkInput[]): InterestDay {
  const totalDays = works.reduce((s, w) => s + chapterCountOf(w), 0);
  const dayIndex = Math.floor((parseDay(dateStr) - parseDay(INTEREST_START_DATE)) / 86400000);
  const finished: InterestDay["finished"] = [];
  const upcoming: InterestDay["upcoming"] = [];
  let current: InterestCurrent | null = null;
  let done = false;
  let offset = 0;
  for (const work of works) {
    const n = chapterCountOf(work);
    const startsOn = interestAddDays(INTEREST_START_DATE, offset);
    const endsOn = interestAddDays(INTEREST_START_DATE, offset + n - 1);
    if (dayIndex < offset) {
      upcoming.push({ work, startsOn });
    } else if (dayIndex < offset + n) {
      current = { work, chapter: dayIndex - offset + 1, totalChapters: n, startsOn, endsOn };
    } else {
      finished.push({ work, finishedOn: endsOn });
    }
    offset += n;
  }
  if (dayIndex >= totalDays) done = true;
  return { date: dateStr, dayIndex, totalDays, current, finished, upcoming, done };
}

/** 往期章节留痕：从起始日到昨天（不含今天）所有已过的章节，按日期
 * 倒序。每项只有排期算得出的日期、书名、第几章/共几章；章节标题与
 * 直达链接用 ao3ChapterTitle / ao3ChapterUrl 取（已核实目录），
 * 不编导读、不编节选。今天之前没有任何已过章节时返回空数组。 */
export type InterestPastChapter = {
  date: string;
  work: InterestWorkInput;
  chapter: number;
  totalChapters: number;
};

export function interestPastChapters(todayStr: string, works: InterestWorkInput[]): InterestPastChapter[] {
  const todayIndex = Math.floor((parseDay(todayStr) - parseDay(INTEREST_START_DATE)) / 86400000);
  const out: InterestPastChapter[] = [];
  for (let i = Math.min(todayIndex, works.reduce((s, w) => s + chapterCountOf(w), 0)) - 1; i >= 0; i--) {
    const date = interestAddDays(INTEREST_START_DATE, i);
    const day = interestScheduleFor(date, works);
    if (day.current) out.push({ date, work: day.current.work, chapter: day.current.chapter, totalChapters: day.current.totalChapters });
  }
  return out;
}

/** 读完打卡的进度 key（progress 表 / 本机 esw-progress 共用，与 LessonList 同一套）。 */
export function interestChapterKey(workId: string, chapter: number): string {
  return `interest-${workId}-ch${chapter}`;
}

export type Ao3Chapter = {
  chapter: number;
  title: string;
  chapterId: string;
  url: string;
};

/** AO3 章节目录（2026-12-07 从三本书 navigate 页核实）：站内 work id → 章节列表。 */
const AO3_CHAPTERS = ao3ChaptersRaw as Record<string, Ao3Chapter[]>;

/** 某本书的全部已核实章节目录（第 1 章、第 2 章……按章号序）；没有返回空数组。 */
export function ao3ChapterList(workId: string): Ao3Chapter[] {
  return [...(AO3_CHAPTERS[workId] ?? [])].sort((a, b) => a.chapter - b.chapter);
}

/** 取某本书某一章的已核实目录条目；没有返回 null。 */
export function ao3Chapter(workId: string, chapter: number): Ao3Chapter | null {
  return AO3_CHAPTERS[workId]?.find((c) => c.chapter === chapter) ?? null;
}

/** 某一章的已核实章节标题；目录里没有返回空字符串。 */
export function ao3ChapterTitle(workId: string, chapter: number): string {
  return ao3Chapter(workId, chapter)?.title ?? "";
}

/** AO3 原文入口。传 chapter 时直达当日具体章节（后端抓取/记录用）；
 * 不传时保持原版行为：全文阅读页（view_full_work），当日章节请在
 * AO3 内翻到第 N 章——兴趣阅读页 UI 按原版恢复，按钮文案不变。 */
export function ao3ChapterUrl(work: InterestWorkInput, chapter?: number): string {
  if (chapter != null) return ao3Chapter(work.id, chapter)?.url ?? work.workUrl ?? "";
  const url = work.workUrl ?? "";
  if (!url) return "";
  return url.includes("view_full_work") ? url : `${url}${url.includes("?") ? "&" : "?"}view_full_work=true`;
}
