"use client";

import { useEffect, useState } from "react";

// 页脚：访问人数 + 空间启动运行时间（2026-12-02 用户要求）。
// 运行时间：从网站首次上线 2026-12-01 23:18（Vercel 生产部署成功，
// 北京时间）起算，纯前端每秒算，不用数据库，SQL 没跑也能显示。
// 访问人数：Supabase site_stats 累计（见 supabase/site-stats.sql，
// 须在 Supabase SQL Editor 里跑一次才有数；没跑时这里显示 —）。
// 计数口径：每台设备每天只算一次（localStorage 按本地日期记），
// 所以是“人数”不是原始页面浏览量；刷新、当天重复打开不重复算。
// 自动化浏览器不计数（2026-12-03 用户要求“你测试都不算”）：
// 我跑浏览器实测用的是自动化浏览器（navigator.webdriver 为真），
// 那种访问只读总数显示、不 POST 计数，免得实测把人数刷上去；
// 真人用的浏览器 webdriver 为假，正常计数。
const LAUNCH = new Date("2026-12-01T23:18:00+08:00").getTime();

function uptimeParts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return {
    d: Math.floor(s / 86400),
    h: Math.floor((s % 86400) / 3600),
    m: Math.floor((s % 3600) / 60),
    sec: s % 60,
  };
}

// 页脚数字（访问人数、运行时间的天/时/分/秒）黑色加粗（2026-12-03 用户要求），
// 其余文字（访问人数、本站已运行、天、小时、分钟、秒）保持灰色细体不变。
function N({ children }: { children: React.ReactNode }) {
  return <span className="font-bold text-black">{children}</span>;
}

export default function SiteStats() {
  const [uptime, setUptime] = useState<ReturnType<typeof uptimeParts> | null>(null);
  const [visits, setVisits] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setUptime(uptimeParts(Date.now() - LAUNCH));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        // 自动化浏览器（我跑浏览器实测用的）只读数、不计数。
        const isAutomated =
          typeof navigator !== "undefined" && (navigator as any).webdriver === true;
        const now = new Date();
        const key = `site_visited_${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
        if (!isAutomated && !localStorage.getItem(key)) {
          const r = await fetch("/api/visit", { method: "POST" });
          const j = await r.json().catch(() => null);
          if (!cancelled && j && typeof j.visits === "number") {
            setVisits(j.visits);
            localStorage.setItem(key, "1");
            return;
          }
        }
        const r = await fetch("/api/visit");
        const j = await r.json().catch(() => null);
        if (!cancelled && j && typeof j.visits === "number") setVisits(j.visits);
      } catch {
        // 统计不可用时只留“—”，不影响页脚其他内容。
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <span>
      访问人数 <N>{visits === null ? "…" : visits}</N> · 本站已运行{" "}
      <N>{uptime === null ? "…" : uptime.d}</N> 天 <N>{uptime === null ? "…" : uptime.h}</N> 小时{" "}
      <N>{uptime === null ? "…" : uptime.m}</N> 分钟 <N>{uptime === null ? "…" : uptime.sec}</N> 秒
    </span>
  );
}
