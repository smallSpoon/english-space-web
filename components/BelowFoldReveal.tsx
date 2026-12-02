// 首页词团下方内容默认隐藏、下拉才出现（2026-12-03 用户要求）：
// 第一屏只看见一屏幕单词，来源模块、复习提醒、12 个小长条默认
// 藏起来（透明、不可点），往下翻（scrollY > 10）才淡入滑出；
// 滚回顶部再藏起来。跟词团上下两排选项栏同一个“悬浮隐藏”思路，
// 但这里是按滚动触发——不管屏幕多大，第一屏都只有词团，
// 不用靠算高度去顶，换大屏幕也不会再露出来。
"use client";
import { useEffect, useState, type ReactNode } from "react";

export default function BelowFoldReveal({ children }: { children: ReactNode }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const onScroll = () => setShown(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <div
      className="transition-all duration-500 ease-out"
      style={{
        opacity: shown ? 1 : 0,
        transform: shown ? "translateY(0)" : "translateY(12px)",
        pointerEvents: shown ? "auto" : "none",
      }}
      aria-hidden={!shown}
    >
      {children}
    </div>
  );
}
