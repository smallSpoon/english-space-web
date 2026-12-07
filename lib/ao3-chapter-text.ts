// AO3 当日章节正文抓取与解析（仅服务端使用）。
//
// 范围（用户 2026-12-07 确认）：只抓当天那一章放站内公开读，
// 今天第 6 章就只放第 6 章，明天自动换第 7 章；不抓整本书、
// 不同时展示全部章节。调用方（/api/interest-chapter）只传排期
// 算出的当日章节，接口不接受任意章节参数。
//
// 抓取方式：服务端按需请求 AO3 章节页，解析 #chapters 里的
// .userstuff 正文段落，结果在接口层缓存。AO3 对机房 IP 有
// 机器人拦截（HTTP 429）时如实返回失败，不编造正文；此时可
// 用 scripts/fetch-ao3-chapter.mjs 在能访问 AO3 的环境手动抓
// 当日一章写成静态快照（lib/content/ao3-today-chapter.json），
// 接口会优先用与当天排期吻合的快照。

export type Ao3ChapterText = {
  paragraphs: string[];
  wordCount: number;
};

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  mdash: "—",
  ndash: "–",
  hellip: "…",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
};

export function decodeEntities(s: string): string {
  return s
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&([a-zA-Z]+);/g, (m, name) => ENTITIES[name] ?? m);
}

function stripTags(html: string): string {
  return decodeEntities(
    html
      .replace(/<br\s*\/?>/gi, " ")
      .replace(/<[^>]+>/g, "")
  )
    .replace(/\s+/g, " ")
    .trim();
}

/** 从 AO3 章节页 HTML 里截出正文 .userstuff 区块（按 div 嵌套配平）。 */
function extractUserstuff(html: string): string | null {
  const chaptersIdx = html.search(/id=["']chapters["']/);
  const scope = chaptersIdx >= 0 ? html.slice(chaptersIdx) : html;
  const m = scope.match(/<div[^>]*class=["'][^"']*\buserstuff\b[^"']*["'][^>]*>/i);
  if (!m || m.index === undefined) return null;
  let i = m.index + m[0].length;
  let depth = 1;
  const tagRe = /<\/?div\b[^>]*>/gi;
  tagRe.lastIndex = i;
  let t: RegExpExecArray | null;
  while ((t = tagRe.exec(scope)) !== null) {
    if (t[0].startsWith("</")) {
      depth -= 1;
      if (depth === 0) return scope.slice(i, t.index);
    } else if (!t[0].endsWith("/>")) {
      depth += 1;
    }
  }
  return scope.slice(i);
}

/** 把 AO3 正文 HTML 解析成段落数组。场景分隔 <hr> 记为 "***"。 */
export function parseAo3ChapterHtml(html: string): Ao3ChapterText | null {
  if (/bot servers are currently overloaded/i.test(html)) return null;
  const body = extractUserstuff(html);
  if (!body) return null;

  const withBreaks = body
    .replace(/<hr\b[^>]*>/gi, "\n\n***\n\n")
    .replace(/<\/(p|div|blockquote|li|h[1-6]|center|pre)>/gi, "\n\n")
    .replace(/<br\s*\/?>\s*<br\s*\/?>/gi, "\n\n")
    .replace(/<br\s*\/?>/gi, " ");

  const paragraphs = withBreaks
    .split(/\n{2,}/)
    .map((chunk) => stripTags(chunk))
    .filter((p) => p.length > 0);

  if (paragraphs.length === 0) return null;
  const wordCount = paragraphs
    .join(" ")
    .split(/\s+/)
    .filter(Boolean).length;
  // 正文太短多半是拦截页/同意页误解析，按失败处理，不拿残页冒充章节。
  if (wordCount < 100) return null;
  return { paragraphs, wordCount };
}

export type Ao3FetchResult =
  | { ok: true; text: Ao3ChapterText }
  | { ok: false; reason: "bot_block" | "http_error" | "parse_error" | "network_error"; status?: number };

/** 服务端抓一章 AO3 正文。只抓调用方给的当日章节 URL。 */
export async function fetchAo3ChapterText(chapterUrl: string): Promise<Ao3FetchResult> {
  const url = chapterUrl.includes("?")
    ? `${chapterUrl}&view_adult=true`
    : `${chapterUrl}?view_adult=true`;
  let res: Response;
  try {
    res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "en-US,en;q=0.9",
      },
      signal: AbortSignal.timeout(20000),
      cache: "no-store",
    });
  } catch {
    return { ok: false, reason: "network_error" };
  }
  if (res.status === 429 || res.status === 403) {
    return { ok: false, reason: "bot_block", status: res.status };
  }
  if (!res.ok) return { ok: false, reason: "http_error", status: res.status };
  const html = await res.text();
  if (/bot servers are currently overloaded/i.test(html)) {
    return { ok: false, reason: "bot_block", status: res.status };
  }
  const text = parseAo3ChapterHtml(html);
  if (!text) return { ok: false, reason: "parse_error", status: res.status };
  return { ok: true, text };
}
