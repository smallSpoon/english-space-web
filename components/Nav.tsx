"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "../lib/auth";
import WordLevelSelector from "./WordLevelSelector";

// 菜单栏（2026-12-02 用户要求）：依次 框架地图、单词篇、玩一玩、
// 语法篇、写作篇、发音篇、国外体系、听说篇、阅读篇、复习篇；
//   - 玩一玩（/words/graph）本来不在菜单栏里（首页本身就是词团），
//     用户 16:54 说菜单栏还要保留一个玩一玩，加回来，放单词篇
//     后面——玩一玩本来就是单词篇那个词团；点它进 /words/graph，
//     和首页那团是同一份代码，不对请说一声；
//   - 国外体系（/esl）本来不在菜单栏里，用户 16:53 说菜单栏
//     还要一个国外体系，加回来，放发音篇后面、听说篇前面，
//     跟以前 15 项菜单里的位置一样，不对请说一声；
//   - 语法篇的子菜单：长难句（用户只说子菜单里有长难句，未点名
//     归属；长难句是句子结构分析，暂归语法篇，不对请说一声）；
//   - 阅读篇的子菜单：分级阅读、兴趣阅读、每日三篇；
//   - 复习篇直接进 /review（原来叫“复习·错题”）；
// 不在菜单栏里的：总纲（/，点站名回去）、项目复盘（藏在页脚红色小字里）。
// 子菜单：桌面悬停展开，触屏点一下父项展开、再点一下进页面，
// 点菜单外面收起。
type NavChild = { href: string; label: string };
type NavItem = { href: string; label: string; children?: NavChild[] };

const NAV_ITEMS: NavItem[] = [
  { href: "/map", label: "框架地图" },
  { href: "/words", label: "单词篇" },
  { href: "/words/graph", label: "玩一玩" },
  {
    href: "/grammar",
    label: "语法篇",
    children: [{ href: "/sentences", label: "长难句" }],
  },
  { href: "/writing", label: "写作篇" },
  { href: "/pronunciation", label: "发音篇" },
  { href: "/esl", label: "国外体系" },
  { href: "/listening", label: "听说篇" },
  {
    href: "/reading",
    label: "阅读篇",
    children: [
      { href: "/reading", label: "分级阅读" },
      { href: "/interest", label: "兴趣阅读" },
      { href: "/daily", label: "每日三篇" },
    ],
  },
  { href: "/review", label: "复习篇" },
];

export default function Nav() {
  const { user, loading, signOut } = useAuth();
  const pathname = usePathname();
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  // 点菜单外面收起（触屏上没有鼠标移开这回事）。
  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) setOpenMenu(null);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);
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
    <header ref={headerRef} className="border-b bg-white sticky top-0 z-40">
      {/* 菜单栏（2026-12-02 用户要求，17:11 定稿）：导航容器自适应
          屏幕，但限宽 1980 以内（max-w-[1980px] mx-auto；用户原话
          “1992 还是 1989 以内”，差 3px，先按 1980 取整，不对请
          说一声）。三段权重不一样：站名“英语学习空间”是 logo，
          固定在左端；10 个链接在中间一栏里按菜单多少平均分布
          （flex-1 + justify-evenly）；等级+登录在右端，登录最次要。
          lg 以上单行不换行；子菜单是悬浮面板，导航容器不能有
          overflow-x-auto——不然面板会被裁掉。lg 以下正常换行，
          每行各自平均分布。配色、字重、高度不变。 */}
      {/* 菜单栏高度：13c246b 把导航从两行换行改成桌面单行（max-w-7xl +
          lg:flex-nowrap），桌面高度从原来两行约 86px 掉到单行约 53px，
          就是用户说的“变矮了”那一轮。上一轮 e360a2b 只改了底色
          bg-white/80 → bg-white 和层级 z-10 → z-40，没动高度/内边距/
          字号/间距，不是它改矮的。这里只把桌面内边距从 py-3 改成
          lg:py-7：标题行 28px + 上下各 28px + 底边 1px = 约 85px，
          回到原来两行那个高度；单行布局、链接顺序、登录位置一处不动，
          手机仍是 py-3（手机本来就是换行多行，高度没变过）。 */}
      <nav className="max-w-[1980px] mx-auto px-4 py-3 lg:py-7 flex flex-wrap lg:flex-nowrap gap-x-3 gap-y-2 items-center">
        <Link href="/" className="font-bold text-lg mr-1 shrink-0 whitespace-nowrap">英语学习空间</Link>
        <div className="flex flex-1 flex-wrap lg:flex-nowrap justify-evenly gap-y-2 items-center min-w-0">
        {NAV_ITEMS.map((item) => {
          const hasChildren = !!item.children?.length;
          const active = pathname === item.href || (item.children?.some((c) => pathname === c.href) ?? false);
          const open = openMenu === item.label;
          return (
            <div
              key={item.href}
              className="relative shrink-0"
              onMouseEnter={() => { if (hasChildren) setOpenMenu(item.label); }}
              onMouseLeave={() => setOpenMenu(null)}
              onFocus={() => { if (hasChildren) setOpenMenu(item.label); }}
              onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpenMenu(null); }}
            >
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                aria-haspopup={hasChildren ? "true" : undefined}
                aria-expanded={hasChildren ? open : undefined}
                className={linkClass(active)}
                onClick={(e) => {
                  if (hasChildren && !open) {
                    e.preventDefault(); // 触屏点一下先展开子菜单，再点才进页面
                    setOpenMenu(item.label);
                  } else {
                    setOpenMenu(null);
                  }
                }}
              >
                {item.label}
                {hasChildren && <span className="ml-0.5 text-[10px]">▾</span>}
              </Link>
              {hasChildren && open && (
                <div className="absolute left-0 top-full pt-1 z-50">
                  <div className="rounded border bg-white shadow-lg py-1 min-w-36">
                    {item.children!.map((c) => (
                      <Link
                        key={c.href}
                        href={c.href}
                        onClick={() => setOpenMenu(null)}
                        className={`block px-3 py-1.5 text-[13px] font-bold whitespace-nowrap text-center ${pathname === c.href ? "text-[var(--accent)]" : "text-gray-700 hover:text-[var(--accent)] hover:bg-[#FDF6E3]"}`}
                      >
                        {c.label}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
        </div>
        <span className="text-sm flex items-center gap-2 shrink-0">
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
