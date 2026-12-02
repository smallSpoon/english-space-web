"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "../lib/auth";
import WordLevelSelector from "./WordLevelSelector";

const LINKS = [
  { href: "/", label: "总纲" },
  { href: "/map", label: "框架地图" },
  { href: "/grammar", label: "语法篇" },
  { href: "/words", label: "单词篇" },
  { href: "/words/graph", label: "单词关联图" },
  { href: "/writing", label: "写作篇" },
  { href: "/pronunciation", label: "发音篇" },
  { href: "/esl", label: "国外体系" },
  { href: "/reading", label: "分级阅读" },
  { href: "/interest", label: "兴趣阅读" },
  { href: "/daily", label: "每日三篇" },
  { href: "/sentences", label: "长难句" },
  { href: "/listening", label: "听说篇" },
  { href: "/review", label: "复习·错题" },
  { href: "/case-studies", label: "项目复盘" },
];

export default function Nav() {
  const { user, loading, signOut } = useAuth();
  const pathname = usePathname();
  // 悬浮红色样式按原空间的选中态照搬（App.tsx:1094）：
  // 红色文字 text-[var(--accent)]（#C8432B）+ 3px 红色底边，
  // 悬浮时是这套，当前所在页的菜单项保持这套选中态。
  // 所有链接先占 3px 透明底边，悬浮/选中只换颜色不换高度，
  // 版面不跳动；原先的 hover:text-black + 下划线已去掉。
  const linkClass = (active: boolean) =>
    `text-[13px] lg:text-sm font-bold border-b-[3px] pb-0.5 whitespace-nowrap shrink-0 ${
      active
        ? "border-[var(--accent)] text-[var(--accent)]"
        : "border-transparent text-gray-700 hover:border-[var(--accent)] hover:text-[var(--accent)]"
    }`;
  return (
    <header className="border-b bg-white sticky top-0 z-40">
      {/* 14 个链接 + 登录必须同处首屏导航第一行、不用换行找：
          导航容器比正文宽（max-w-7xl），链接间距收紧、字号略小，
          lg 以上单行不换行（不够宽时横向滚动，绝不换到第二行）；
          lg 以下正常换行，全部链接仍在导航区内。配色、字重不变。 */}
      {/* 菜单栏高度：13c246b 把导航从两行换行改成桌面单行（max-w-7xl +
          lg:flex-nowrap），桌面高度从原来两行约 86px 掉到单行约 53px，
          就是用户说的“变矮了”那一轮。上一轮 e360a2b 只改了底色
          bg-white/80 → bg-white 和层级 z-10 → z-40，没动高度/内边距/
          字号/间距，不是它改矮的。这里只把桌面内边距从 py-3 改成
          lg:py-7：标题行 28px + 上下各 28px + 底边 1px = 约 85px，
          回到原来两行那个高度；单行布局、链接顺序、登录位置一处不动，
          手机仍是 py-3（手机本来就是换行多行，高度没变过）。 */}
      <nav className="max-w-7xl mx-auto px-4 py-3 lg:py-7 flex flex-wrap lg:flex-nowrap lg:overflow-x-auto gap-x-3 gap-y-2 items-center">
        <Link href="/" className="font-bold text-lg mr-1 shrink-0 whitespace-nowrap">英语学习空间</Link>
        {LINKS.slice(1).map((l) => (
          <Link key={l.href} href={l.href} aria-current={pathname === l.href ? "page" : undefined} className={linkClass(pathname === l.href)}>
            {l.label}
          </Link>
        ))}
        <span className="ml-auto text-sm flex items-center gap-2 shrink-0">
          <WordLevelSelector />
          {loading ? (
            <span className="text-gray-400">…</span>
          ) : user ? (
            <>
              <span className="text-gray-600 max-w-40 truncate" title={user.email}>{user.email}</span>
              <button onClick={signOut} className="rounded border px-2 py-0.5 bg-white">退出</button>
            </>
          ) : (
            <Link href="/login" aria-current={pathname === "/login" ? "page" : undefined} className={`rounded border px-2 py-0.5 bg-white ${pathname === "/login" ? "border-[var(--accent)] font-bold text-[var(--accent)]" : "hover:border-[var(--accent)] hover:text-[var(--accent)]"}`}>登录</Link>
          )}
        </span>
      </nav>
    </header>
  );
}
