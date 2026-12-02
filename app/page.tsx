// 首页图就是玩一玩（2026-12-02 用户要求）：打开网站第一眼就是词团，
// 往下翻才是总纲介绍和卡片。词团本身还是 /words/graph 那一页（导航栏
// “玩一玩”照常进），这里直接复用同一组件，两处是同一份代码。
import Link from "next/link";
import { SourceCredit } from "../components/SourceCredit";
import DueTodayBadge from "../components/DueTodayBadge";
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
  { href: "/case-studies", title: "项目复盘" },
];

export default function Home() {
  return (
    <div>
      <WordGraphPage />

      <h1 className="text-3xl font-bold">英语学习空间</h1>
      <p className="mt-3 text-base leading-relaxed">
        这不是一个展示站，而是一个随时可以配套学习的系统：随时随地打开就能学（手机/电脑响应式），
        配套原英语空间体系走（B站温州浪叶轩《真·零基础英语》：语法核心一词一谓，单词认人法），
        系统学习从零基础逐层到进阶。
      </p>
      <div className="mt-3">
        <SourceCredit />
      </div>
      <div className="mt-3">
        <DueTodayBadge />
      </div>

      <div className="grid sm:grid-cols-2 gap-4 mt-6">
        {CARDS.map((c) => (
          <Link key={c.href} href={c.href} className="rounded border bg-white p-4 hover:shadow">
            <div className="font-bold">{c.title}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
