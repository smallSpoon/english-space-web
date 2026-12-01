import Link from "next/link";

// Shared attribution block — the site's system source. Appears on the
// home page, framework map, grammar, words and pronunciation pages, and
// as a one-line credit in the footer of every page (see layout.tsx).
// Teacher name is 浪叶轩 (characters in that order). Links are verbatim
// from the original space.
export const BILI_MAIN = "https://www.bilibili.com/video/BV11tBLYWEch";
export const BILI_RENREN = "https://www.bilibili.com/video/BV1erJizfEbv";
export const CREDIT_LINE = "按B站温州浪叶轩《真·零基础英语》体系";

export function SourceCredit({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <p className="text-sm text-gray-600">
        {CREDIT_LINE}（语法核心一词一谓，单词认人法）·{" "}
        <a className="underline" href={BILI_MAIN} target="_blank" rel="noreferrer">主合集《真·零基础英语》</a>
        {" · "}
        <a className="underline" href={BILI_RENREN} target="_blank" rel="noreferrer">认人法视频《记单词就是“认人”》</a>
      </p>
    );
  }
  return (
    <section className="rounded border bg-white p-4">
      <p className="text-xs font-bold tracking-widest text-[#9A7414]">来源 · 体系出处</p>
      <p className="mt-1 font-bold">{CREDIT_LINE}</p>
      <p className="mt-1 text-sm text-gray-600 leading-relaxed">
        语法核心是一词一谓，单词用认人法（多打招呼、重复遇见、记单词本身的特征）。
        本站是原英语学习空间的公开动态版：内容原样搬运、结构与功能原样保留，只做网页屏幕自适应。
      </p>
      <p className="mt-2 text-sm">
        <a className="underline" href={BILI_MAIN} target="_blank" rel="noreferrer">B站主合集《真·零基础英语》（BV11tBLYWEch）</a>
        {" · "}
        <a className="underline" href={BILI_RENREN} target="_blank" rel="noreferrer">认人法视频《记单词就是“认人”》（BV1erJizfEbv）</a>
      </p>
    </section>
  );
}

export function CreditLine() {
  return (
    <span>
      {CREDIT_LINE} ·{" "}
      <Link href={BILI_MAIN} className="underline" target="_blank" rel="noreferrer">主合集 BV11tBLYWEch</Link>
      {" · "}
      <Link href={BILI_RENREN} className="underline" target="_blank" rel="noreferrer">认人法 BV1erJizfEbv</Link>
    </span>
  );
}
