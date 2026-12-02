import { useLayoutEffect, type RefObject } from "react";

/**
 * 一打开页面，当天/当次的主内容就落在屏幕正中间（2026-12-02 用户要求，
 * 分级阅读 / 兴趣阅读 / 单词篇 / 长难句 / 单词关联图游戏篇同款）：
 * - 内容比一屏短：整块居中；
 * - 内容比一屏长：开头落在屏幕正中间，往下接着读。
 * 地址栏带 #锚点时让锚点优先，不抢跳。布局后移（字体、异步小块）时
 * 800ms 内再跟一次——用户自己滚过就不跟了。
 */
export function useCenterOnOpen(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    if (typeof window === "undefined") return;
    if (window.location.hash) return;
    const center = () => {
      const el = ref.current;
      if (!el) return;
      const vh = window.innerHeight;
      const rect = el.getBoundingClientRect();
      const top = rect.top + window.scrollY;
      const h = rect.height;
      const y = h <= vh ? top - (vh - h) / 2 : top - vh / 2;
      window.scrollTo({ top: Math.max(0, y), behavior: "auto" });
    };
    center();
    const afterFirst = window.scrollY;
    const topAtFirst = ref.current?.getBoundingClientRect().top;
    const t = window.setTimeout(() => {
      const el = ref.current;
      if (!el) return;
      // 用户已经自己滚了就不跟；位置没变也不用再滚。
      if (Math.abs(window.scrollY - afterFirst) > 4) return;
      if (topAtFirst !== undefined && Math.abs(el.getBoundingClientRect().top - topAtFirst) <= 4) return;
      center();
    }, 800);
    return () => window.clearTimeout(t);
  }, [ref]);
}
