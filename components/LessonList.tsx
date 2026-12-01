"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/auth";
import { VoiceTextarea } from "./VoiceInput";

export type Stage = { name: string; axiom: string; lessons: { key: string; title: string; logic: string }[] };

// Port of the original space's LessonList: each stage opens with its
// axiom; each lesson is "先问后讲" — Socratic questions first (guess
// in your own words, saved as a Q&A note), then the underlying logic,
// then "它和前面什么连上了". Done checkmarks persist to the `progress`
// table when logged in, otherwise to localStorage (labelled 仅本机).
export default function LessonList({
  stages,
  pillar,
  socratic,
  links,
}: {
  stages: Stage[];
  pillar: string;
  socratic: Record<string, string[]>;
  links: Record<string, string>;
}) {
  const { user } = useAuth();
  const [done, setDone] = useState<Set<string>>(new Set());
  const [guesses, setGuesses] = useState<Record<string, string>>({});
  const [savedQa, setSavedQa] = useState<Set<string>>(new Set());
  const [msg, setMsg] = useState<Record<string, string>>({});
  const [err, setErr] = useState("");

  const loadDone = useCallback(async () => {
    if (supabase && user) {
      const { data, error } = await supabase.from("progress").select("key").eq("user_id", user.id).eq("done", true);
      if (!error) setDone(new Set((data ?? []).map((d: any) => d.key as string)));
      return;
    }
    try {
      const cur = JSON.parse(localStorage.getItem("esw-progress") ?? "[]") as string[];
      setDone(new Set(cur));
    } catch { /* noop */ }
  }, [user]);

  useEffect(() => { loadDone(); }, [loadDone]);

  const toggle = async (key: string, next: boolean) => {
    const n = new Set(done);
    if (next) n.add(key); else n.delete(key);
    setDone(n);
    if (supabase && user) {
      if (next) {
        const { error } = await supabase.from("progress").upsert(
          { user_id: user.id, key, done: true, pillar },
          { onConflict: "user_id,key" }
        );
        if (error) setErr(`保存进度失败：${error.message}`);
      } else {
        const { error } = await supabase.from("progress").delete().eq("user_id", user.id).eq("key", key);
        if (error) setErr(`取消进度失败：${error.message}`);
      }
      return;
    }
    try {
      localStorage.setItem("esw-progress", JSON.stringify([...n]));
    } catch { /* noop */ }
  };

  const saveQa = async (lesson: { key: string; title: string }) => {
    const guess = (guesses[lesson.key] ?? "").trim();
    if (!guess) { setMsg({ ...msg, [lesson.key]: "先写一句自己的猜测再保存。" }); return; }
    setMsg({ ...msg, [lesson.key]: "" });
    if (!supabase || !user) {
      setMsg({ ...msg, [lesson.key]: "未登录：问答笔记只保存在本页，不会同步到账号。去登录后可保存。" });
      setSavedQa(new Set(savedQa).add(lesson.key));
      return;
    }
    const title = `问答笔记 · ${lesson.title}`;
    const body = `我的猜测：${guess}`;
    const { error: nErr } = await supabase.from("notes").insert({
      user_id: user.id, kind: "qa", title, body, ref_key: lesson.key,
    });
    if (nErr) { setMsg({ ...msg, [lesson.key]: `保存失败：${nErr.message}` }); return; }
    const { error: oErr } = await supabase.from("outputs").insert({
      user_id: user.id, kind: "qa", ref_key: lesson.key, body: `${title}\n${body}`,
    });
    if (oErr) { setMsg({ ...msg, [lesson.key]: `已存入 notes，但 outputs 保存失败：${oErr.message}` }); return; }
    setMsg({ ...msg, [lesson.key]: "已保存问答笔记到 notes 与 outputs。" });
    setSavedQa(new Set(savedQa).add(lesson.key));
  };

  return (
    <div className="space-y-6">
      {err && <p className="text-sm text-red-700" role="alert">{err}</p>}
      {stages.map((s) => (
        <section key={s.name}>
          <h3 className="font-bold text-lg">{s.name}</h3>
          <p className="mt-1 text-sm text-gray-600 border-l-[3px] border-[#9A7414] pl-3">{s.axiom}</p>
          <div className="mt-3 space-y-3">
            {s.lessons.map((l) => {
              const qs = socratic[l.key] ?? [];
              const link = links[l.key];
              return (
                <article key={l.key} className="rounded border bg-white p-4">
                  <div className="flex items-start gap-2">
                    <input
                      type="checkbox"
                      aria-label={`打卡：${l.title}`}
                      checked={done.has(l.key)}
                      onChange={(e) => toggle(l.key, e.target.checked)}
                      className="mt-1 h-4 w-4 shrink-0 accent-[#C8432B]"
                    />
                    <div className="min-w-0">
                      <h4 className="font-bold">{l.title}</h4>
                      {qs.length > 0 && (
                        <div className="mt-2">
                          <p className="text-sm font-bold">先追问 · 自己猜一猜再往下看：</p>
                          <ul className="mt-1 list-disc pl-5 space-y-1 text-sm text-gray-700">
                            {qs.map((q, i) => (
                              <li key={i}>{q}</li>
                            ))}
                          </ul>
                          <div className="mt-2">
                            <VoiceTextarea
                              value={guesses[l.key] ?? ""}
                              onValueChange={(v) => setGuesses({ ...guesses, [l.key]: v })}
                              ariaLabel={`我的猜测：${l.title}`}
                              rows={2}
                              placeholder="我的猜测（写一句自己的想法，保存为问答笔记）"
                              className="w-full rounded border px-3 py-2 text-sm"
                            />
                            <button
                              onClick={() => saveQa(l)}
                              className="mt-1 rounded-full border px-3 py-1 text-xs bg-white"
                            >
                              {savedQa.has(l.key) ? "已保存问答笔记 ✓" : "保存我的猜测"}
                            </button>
                            {msg[l.key] && <span className="ml-2 text-xs text-gray-600">{msg[l.key]}</span>}
                          </div>
                        </div>
                      )}
                      <p className="mt-2 text-sm leading-relaxed">
                        <span className="text-gray-500">底层逻辑：</span>
                        {l.logic}
                      </p>
                      {link && (
                        <p className="mt-1 text-sm text-gray-600">
                          <span className="text-gray-500">它和前面什么连上了：</span>
                          {link}
                        </p>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ))}
      {!user && (
        <p className="text-xs text-gray-500">未登录：课程打卡只保存在本机浏览器（仅本机）。登录后同步到账号。</p>
      )}
    </div>
  );
}
