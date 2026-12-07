// 手动抓“当天一章”AO3 正文写成静态快照（兜底通道）。
//
// 平时站内正文由 /api/interest-chapter 服务端按排期抓当天章节；
// AO3 对机房 IP 机器人拦截（429）时，在能正常访问 AO3 的环境跑：
//   node scripts/fetch-ao3-chapter.mjs
// 它只抓排期里今天那一章（不是整本书），写
// lib/content/ao3-today-chapter.json，提交推送后接口优先用快照。
// 明天章节自动推进，快照过期后接口自动回落服务端抓取；
// 若服务器仍被拦，每天跑一次本脚本即可。遇 429 立即停，不重试轰炸。

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const chapters = JSON.parse(readFileSync(join(root, "lib/content/ao3-chapters.json"), "utf8"));

// 排期与 lib/interest-daily.ts 一致：2026-12-01 起每日一章。
const QUEUE = [
  { id: "ao3-ial", count: 1 },
  { id: "ao3-slowshow", count: 12 },
  { id: "ao3-atyd", count: 188 },
];
const today = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).format(new Date());
const dayIndex = Math.floor(
  (Date.parse(`${today}T00:00:00Z`) - Date.parse("2026-12-01T00:00:00Z")) / 86400000
);
let offset = 0;
let current = null;
for (const w of QUEUE) {
  if (dayIndex >= offset && dayIndex < offset + w.count) {
    current = { workId: w.id, chapter: dayIndex - offset + 1 };
    break;
  }
  offset += w.count;
}
if (!current) {
  console.error(`今天 ${today} 不在排期内，不抓。`);
  process.exit(1);
}
const entry = (chapters[current.workId] ?? []).find((c) => c.chapter === current.chapter);
if (!entry) {
  console.error(`目录里没有 ${current.workId} 第 ${current.chapter} 章，不抓。`);
  process.exit(1);
}

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", mdash: "—", ndash: "–", hellip: "…", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”" };
const decode = (s) =>
  s
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&([a-zA-Z]+);/g, (m, n) => ENTITIES[n] ?? m);

function parseChapter(html) {
  if (/bot servers are currently overloaded/i.test(html)) return null;
  const scope = html.slice(Math.max(0, html.search(/id=["']chapters["']/)));
  const m = scope.match(/<div[^>]*class=["'][^"']*\buserstuff\b[^"']*["'][^>]*>/i);
  if (!m) return null;
  let i = m.index + m[0].length;
  let depth = 1;
  const tagRe = /<\/?div\b[^>]*>/gi;
  tagRe.lastIndex = i;
  let body = null;
  let t;
  while ((t = tagRe.exec(scope)) !== null) {
    if (t[0].startsWith("</")) {
      depth -= 1;
      if (depth === 0) { body = scope.slice(i, t.index); break; }
    } else if (!t[0].endsWith("/>")) depth += 1;
  }
  if (body === null) body = scope.slice(i);
  const paragraphs = body
    .replace(/<hr\b[^>]*>/gi, "\n\n***\n\n")
    .replace(/<\/(p|div|blockquote|li|h[1-6]|center|pre)>/gi, "\n\n")
    .replace(/<br\s*\/?>\s*<br\s*\/?>/gi, "\n\n")
    .replace(/<br\s*\/?>/gi, " ")
    .split(/\n{2,}/)
    .map((c) => decode(c.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim())
    .filter(Boolean);
  const wordCount = paragraphs.join(" ").split(/\s+/).filter(Boolean).length;
  return wordCount >= 100 ? { paragraphs, wordCount } : null;
}

const url = `${entry.url}?view_adult=true`;
console.log(`抓当天一章：${today} ${current.workId} 第 ${current.chapter} 章 ${entry.title}`);
const res = await fetch(url, {
  headers: {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
    Accept: "text/html,application/xhtml+xml",
    "Accept-Language": "en-US,en;q=0.9",
  },
});
if (res.status === 429 || res.status === 403) {
  console.error(`AO3 机器人拦截 HTTP ${res.status}，停。稍后再跑，或换能访问 AO3 的网络。`);
  process.exit(2);
}
if (!res.ok) {
  console.error(`HTTP ${res.status}，停。`);
  process.exit(2);
}
const parsed = parseChapter(await res.text());
if (!parsed) {
  console.error("正文解析失败（可能是拦截/同意页），不写快照。");
  process.exit(2);
}
const snapshot = {
  date: today,
  workId: current.workId,
  chapter: current.chapter,
  title: entry.title,
  sourceUrl: entry.url,
  fetchedAt: new Date().toISOString(),
  paragraphs: parsed.paragraphs,
};
writeFileSync(join(root, "lib/content/ao3-today-chapter.json"), JSON.stringify(snapshot));
console.log(`已写快照：${parsed.paragraphs.length} 段，约 ${parsed.wordCount} 词。提交推送后站内显示当天这一章。`);
