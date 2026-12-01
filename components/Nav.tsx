"use client";

import Link from "next/link";
import { useAuth } from "../lib/auth";

const LINKS = [
  { href: "/", label: "总纲" },
  { href: "/map", label: "框架地图" },
  { href: "/grammar", label: "语法篇" },
  { href: "/words", label: "单词篇" },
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
  return (
    <header className="border-b bg-white/80 sticky top-0 z-10">
      <nav className="max-w-5xl mx-auto px-4 py-3 flex flex-wrap gap-x-4 gap-y-2 items-center">
        <Link href="/" className="font-bold text-lg mr-2">英语学习空间</Link>
        {LINKS.slice(1).map((l) => (
          <Link key={l.href} href={l.href} className="text-sm text-gray-700 hover:text-black underline-offset-4 hover:underline">
            {l.label}
          </Link>
        ))}
        <span className="ml-auto text-sm flex items-center gap-2">
          {loading ? (
            <span className="text-gray-400">…</span>
          ) : user ? (
            <>
              <span className="text-gray-600 max-w-40 truncate" title={user.email}>{user.email}</span>
              <button onClick={signOut} className="rounded border px-2 py-0.5 bg-white">退出</button>
            </>
          ) : (
            <Link href="/login" className="rounded border px-2 py-0.5 bg-white">登录</Link>
          )}
        </span>
      </nav>
    </header>
  );
}
