"use client";

import { useCallback, useEffect, useState } from "react";
import { REVIEW_INTERVALS, nextReviewDate } from "../../lib/ebbinghaus";
import { REVIEW_CATALOG, catalogItemType, GRAMMAR_STAGES, PRON_STAGES, ESL_STAGES } from "../../lib/content";
import { supabase, isSupabaseConfigured } from "../../lib/supabase";
import { useAuth } from "../../lib/auth";
import { PlacementTest, StatsSection } from "../../components/PlacementTest";
import DailyPractice from "../../components/DailyPractice";
import { SourceCredit } from "../../components/SourceCredit";

type ReviewItem = {
  id: string;
  item_type: string;
  item_key: string;
  step: number;
  due_at: string;
};
type Mistake = {
  id: string;
  source: string;
  question: string;
  user_answer: string | null;
  correct_answer: string;
  cause: string | null;
  consecutive_correct: number;
  created_at: string;
};

const CATALOG_BY_KEY = new Map(REVIEW_CATALOG.map((c: any) => [c.key, c]));

export default function ReviewPage() {
  const { user } = useAuth();
  const [due, setDue] = useState<ReviewItem[]>([]);
  const [mistakes, setMistakes] = useState<Mistake[]>([]);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // mistake form
  const [mSource, setMSource] = useState("阅读理解");
  const [mQuestion, setMQuestion] = useState("");
  const [mUserAnswer, setMUserAnswer] = useState("");
  const [mCorrect, setMCorrect] = useState("");
  const [mCause, setMCause] = useState("meaning");

  const load = useCallback(async () => {
    if (!supabase || !user) { setDue([]); setMistakes([]); return; }
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);
    const { data: items, error: iErr } = await supabase
      .from("review_items")
      .select("id,item_type,item_key,step,due_at")
      .eq("user_id", user.id)
      .lte("due_at", todayEnd.toISOString())
      .order("due_at", { ascending: true });
    if (iErr) { setError(`读取 review_items 失败：${iErr.message}`); return; }
    setDue((items ?? []) as ReviewItem[]);
    const { data: ms, error: mErr } = await supabase
      .from("mistakes")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    if (mErr) { setError(`读取 mistakes 失败：${mErr.message}`); return; }
    setMistakes((ms ?? []) as Mistake[]);
  }, [user]);

  useEffect(() => { load(); }, [load]);

  const seedCatalog = async () => {
    setError(""); setMsg("");
    if (!supabase || !user) { setError("请先登录再加入复习目录。"); return; }
    setBusy(true);
    const { data: existing } = await supabase
      .from("review_items")
      .select("item_key")
      .eq("user_id", user.id);
    const have = new Set((existing ?? []).map((r: any) => r.item_key));
    const rows = REVIEW_CATALOG.filter((c: any) => !have.has(c.key)).map((c: any) => ({
      user_id: user.id,
      item_type: catalogItemType(c.kind),
      item_key: c.key,
      step: 0,
      due_at: new Date().toISOString(),
    }));
    if (rows.length === 0) { setMsg("复习目录已全部加入，无需重复添加。"); setBusy(false); return; }
    const { error: e } = await supabase.from("review_items").insert(rows);
    if (e) setError(`加入复习目录失败：${e.message}`);
    else setMsg(`已加入 ${rows.length} 项复习（长难句 28 / 语法 16 / 写作 31，共 75 项目录）。今日到期见下。`);
    setBusy(false);
    load();
  };

  const answer = async (item: ReviewItem, correct: boolean) => {
    setError(""); setMsg("");
    if (!supabase || !user) return;
    const { step, dueAt } = nextReviewDate(new Date(), item.step, correct);
    const { error: e } = await supabase
      .from("review_items")
      .update({ step, due_at: dueAt.toISOString() })
      .eq("id", item.id);
    if (e) { setError(`保存自测结果失败：${e.message}`); return; }
    setMsg(
      `已保存：${correct ? "答对" : "答错"}，进入第 ${step} 步，下次复习 ${dueAt.toLocaleDateString("zh-CN")}（间隔 ${REVIEW_INTERVALS[step]} 天）。`
    );
    load();
  };

  const addMistake = async () => {
    setError(""); setMsg("");
    if (!supabase || !user) { setError("请先登录再记错题。"); return; }
    if (!mQuestion.trim() || !mCorrect.trim()) { setError("原题和正确答案都要填。"); return; }
    const { error: e } = await supabase.from("mistakes").insert({
      user_id: user.id,
      source: mSource,
      question: mQuestion.trim(),
      user_answer: mUserAnswer.trim() || null,
      correct_answer: mCorrect.trim(),
      cause: mCause,
      consecutive_correct: 0,
    });
    if (e) { setError(`新增错题失败：${e.message}`); return; }
    setMsg("错题已保存到 mistakes 表。");
    setMQuestion(""); setMUserAnswer(""); setMCorrect("");
    load();
  };

  const markMistakeCorrect = async (m: Mistake) => {
    setError(""); setMsg("");
    if (!supabase || !user) return;
    const next = m.consecutive_correct + 1;
    if (next >= 2) {
      const { error: e } = await supabase.from("mistakes").delete().eq("id", m.id);
      if (e) { setError(`错题出本失败：${e.message}`); return; }
      setMsg("连续答对两次，该错题已出本（从 mistakes 表删除）。");
    } else {
      const { error: e } = await supabase.from("mistakes").update({ consecutive_correct: next }).eq("id", m.id);
      if (e) { setError(`记录答对失败：${e.message}`); return; }
      setMsg(`已记一次答对（连续 ${next} 次），再答对一次就出本。`);
    }
    load();
  };

  return (
    <div>
      <h1 className="text-3xl font-bold">复习·错题</h1>
      <p className="lede mt-2">
        第九篇 · 复习与测评：学过的，要按遗忘曲线再遇见。记忆不是仓库，是关系——而关系靠在对的时机重逢来维持。艾宾浩斯遗忘曲线说：学完后第 1、2、4、7、15、30 天各复习一次，记忆留存会一级级焊牢。本篇把单词卡、长难句、语法点、写作必用词全部排进同一套曲线；做错的题进错题本，按错因归类，连续答对两次才放行；再配定级测试和学习统计，让你随时知道自己在哪、错在哪一类。
      </p>
      <div className="mt-3">
        <SourceCredit compact />
      </div>
      <div className="rounded border bg-white p-4 mt-4">
        <h2 className="text-xl font-bold">复习间隔</h2>
        <p className="mt-2 text-sm">{REVIEW_INTERVALS.map((d) => `第 ${d} 天`).join(" → ")}</p>
      </div>
      {!isSupabaseConfigured && (
        <p className="mt-4 text-sm text-gray-600">Supabase 未配置（本地）：登录与保存不可用，上线（Vercel 已配环境变量）后可用。</p>
      )}
      {!user && isSupabaseConfigured && (
        <p className="mt-4 text-sm">
          未登录：复习进度与错题不会被保存。<a href="/login" className="underline">去登录 →</a>
        </p>
      )}
      {msg && <p className="text-sm text-green-700 mt-3">{msg}</p>}
      {error && <p className="text-sm text-red-700 mt-3" role="alert">{error}</p>}

      <div className="rounded border bg-white p-4 mt-4">
        <div className="flex items-center gap-3 flex-wrap">
          <h2 className="text-xl font-bold">今日到期（{user ? `${due.length} 项` : "登录后查看"}）</h2>
          {user ? (
            <button onClick={seedCatalog} disabled={busy} className="rounded border px-3 py-1 text-sm bg-white disabled:opacity-50">
              {busy ? "加入中…" : "加入今日复习目录（75 项）"}
            </button>
          ) : (
            <a href="/login" className="rounded border px-3 py-1 text-sm bg-white underline">登录后加入今日复习目录（75 项）→</a>
          )}
        </div>
        <p className="aux mt-1">
          原空间 75 项复习目录（长难句 28 / 语法 16 / 写作 31）。
          {!isSupabaseConfigured && "（本地 Supabase 未配置，按钮上线后可用。）"}
        </p>
      </div>

      {user && (
        <>
          <div className="rounded border bg-white p-4 mt-4">
            <div className="mt-3 space-y-3">
              {due.length === 0 && <p className="text-sm text-gray-600">今日无到期项目。</p>}
              {due.map((it) => {
                const cat: any = CATALOG_BY_KEY.get(it.item_key);
                return (
                  <article key={it.id} className="rounded border p-3 text-sm">
                    <p className="font-bold">{cat?.title ?? it.item_key}</p>
                    <p className="text-gray-500">类型 {it.item_type} · 第 {it.step} 步 · 到期 {new Date(it.due_at).toLocaleDateString("zh-CN")}</p>
                    {cat && <p className="mt-2 whitespace-pre-wrap">{cat.prompt}</p>}
                    {revealed[it.id] && cat && (
                      <p className="mt-2 whitespace-pre-wrap text-gray-700">答案：{cat.answer}</p>
                    )}
                    <div className="flex gap-2 mt-2 flex-wrap">
                      <button onClick={() => setRevealed({ ...revealed, [it.id]: !revealed[it.id] })} className="rounded border px-3 py-1 bg-white">
                        {revealed[it.id] ? "遮住答案" : "先答后看答案"}
                      </button>
                      <button onClick={() => answer(it, true)} className="rounded bg-black text-white px-3 py-1">答对了</button>
                      <button onClick={() => answer(it, false)} className="rounded border px-3 py-1 bg-white">答错了</button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </>
      )}

      <DailyPractice />

      {user && (
        <>
          <div className="rounded border bg-white p-4 mt-4">
            <h2 className="text-xl font-bold">错题本（{mistakes.length} 条）</h2>
            <div className="mt-3 space-y-2">
              <div className="flex flex-wrap gap-2 text-sm items-center">
                <select value={mSource} onChange={(e) => setMSource(e.target.value)} className="rounded border px-2 py-1.5">
                  {["阅读理解", "语法自测", "单词自测", "写作必用词缺失", "听力题", "复习错误"].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                <select value={mCause} onChange={(e) => setMCause(e.target.value)} className="rounded border px-2 py-1.5">
                  <option value="meaning">原因：词义</option>
                  <option value="grammar">原因：语法</option>
                  <option value="careless">原因：粗心</option>
                  <option value="forgot">原因：没记住</option>
                </select>
              </div>
              <input className="w-full rounded border px-3 py-2 text-sm" placeholder="原题" value={mQuestion} onChange={(e) => setMQuestion(e.target.value)} />
              <input className="w-full rounded border px-3 py-2 text-sm" placeholder="你的答案" value={mUserAnswer} onChange={(e) => setMUserAnswer(e.target.value)} />
              <input className="w-full rounded border px-3 py-2 text-sm" placeholder="正确答案" value={mCorrect} onChange={(e) => setMCorrect(e.target.value)} />
              <button onClick={addMistake} className="rounded bg-black text-white px-4 py-2 text-sm">新增错题</button>
            </div>
            <div className="mt-3 space-y-3">
              {mistakes.length === 0 && <p className="text-sm text-gray-600">暂无错题。</p>}
              {mistakes.map((m) => (
                <article key={m.id} className="rounded border p-3 text-sm">
                  <p><span className="font-bold">{m.source}</span> · 原因：{m.cause === "meaning" ? "词义" : m.cause === "grammar" ? "语法" : m.cause === "careless" ? "粗心" : "没记住"} · 连续答对 {m.consecutive_correct} 次</p>
                  <p className="mt-1">原题：{m.question}</p>
                  <p>你的答案：{m.user_answer ?? "—"}</p>
                  <p>正确答案：{m.correct_answer}</p>
                  <button onClick={() => markMistakeCorrect(m)} className="mt-2 rounded border px-3 py-1 bg-white">
                    这次答对了（两次出本）
                  </button>
                </article>
              ))}
            </div>
          </div>
        </>
      )}
      <div className="mt-6">
        <PlacementTest />
      </div>
      <div className="mt-6">
        <StatsSection
          totalLessons={
            GRAMMAR_STAGES.reduce((a: number, s: any) => a + s.lessons.length, 0) +
            PRON_STAGES.reduce((a: number, s: any) => a + s.lessons.length, 0) +
            ESL_STAGES.reduce((a: number, s: any) => a + s.lessons.length, 0)
          }
        />
      </div>
    </div>
  );
}
