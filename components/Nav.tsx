"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "../lib/auth";
import WordLevelSelector from "./WordLevelSelector";

// 菜单栏（2026-12-02 用户要求）：依次 框架地图、单词篇、玩一玩、
// 语法篇、长难句、写作篇、发音篇、国外体系、听说篇、阅读篇、复习篇；
//   - 玩一玩（/words/graph）本来不在菜单栏里（首页本身就是词团），
//     用户 16:54 说菜单栏还要保留一个玩一玩，加回来，放单词篇
//     后面——玩一玩本来就是单词篇那个词团；点它进 /words/graph，
//     和首页那团是同一份代码，不对请说一声；
//   - 国外体系（/esl）本来不在菜单栏里，用户 16:53 说菜单栏
//     还要一个国外体系，加回来，放发音篇后面、听说篇前面，
//     跟以前 15 项菜单里的位置一样，不对请说一声；
//   - 长难句（2026-12-03 用户要求）：从语法篇的子菜单提到一级
//     菜单栏，放在语法篇后面、写作篇前面；语法篇不再带子菜单；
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
  { href: "/grammar", label: "语法篇" },
  { href: "/sentences", label: "长难句" },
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
  // 手机端下拉菜单开关（2026-12-03 用户要求）：只在 lg 以下显示，
  // 收起时导航栏只剩站名 logo 与等级+登录；展开后 11 个链接竖着排一列。
  const [mobileOpen, setMobileOpen] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);
  // 菜单栏（2026-12-03 用户定）：电脑端固定常显（就和以前的电脑端
  // 一样，固定就好了）；手机端“滑动浮现”（用户 2026-12-03 选的
  // 方案①）。电脑端滑动浮现会在不同屏幕上盖住下面的内容，所以
  // 电脑端不自动收。定位仍是 fixed（iOS 上可靠，sticky 在用户
  // iPhone 上不跟随）。
  // fixed 脱离文档流，正文会被盖住，所以在 header 后面放一个同高
  // 占位（实测 header 高度），把正文顶下去。占位只跟收起时
  // 的导航栏同高；手机下拉菜单展开时面板盖在正文上面（菜单本该如此），
  // 占位不跟着变。高度用 ResizeObserver 实测 header，换行、字体
  // 落位都自动跟上。
  const [navH, setNavH] = useState(() =>
    typeof window !== "undefined" && window.innerWidth >= 1024 ? 84 : 52
  );
  // 菜单栏可见性：电脑端常显（见上面）；手机端“滑动浮现”
  // （2026-12-03 用户选的方案①）：平时藏起来，滑一下（上滑或
  // 下滑都行）菜单浮现，停 2 秒没再滑自动收回去。顶部
  // （scrollY ≤ 8）一定显示；手机下拉菜单展开时也一定显示，
  // 免得点着菜单它自己收走。定位仍是 fixed（iOS 上可靠），
  // 可见性用 transform 平滑滑动；正文不回流、不跳动。
  const [showNav, setShowNav] = useState(true);
  // 手机下拉菜单开着时不自动收（用 ref，定时器里读最新值）。
  const mobileOpenRef = useRef(mobileOpen);
  useEffect(() => { mobileOpenRef.current = mobileOpen; }, [mobileOpen]);
  const hideTimer = useRef<number | null>(null);
  // 电脑端（≥1024px，lg 断点）菜单栏固定常显，不自动收；
  // 手机端才走“滑动浮现”。换窗口大小跨过断点时也跟着切。
  const isDesktop = () => window.innerWidth >= 1024;
  useEffect(() => {
    const scheduleHide = () => {
      if (isDesktop()) return; // 电脑端不自动收，固定常显
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
      hideTimer.current = window.setTimeout(() => {
        if (window.scrollY > 8 && !mobileOpenRef.current) setShowNav(false);
      }, 2000);
    };
    const onScroll = () => {
      setShowNav(true); // 只要在滑就浮现，上滑下滑都行
      scheduleHide(); // 停 2 秒没再滑就收回去（电脑端不收）
    };
    const onResize = () => {
      if (isDesktop()) {
        if (hideTimer.current) window.clearTimeout(hideTimer.current);
        setShowNav(true); // 换到电脑端就常显
      } else {
        scheduleHide(); // 换到手机端按滑动浮现走
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    scheduleHide(); // 刚进页面时若已在下面（恢复滚动位置），2 秒后也收（电脑端不收）
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
    };
  }, []);
  // 手机下拉菜单一展开就浮现、展开期间不收；合上后若在页面下面，
  // 2 秒后收回去。
  useEffect(() => {
    if (mobileOpen) {
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
      setShowNav(true);
    } else if (window.scrollY > 8) {
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
      hideTimer.current = window.setTimeout(() => {
        if (window.scrollY > 8) setShowNav(false);
      }, 2000);
    }
  }, [mobileOpen]);
  // 菜单栏高度（2026-12-03 修正）：量 header（固定定位的那个元素），
  // 不是内层 nav。之前量内层 nav 会在样式未落位时读到手机端高度
  // （约 52px），占位就短了约 30px，页首标题贴住菜单栏底边、只剩
  // 1–3px 余量，字体稍有不同就盖住（桌面 1919×998 与 Mac 窗口两次
  // 实测都证实余量只有 1–3px，属临界状态）。header 的高度就是菜单栏
  // 实际占的高度（含 1px 底边），占位直接取它。
  // 另补两次重测：window load（样式、字体全部落位后）与
  // document.fonts.ready（字体换了可能改行高），防住首测读早的竞态。
  // --nav-h 同时供玩一玩顶部的筛选栏用（fixed 在菜单栏下面，
  // top 就取这个实测高度）与发音篇根元素高度用。
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const measure = () => {
      const h = Math.round(el.getBoundingClientRect().height);
      setNavH(h);
      document.documentElement.style.setProperty("--nav-h", `${h}px`);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    window.addEventListener("load", measure);
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => { measure(); }).catch(() => {});
    }
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("load", measure);
    };
  }, []);
  // 点菜单外面收起（触屏上没有鼠标移开这回事）。
  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);
  // 进页面后收起手机端下拉菜单（点链接时 onClick 已关，这里是兜底）。
  useEffect(() => {
    setMobileOpen(false);
    setOpenMenu(null);
  }, [pathname]);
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
    <>
    <header ref={headerRef} className="border-b bg-white fixed inset-x-0 top-0 z-40 transition-transform duration-300 ease-out" style={{ transform: showNav ? "translateY(0)" : "translateY(-110%)" }}>
      {/* 菜单栏（2026-12-02 用户要求，17:11 定稿）：导航容器自适应
          屏幕，但限宽 1980 以内（max-w-[1980px] mx-auto；用户原话
          “1992 还是 1989 以内”，差 3px，先按 1980 取整，不对请
          说一声）。三段权重不一样：站名“英语学习空间”是 logo，
          固定在左端；11 个链接在中间一栏里按菜单多少平均分布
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
        {/* 手机端下拉开关（2026-12-03 用户要求）：只在 lg 以下显示；
            ml-auto 把它和右端的等级+登录一起推到右端，等级+登录仍在最右、
            位置不变；桌面端隐藏，桌面布局一处不动。 */}
        <button
          type="button"
          className="lg:hidden ml-auto rounded border px-2 py-0.5 text-sm font-bold text-gray-700 bg-white shrink-0"
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? "收起菜单" : "展开菜单"}
          onClick={() => { setMobileOpen(!mobileOpen); if (mobileOpen) setOpenMenu(null); }}
        >
          {mobileOpen ? "✕" : "☰"}
        </button>
        {/* 中间栏：桌面端才显示（lg 以下藏进下面下拉菜单里）。
            桌面端一处不动：11 个链接 flex-1 + justify-evenly 平均分布，
            悬停子菜单、选中态、高度配色照旧。 */}
        <div className="hidden lg:flex flex-1 flex-nowrap justify-evenly gap-y-2 items-center min-w-0">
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
      {/* 手机端下拉菜单（2026-12-03 用户要求）：只在 lg 以下显示；
          收起时导航栏只剩站名 logo 与等级+登录；展开后 11 个链接竖着排
          成一列、每行一个；子菜单（语法篇→长难句、阅读篇→分级阅读/
          兴趣阅读/每日三篇）点一下展开、再点进页面；点链接进页面后
          收起、点外面收起。面板挂在 header 下面（不在 nav 的 flex 里），
          不会被裁掉；配色字号字重沿用导航现有样式。桌面端不用这套。 */}
      {mobileOpen && (
        <div className="lg:hidden border-t bg-white">
          <div className="px-4 py-1 flex flex-col">
            {NAV_ITEMS.map((item) => {
              const hasChildren = !!item.children?.length;
              const active = pathname === item.href || (item.children?.some((c) => pathname === c.href) ?? false);
              const open = openMenu === item.label;
              return (
                <div key={item.href} className="border-b border-gray-100 last:border-b-0">
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    aria-haspopup={hasChildren ? "true" : undefined}
                    aria-expanded={hasChildren ? open : undefined}
                    className={`block py-2 text-[13px] font-bold border-b-[3px] whitespace-nowrap ${
                      active
                        ? "border-[var(--accent)] text-[var(--accent)]"
                        : "border-transparent text-gray-700 hover:border-[var(--accent)] hover:text-[var(--accent)]"
                    }`}
                    onClick={(e) => {
                      if (hasChildren && !open) {
                        e.preventDefault(); // 点一下先展开子菜单，再点才进页面
                        setOpenMenu(item.label);
                      } else {
                        setOpenMenu(null);
                        setMobileOpen(false);
                      }
                    }}
                  >
                    {item.label}
                    {hasChildren && <span className="ml-0.5 text-[10px]">▾</span>}
                  </Link>
                  {hasChildren && open && (
                    <div className="pl-4 pb-2 flex flex-col">
                      {item.children!.map((c) => (
                        <Link
                          key={c.href}
                          href={c.href}
                          onClick={() => { setOpenMenu(null); setMobileOpen(false); }}
                          className={`block py-1.5 text-[13px] font-bold whitespace-nowrap ${pathname === c.href ? "text-[var(--accent)]" : "text-gray-700 hover:text-[var(--accent)]"}`}
                        >
                          {c.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </header>
    {/* fixed 菜单栏的占位：把正文顶下去一个 header 高，避免被盖住。
        navH 量的是 header 本身（含 1px 底边），不用再 +1。 */}
    <div aria-hidden="true" style={{ height: navH }} />
    </>
  );
}
