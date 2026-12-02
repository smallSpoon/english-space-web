// 首页图就是玩一玩（2026-12-02 用户要求）：打开网站第一眼就是词团，
// 往下翻才是总纲介绍。词团本身还是 /words/graph 那一页（导航栏
// “玩一玩”照常进），这里直接复用同一组件，两处是同一份代码。
// 下面那排小模块（2026-12-02 用户要求）：不占地方的小长条方块，
// 桌面 2 排排完（12 个，项目复盘不要）；手机上自动多排。
import Link from "next/link";
import { SourceCredit } from "../components/SourceCredit";
import DueTodayBadge from "../components/DueTodayBadge";
import BelowFoldReveal from "../components/BelowFoldReveal";
import WordGraphPage from "./words/graph/page";

const CARDS = [
  { href: "/map", title: "框架地图" },
  { href: "/grammar", title: "语法篇" },
  { href: "/words", title: "单词篇" },
  { href: "/writing", title: "写作篇" },
  { href: "/pronunciation", title: "发音篇" },
  { href: "/esl", title: "国外体系" },
  { href: "/reading", title: "分级阅读" },
  { href: "/interest", title: "兴趣阅读" },
  { href: "/daily", title: "每日三篇" },
  { href: "/sentences", title: "长难句" },
  { href: "/listening", title: "听说篇" },
  { href: "/review", title: "复习·错题" },
];

export default function Home() {
  return (
    <div>
      <WordGraphPage />

      {/* 词团下方整块（来源、复习提醒、12 个小长条）默认隐藏、下拉才出现，
          第一屏只剩词团；见 components/BelowFoldReveal.tsx。 */}
      <BelowFoldReveal>
        <div className="mt-3">
          <SourceCredit />
        </div>
        <div className="mt-3">
          <DueTodayBadge />
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mt-6">
          {CARDS.map((c) => (
            <Link key={c.href} href={c.href} className="rounded-md border bg-white px-2 py-1.5 text-sm font-bold text-center hover:shadow hover:border-[var(--accent)] hover:text-[var(--accent)]">
              {c.title}
            </Link>
          ))}
        </div>
      </BelowFoldReveal>
    </div>
  );
}
