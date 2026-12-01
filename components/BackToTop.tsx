"use client";

import { useEffect, useState } from "react";

/** 回到顶部箭头：全站通用。页面往下滚超过一屏时在右下角自动出现，
    点一下平滑回到顶部；回到顶部后自动消失。无说明文字，只有一个箭头。 */
export default function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > window.innerHeight);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label="回到顶部"
      className="fixed bottom-6 right-6 z-40 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--accent)] text-xl font-bold leading-none text-white shadow-lg transition-opacity hover:opacity-85"
      style={{ paddingBottom: "max(0px, env(safe-area-inset-bottom))" }}
    >
      ↑
    </button>
  );
}
