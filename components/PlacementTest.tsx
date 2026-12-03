"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { PLACEMENT, LEVEL_ADVICE } from "../lib/content";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/auth";

// Port of the original space's PlacementTest + StatsSection (assess.tsx).
// 18 questions, A1–C2, 6 levels × 3. Estimate rule: a level counts when
// at least 2 of its 3 questions are right; the estimate is the highest
// such consecutive level. Saving the result writes to outputs
// (kind="placement"); it is never faked when logged out.
const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
const ROUTES: Record<string, string> = {
  map: "/map", ramp: "/reading", grammar: "/grammar", writing: "/writing", reading: "/interest",
};

export function PlacementTest() {
  const { user } = useAuth();
  // 自测模块默认折叠（2026-12-03 用户要求）：复习篇里它最长，不天天做，
  // 收起来只留标题，需要时再展开。
  const [open, setOpen] = useState(false);
  const [picks, setPicks] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [saved, setSaved] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const answered = Object.keys(picks).length;

  const perLevel = useMemo(() => {
    const map: Record<string, { right: number; total: number }> = {};
    for (const lv of LEVELS) map[lv] = { right: 0, total: 0 };
    PLACEMENT.forEach((q: any, i: number) => {
      const m = map[q.level]!;
      m.total += 1;
      if (picks[i] === q.answer) m.right += 1;
    });
    return map;
  }, [picks]);

  const estimate = useMemo(() => {
    let est = "A1 起步";
    for (const lv of LEVELS) {
      if ((perLevel[lv]?.right ?? 0) >= 2) est = lv;
      else break;
    }
    return est;
  }, [perLevel]);

  const advice = LEVEL_ADVICE[estimate] ?? LEVEL_ADVICE.A1;

  const save = async () => {
    setMsg(""); setErr("");
    if (!supabase || !user) { setErr("请先登录再保存定级结果。"); return; }
    const lines = LEVELS.map((lv) => `${lv}：${perLevel[lv]?.right ?? 0}/${perLevel[lv]?.total ?? 0}`).join(" · ");
    const { error } = await supabase.from("outputs").insert({
      user_id: user.id, kind: "placement", ref_key: "cefr",
      body: `定级测试结果 · ${estimate}\n估计级别：${estimate}。${advice?.can ?? ""}\n分项：${lines}\n建议：${advice?.advice ?? ""}`,
    });
    if (error) { setErr(`保存失败：${error.message}`); return; }
    setSaved(true);
    setMsg("定级结果已保存到 outputs。");
  };

  return (
    <div className="rounded border bg-white p-4">
      <div className="flex items-start gap-3 flex-wrap">
        <div>
          <p className="text-xs font-bold tracking-widest text-[#9A7414]">定级测试 · CEFR A1–C2 自测</p>
          <h3 className="mt-1 font-bold text-lg">先给自己定级，再往下学</h3>
        </div>
        <button onClick={() => setOpen(!open)} className="ml-auto rounded-full border px-3 py-1 text-xs bg-white shrink-0">
          {open ? "收起 ↑" : "展开 ↓"}
        </button>
      </div>
      {!open && (
        <p className="mt-1 text-sm text-gray-600">共 18 题（A1–C2 每级 3 题），点开做题，估计级别取连续过关的最高级。</p>
      )}
      {open && (
        <>
      <p className="mt-1 text-sm text-gray-600">
        共 18 题（A1–C2 每级 3 题：语法/词汇/阅读）。每级答对 2 题以上才算过关，估计级别取连续过关的最高级。
        这是自测，不是官方考试，级别只用来选材料（分级阅读、每日三篇的级别就按它选）。
      </p>
      <div className="mt-3 space-y-4">
        {PLACEMENT.map((q: any, i: number) => (
          <div key={i}>
            <p className="text-sm">
              <span className="rounded-full bg-[#F5ECD2] px-2 py-0.5 text-[11px] font-bold text-[#9A7414]">{q.level}</span>{" "}
              <span className="text-gray-500 text-xs">{q.skill}</span>{" "}
              <span className="en">{q.q}</span>
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {q.options.map((op: string, oi: number) => {
                const picked = picks[i] === oi;
                return (
                  <button
                    key={oi}
                    type="button"
                    onClick={() => setPicks({ ...picks, [i]: oi })}
                    className={`en rounded-full px-3 py-1.5 text-xs font-bold ${submitted && picked && oi === q.answer ? "bg-green-700 text-white" : submitted && picked ? "bg-[#C8432B] text-white" : picked ? "bg-black text-white" : "border border-gray-300 bg-white"}`}
                  >
                    {op}
                  </button>
                );
              })}
            </div>
            {submitted && (
              <p className="mt-1 text-xs leading-relaxed text-gray-600">
                {picks[i] === q.answer ? "✓ 对了。" : `✗ 正确答案：${q.options[q.answer]}。`}{q.explain}
              </p>
            )}
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          onClick={() => setSubmitted(true)}
          disabled={answered < PLACEMENT.length}
          className="rounded bg-black text-white px-4 py-2 text-sm disabled:opacity-50"
        >
          {answered < PLACEMENT.length ? `交卷（已答 ${answered}/${PLACEMENT.length}）` : "交卷，看估计级别"}
        </button>
        {submitted && (
          <p className="text-sm">
            估计级别：<span className="font-bold">{estimate}</span> · {advice?.can}
          </p>
        )}
      </div>
      {submitted && (
        <div className="mt-3 rounded bg-[#F7F3EB] p-3 text-sm">
          <p><span className="font-bold">分项：</span>{LEVELS.map((lv) => `${lv} ${perLevel[lv]?.right}/${perLevel[lv]?.total}`).join(" · ")}</p>
          <p className="mt-1"><span className="font-bold">建议：</span>{advice?.advice}</p>
          <p className="mt-2 flex flex-wrap gap-2">
            <Link href={ROUTES[advice?.tab] ?? "/map"} className="rounded-full bg-black px-3 py-1.5 text-xs font-bold text-white">
              {advice?.tabLabel} →
            </Link>
            <button onClick={save} disabled={saved || !user} className="rounded-full border px-3 py-1.5 text-xs font-bold bg-white disabled:opacity-50">
              {saved ? "已保存 ✓" : user ? "保存这次定级结果" : "登录后可保存结果"}
            </button>
          </p>
          {msg && <p className="mt-1 text-green-700">{msg}</p>}
          {err && <p className="mt-1 text-red-700" role="alert">{err}</p>}
        </div>
      )}
        </>
      )}
    </div>
  );
}

// Learning stats (original assess.tsx StatsSection, simplified for the
// web schema): counts from the user's own tables when logged in.
export function StatsSection({ totalLessons }: { totalLessons: number }) {
  const { user } = useAuth();
  const [stats, setStats] = useState<{ words: number; outputs: number; mistakes: number; items: number; done: number } | null>(null);
  const [err, setErr] = useState("");

  useMemo(() => {
    if (!supabase || !user) { setStats(null); return; }
    (async () => {
      const [w, o, m, it, d] = await Promise.all([
        supabase.from("word_progress").select("id", { count: "exact", head: true }).eq("user_id", user.id),
        supabase.from("outputs").select("id", { count: "exact", head: true }).eq("user_id", user.id),
        supabase.from("mistakes").select("id", { count: "exact", head: true }).eq("user_id", user.id),
        supabase.from("review_items").select("id", { count: "exact", head: true }).eq("user_id", user.id),
        supabase.from("progress").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("done", true),
      ]);
      if (w.error || o.error || m.error || it.error || d.error) {
        setErr("读取学习统计失败（Supabase 查询出错）。");
        return;
      }
      setStats({
        words: w.count ?? 0, outputs: o.count ?? 0, mistakes: m.count ?? 0,
        items: it.count ?? 0, done: d.count ?? 0,
      });
    })();
  }, [user]);

  return (
    <div className="rounded border bg-white p-4">
      <p className="text-xs font-bold tracking-widest text-[#9A7414]">学习统计</p>
      <h3 className="mt-1 font-bold text-lg">随时知道自己在哪、错在哪一类</h3>
      {!user ? (
        <p className="mt-2 text-sm text-gray-600">未登录：统计来自你的账号数据，<Link href="/login" className="underline">登录后查看</Link>。</p>
      ) : stats ? (
        <ul className="mt-2 text-sm space-y-1">
          <li>认人档案已标记单词：{stats.words} 个</li>
          <li>已保存的输出（费曼 / 问答 / 测评）：{stats.outputs} 条</li>
          <li>错题本在库：{stats.mistakes} 条（连续答对两次出本）</li>
          <li>复习目录已加入：{stats.items} 项（共 75 项）</li>
          <li>课程打卡已完成：{stats.done} / {totalLessons} 课（语法 17 + 发音 8 + 国外体系 9）</li>
        </ul>
      ) : (
        <p className="mt-2 aux">正在读取统计…</p>
      )}
      {err && <p className="mt-1 text-sm text-red-700" role="alert">{err}</p>}
    </div>
  );
}
