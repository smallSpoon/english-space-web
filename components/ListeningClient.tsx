"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { LISTEN_ITEMS, LISTEN_ZH, LONG_DAYS } from "../lib/content";
import { weekCycleDay } from "../lib/week-cycle";
import { HiddenDetails, WordCardSheet, MinimalWordTip, WordTokens, useWordTap } from "./reader";
import AudioButton from "./AudioButton";
import { speakText } from "../lib/speak";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/auth";

// Port of the original space's ListenPage (client/src/listen.tsx).
// 6 listening items, verbatim (original practice material, not real
// broadcasts — labelled as such on the page). Playback currently uses
// the device voice: the original's built-in per-sentence recordings are
// not yet migrated, and every play button says so. Quiz answers wrong
// go to the mistakes table automatically; correct answers count toward
// the two-in-a-row removal. Follow-up recording + speech-recognition
// scoring are included (browser capabilities, with honest fallbacks).

type ListenItem = {
  id: string; level: string; type: string; title: string; titleZh: string;
  intro: string; lines: { speaker?: string; text: string }[];
  quiz: { q: string; options: string[]; answer: number; explain: string }[];
  points: string[];
};

function RecordCompare({ target }: { target: string }) {
  const [recording, setRecording] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const supported = typeof window !== "undefined" && "MediaRecorder" in window && !!navigator.mediaDevices?.getUserMedia;

  const toggle = async () => {
    if (recording) { try { recRef.current?.stop(); } catch { /* done */ } return; }
    if (!supported) { setNote("此设备或浏览器不支持录音（需要麦克风权限与 MediaRecorder），不是你的操作问题。"); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
        setUrl((old) => { if (old) URL.revokeObjectURL(old); return URL.createObjectURL(blob); });
        setNote("录好了。对照三点：重读词有没有突出、谓语的时态尾音（-ed / -s）有没有读出来、长句有没有在从句边界停顿。");
      };
      recRef.current = rec;
      setNote("");
      rec.start();
      setRecording(true);
    } catch {
      setRecording(false);
      setNote("麦克风权限没拿到，录音启动失败。请检查浏览器麦克风权限，或先用跟读自评。");
    }
  };

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      <button type="button" onClick={toggle} aria-pressed={recording} className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${recording ? "bg-[#C8432B] text-white" : "bg-black text-white"}`}>{recording ? "⏹ 停止录音" : "🎙 录我的跟读"}</button>
      {url && <audio src={url} controls aria-label={`我跟读「${target.slice(0, 20)}」的录音回放`} className="h-9 max-w-full" />}
      {note && <p className="w-full text-xs leading-relaxed text-gray-600">{note}</p>}
    </div>
  );
}

type SRLike = {
  lang: string; interimResults: boolean; continuous: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  start: () => void; stop: () => void;
};
function getSRCtor(): (new () => SRLike) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => SRLike; webkitSpeechRecognition?: new () => SRLike };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}
const tokenize = (s: string) => s.toLowerCase().match(/[a-z']+/g) ?? [];
function assessReading(target: string, heard: string) {
  const t = tokenize(target);
  const h = tokenize(heard);
  const pool = new Map<string, number>();
  for (const w of h) pool.set(w, (pool.get(w) ?? 0) + 1);
  let hit = 0;
  const missed: string[] = [];
  for (const w of t) {
    const n = pool.get(w) ?? 0;
    if (n > 0) { pool.set(w, n - 1); hit += 1; } else missed.push(w);
  }
  return { score: t.length ? Math.round((hit / t.length) * 100) : 0, missed, heard };
}

function ReadingAssess({ target, onSave }: { target: string; onSave: (title: string, content: string) => void }) {
  const [listening, setListening] = useState(false);
  const [result, setResult] = useState<{ score: number; missed: string[]; heard: string } | null>(null);
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState(false);
  const recRef = useRef<SRLike | null>(null);

  const start = () => {
    if (listening) { try { recRef.current?.stop(); } catch { /* done */ } setListening(false); return; }
    const Ctor = getSRCtor();
    if (!Ctor) {
      setNote("此设备或浏览器不支持语音识别（需要支持 Web Speech API 的浏览器，如 Chrome / Edge），朗读测评这次做不了——可以改用上面的录音对比自评，不是你的操作问题。");
      return;
    }
    try {
      const rec = new Ctor();
      rec.lang = "en-US";
      rec.interimResults = false;
      rec.continuous = false;
      rec.onresult = (e) => {
        let txt = "";
        for (let i = e.resultIndex; i < e.results.length; i++) { const r = e.results[i]; if (r && r.isFinal) txt += r[0]?.transcript ?? ""; }
        if (txt.trim()) { setResult(assessReading(target, txt.trim())); setSaved(false); }
      };
      rec.onerror = (e) => {
        setListening(false);
        setNote(e.error === "not-allowed" ? "麦克风权限没拿到，测评启动失败，请改用录音对比自评。" : e.error === "no-speech" ? "没有听到声音，测评已停下——对着麦克风把整句读完再试一次。" : "识别这次没成功（可能网络或浏览器限制），请再试一次，或改用录音对比自评。");
      };
      rec.onend = () => setListening(false);
      recRef.current = rec;
      setNote("");
      setResult(null);
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
      setNote("测评启动失败，请改用录音对比自评。");
    }
  };

  return (
    <div className="mt-2">
      <button type="button" onClick={start} aria-pressed={listening} className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${listening ? "bg-[#C8432B] text-white" : "border border-gray-300 bg-white"}`}>
        {listening ? "⏹ 正在听你朗读…读完点这里停" : "📏 朗读测评：读出声，机器逐词比对"}
      </button>
      {note && <p className="mt-1 text-xs leading-relaxed text-[#C8432B]">{note}</p>}
      {result && (
        <div className="mt-2 rounded-lg bg-[#F7F3EB] p-3 text-[13px] leading-relaxed">
          <p><span className="font-bold">逐词命中率 {result.score}%</span>（机器把你的朗读转成文字后与原句逐词比对——衡量的是「读准了多少个词」，语调和流利度不在这个分数里，别把它当总分）。</p>
          <p className="en mt-1 text-gray-600">机器听到的：{result.heard}</p>
          {result.missed.length > 0
            ? <p className="mt-1">没读准 / 漏掉的词：<span className="en font-bold">{[...new Set(result.missed)].join(" · ")}</span>。</p>
            : <p className="mt-1 font-bold text-green-700">每个词都被机器听清了，这一遍读得很准。</p>}
          <button type="button" disabled={saved} onClick={() => { onSave("朗读测评", `原句：${target}\n命中率：${result.score}%\n机器听到：${result.heard}\n没读准的词：${[...new Set(result.missed)].join(", ") || "无"}`); setSaved(true); }}
            className="mt-2 rounded-full border px-3.5 py-1 text-xs font-bold bg-white disabled:opacity-40">{saved ? "已保存 ✓" : "保存这次测评"}</button>
        </div>
      )}
    </div>
  );
}

function ListenCard({
  it, done, onToggle, onLogMistake, onQuizCorrect, onSaveOutput,
}: {
  it: ListenItem;
  done: boolean;
  onToggle: (key: string, done: boolean) => void;
  onLogMistake: (q: ListenItem["quiz"][number], qi: number, oi: number) => void;
  onQuizCorrect: (q: ListenItem["quiz"][number], qi: number) => void;
  onSaveOutput: (title: string, content: string) => void;
}) {
  const [showText, setShowText] = useState(false);
  const [picks, setPicks] = useState<Record<number, number>>({});
  const [shadowIdx, setShadowIdx] = useState<number | null>(null);
  // Listening lines are reading text too: every word tappable, same
  // bottom-sheet card + auto-speak as the other readers.
  const { activeWord, minimalTip, anchor, handleSelect } = useWordTap([]);
  const key = `li-${it.id}`;
  const right = it.quiz.filter((q, i) => picks[i] === q.answer).length;
  const fullText = it.lines.map((l) => l.text).join(" ");
  const zh = LISTEN_ZH[it.id] ?? [];

  const pick = (qi: number, oi: number) => {
    setPicks({ ...picks, [qi]: oi });
    const q = it.quiz[qi]!;
    if (oi === q.answer) onQuizCorrect(q, qi);
    else onLogMistake(q, qi, oi);
  };

  return (
    <article className="rounded border bg-white p-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="en rounded-full bg-[#F5ECD2] px-2.5 py-0.5 text-[11px] font-bold text-[#9A7414]">{it.level}</span>
        <span className="rounded-full bg-[#EFE9DC] px-2.5 py-0.5 text-[11px] font-bold">{it.type}</span>
        <span className="rounded-full bg-[#EFE9DC] px-2.5 py-0.5 text-[11px] font-bold">本空间原创练习材料</span>
        <label className="ml-auto flex items-center gap-1.5 text-xs font-bold">
          <input type="checkbox" aria-label={`打卡：听完 ${it.title}`} checked={done} onChange={(e) => onToggle(key, e.target.checked)} className="h-4 w-4 accent-[#C8432B]" />
          听完打卡
        </label>
      </div>
      <h4 className="en mt-2 text-lg font-bold">{it.title}</h4>
      <p className="text-sm font-bold text-gray-600">{it.titleZh}</p>
      <p className="mt-1 text-[13px] leading-relaxed text-gray-600">{it.intro}</p>

      <div className="mt-3 flex flex-wrap gap-2">
        <AudioButton text={fullText} label="▶ 播放全篇（正常）" />
        <AudioButton text={fullText} label="🐢 慢速全篇" rate={0.55} />
        <button type="button" aria-expanded={showText} onClick={() => setShowText(!showText)} className="rounded-full border px-4 py-2 text-sm font-bold bg-white">{showText ? "收起原文 ↑" : "看原文 ↓"}</button>
      </div>

      {showText && (
        <div className="mt-3 space-y-1.5">
          {it.lines.map((l, i) => (
            <div key={i} className="rounded-lg bg-[#F7F3EB] px-3 py-2">
              <p className="en text-sm leading-relaxed">{l.speaker && <span className="mr-1.5 font-bold text-[#9A7414]">{l.speaker}:</span>}<WordTokens text={l.text} words={[]} activeKey={activeWord?.display.toLowerCase() ?? null} onSelect={handleSelect} /></p>
              <span className="mt-1 flex flex-wrap gap-1.5">
                <AudioButton text={l.text} label="🔊 这一句" />
                <AudioButton text={l.text} label="🐢 慢速" rate={0.55} />
                <button type="button" aria-expanded={shadowIdx === i} onClick={() => setShadowIdx(shadowIdx === i ? null : i)} className="rounded-full border bg-white px-2.5 py-0.5 text-[11px] font-bold">跟读这一句</button>
              </span>
              {shadowIdx === i && (
                <div className="mt-1">
                  <RecordCompare target={l.text} />
                  <ReadingAssess target={l.text} onSave={(t, c) => onSaveOutput(`${it.title} · ${t}`, c)} />
                </div>
              )}
            </div>
          ))}
          <HiddenDetails label="全文翻译 / 解析答案">
            <p className="text-sm leading-7">{zh.join("")}</p>
            <p className="mt-3 text-sm font-bold">逐句对照 · 原句 → 翻译 → 解析</p>
            <ol className="mt-1 list-decimal pl-5 space-y-1 text-sm">
              {it.lines.map((l, i) => (
                <li key={i}><span className="en">{l.speaker ? `${l.speaker}: ` : ""}<WordTokens text={l.text} words={[]} activeKey={activeWord?.display.toLowerCase() ?? null} onSelect={handleSelect} /></span> → {zh[i] ?? "（这句的翻译暂缺）"}</li>
              ))}
            </ol>
            <p className="mt-3 text-sm font-bold">解析答案</p>
            <ol className="mt-1 list-decimal pl-5 space-y-1 text-sm">
              {it.quiz.map((q, i) => (
                <li key={i}>第 {i + 1} 题答案：{q.options[q.answer] ?? ""} —— {q.explain}</li>
              ))}
            </ol>
          </HiddenDetails>
        </div>
      )}

      <WordCardSheet active={activeWord} anchor={anchor} onClose={() => handleSelect(null)} />
      <MinimalWordTip tip={minimalTip} anchor={anchor} onClose={() => handleSelect(null)} />

      <div className="mt-3 rounded-lg bg-[#EFE9DC] p-3">
        <p className="text-sm font-bold">听力理解 · 选一选（{right} / {it.quiz.length} 答对）</p>
        <div className="mt-2 space-y-3">
          {it.quiz.map((q, qi) => (
            <div key={qi}>
              <p className="text-[13px] font-bold">{qi + 1}. {q.q}</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {q.options.map((op, oi) => {
                  const picked = picks[qi] === oi;
                  return (
                    <button key={oi} type="button" onClick={() => pick(qi, oi)} aria-label={`第 ${qi + 1} 题选项：${op}`}
                      className={`en rounded-full px-3 py-1.5 text-xs font-bold ${picked && oi === q.answer ? "bg-green-700 text-white" : picked ? "bg-[#C8432B] text-white" : "border border-gray-300 bg-white"}`}>{op}</button>
                  );
                })}
              </div>
              {picks[qi] !== undefined && <p className="mt-1 text-xs leading-relaxed text-gray-600">{picks[qi] === q.answer ? "✓ 对了。" : "✗ 答错了，已自动记进错题本。"}{q.explain}</p>}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-3">
        <p className="text-sm font-bold">这一篇的听力要点（连回语法篇）</p>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-[13px] leading-relaxed text-gray-600">
          {it.points.map((p) => <li key={p}>{p}</li>)}
        </ul>
      </div>
    </article>
  );
}

function ShadowStudio({ onSaveOutput }: { onSaveOutput: (title: string, content: string) => void }) {
  // 7 天一周循环：默认选中今天那天（以前固定 Day 1）。选天的按钮都在，
  // 复习或超前跟读时自己点别的 Day。
  const [day, setDay] = useState(() => weekCycleDay());
  const { activeWord, minimalTip, anchor, handleSelect } = useWordTap([]);
  const d = (LONG_DAYS as any[])[day - 1] ?? (LONG_DAYS as any[])[0];
  return (
    <div className="rounded border bg-white p-4">
      <p className="text-xs font-bold tracking-widest text-[#9A7414]">口语跟读 · 整句影子跟读</p>
      <h3 className="mt-1 text-lg font-bold">拿长难句练嘴：听 → 跟 → 录 → 测</h3>
      <p className="mt-1 text-[13px] leading-relaxed text-gray-600">
        跟读的句子就用语法篇的每日长难句——拆过的句子读起来才知道在哪儿停顿：主干一口气读完，从句和修饰在边界处轻轻一顿。流程固定四步：① 听标准音（正常 + 慢速）→ ② 出声跟读 → ③ 录下来和标准音对比 → ④ 做朗读测评逐词验收。
      </p>
      <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="选长难句的天">
        {(LONG_DAYS as any[]).map((x: any) => (
          <button key={x.day} type="button" aria-pressed={day === x.day} onClick={() => setDay(x.day)}
            className={`rounded-full px-3 py-1.5 text-xs font-bold ${day === x.day ? "bg-black text-white" : "border border-gray-300 bg-white"}`}>Day {x.day} · {x.word?.w}</button>
        ))}
      </div>
      <div className="mt-3 space-y-3">
        {(d?.sentences ?? []).map((s: any, i: number) => (
          <div key={i} className="rounded-lg bg-[#F7F3EB] p-3">
            <p className="en text-sm leading-relaxed"><WordTokens text={s.en} words={[]} activeKey={activeWord?.display.toLowerCase() ?? null} onSelect={handleSelect} /></p>
            <p className="mt-1 text-xs text-gray-600">主干：{s.backbone}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <AudioButton text={s.en} label="🔊 标准音（正常）" />
              <AudioButton text={s.en} label="🐢 慢速跟读" rate={0.55} />
            </div>
            <RecordCompare target={s.en} />
            <ReadingAssess target={s.en} onSave={(t, c) => onSaveOutput(`长难句 Day ${d.day} 第 ${i + 1} 句 · ${t}`, c)} />
          </div>
        ))}
      </div>
      <HiddenDetails label="全文翻译 / 解析答案">
        <p className="text-sm leading-7">{(d?.sentences ?? []).map((s: any) => s.translation).join("")}</p>
        <ol className="mt-2 list-decimal pl-5 space-y-1 text-sm">
          {(d?.sentences ?? []).map((s: any, i: number) => (
            <li key={i}><span className="en"><WordTokens text={s.en} words={[]} activeKey={activeWord?.display.toLowerCase() ?? null} onSelect={handleSelect} /></span> → {s.translation}（主干：{s.backbone}）</li>
          ))}
        </ol>
      </HiddenDetails>
      <WordCardSheet active={activeWord} anchor={anchor} onClose={() => handleSelect(null)} />
      <MinimalWordTip tip={minimalTip} anchor={anchor} onClose={() => handleSelect(null)} />
    </div>
  );
}

export default function ListeningClient() {
  const { user } = useAuth();
  const [level, setLevel] = useState("全部");
  const [doneSet, setDoneSet] = useState<Set<string>>(new Set());
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const loadDone = useCallback(async () => {
    if (supabase && user) {
      const { data } = await supabase.from("progress").select("key").eq("user_id", user.id).like("key", "li-%");
      setDoneSet(new Set((data ?? []).map((d: any) => d.key as string)));
      return;
    }
    try {
      const cur = JSON.parse(localStorage.getItem("esw-progress") ?? "[]") as string[];
      setDoneSet(new Set(cur.filter((k) => k.startsWith("li-"))));
    } catch { /* noop */ }
  }, [user]);
  useEffect(() => { loadDone(); }, [loadDone]);

  const toggle = async (key: string, next: boolean) => {
    const n = new Set(doneSet);
    if (next) n.add(key); else n.delete(key);
    setDoneSet(n);
    if (supabase && user) {
      if (next) await supabase.from("progress").upsert({ user_id: user.id, key, done: true, pillar: "listening" }, { onConflict: "user_id,key" });
      else await supabase.from("progress").delete().eq("user_id", user.id).eq("key", key);
      return;
    }
    try {
      const cur = new Set(JSON.parse(localStorage.getItem("esw-progress") ?? "[]") as string[]);
      if (next) cur.add(key); else cur.delete(key);
      localStorage.setItem("esw-progress", JSON.stringify([...cur]));
    } catch { /* noop */ }
  };

  const logMistake = async (it: ListenItem, q: ListenItem["quiz"][number], qi: number, oi: number) => {
    if (!supabase || !user) { setMsg("未登录：这道题答错了，但错题不会被保存。登录后自动记进错题本。"); return; }
    const question = `听力理解（${it.level}《${it.title}》）：${q.q}（选项：${q.options.join(" / ")}）`;
    const { error } = await supabase.from("mistakes").insert({
      user_id: user.id, source: "听力理解", question,
      user_answer: q.options[oi] ?? "", correct_answer: q.options[q.answer] ?? "",
      cause: null, consecutive_correct: 0,
    });
    if (error) setErr(`错题保存失败：${error.message}`);
    else setMsg("答错了，已自动记进错题本。");
  };

  const quizCorrect = async (it: ListenItem, q: ListenItem["quiz"][number]) => {
    if (!supabase || !user) return;
    const prefix = `听力理解（${it.level}《${it.title}》）：${q.q}`;
    const { data } = await supabase.from("mistakes").select("id,consecutive_correct").eq("user_id", user.id).like("question", `${prefix}%`);
    for (const m of data ?? []) {
      const next = (m.consecutive_correct ?? 0) + 1;
      if (next >= 2) await supabase.from("mistakes").delete().eq("id", m.id);
      else await supabase.from("mistakes").update({ consecutive_correct: next }).eq("id", m.id);
    }
    if ((data ?? []).length > 0) setMsg("这道题之前错过，这次答对记一次（连续两次出本）。");
  };

  const saveOutput = async (title: string, content: string) => {
    if (!supabase || !user) { setMsg("未登录：朗读测评结果不会被保存。登录后可保存。"); return; }
    const { error } = await supabase.from("outputs").insert({
      user_id: user.id, kind: "listening", ref_key: "shadow", body: `${title}\n${content}`,
    });
    if (error) setErr(`保存测评失败：${error.message}`);
    else setMsg("朗读测评已保存到 outputs。");
  };

  const items = (LISTEN_ITEMS as ListenItem[]).filter((it) => level === "全部" || it.level === level);
  const heard = (LISTEN_ITEMS as ListenItem[]).filter((it) => doneSet.has(`li-${it.id}`)).length;

  return (
    <div>
      <div className="rounded border-2 border-[#9A7414] bg-white p-4">
        <p className="text-xs font-bold tracking-widest text-[#9A7414]">听说篇 · 耳朵和嘴不再掉队</p>
        <h3 className="mt-1 text-xl font-bold">先听懂，再说出</h3>
        <p className="mt-1 text-sm leading-relaxed text-gray-600">
          读写已经走了很远，听说从这里补齐。听力按 CEFR 分级（A1 对话 → C1 讲座）；口语走整句跟读：标准音（正常 + 慢速）→ 录音对比 → 朗读测评逐词验收。材料均为本空间原创练习文本（新闻体/讲座体是仿真实体裁的练习稿，不是真实播报），已听完 {heard} / {LISTEN_ITEMS.length} 篇。
        </p>
        <p className="mt-2 text-sm text-gray-600">
          播放说明：原空间的内置逐句录音尚未迁移，本页播放目前走设备语音（按钮旁标注「设备语音（内置录音缺失）」）；每日管线合成的新句子录音上线后会自动优先播放。
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="按级别筛听力材料">
          {["全部", "A1", "A2", "B1", "B2", "C1"].map((lv) => (
            <button key={lv} type="button" aria-pressed={level === lv} onClick={() => setLevel(lv)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${level === lv ? "bg-black text-white" : "border border-gray-300 bg-white"}`}>{lv}</button>
          ))}
          <Link href="/pronunciation" className="ml-auto rounded-full bg-[#F5ECD2] px-3.5 py-1.5 text-xs font-bold text-[#9A7414]">去发音篇 →</Link>
        </div>
      </div>
      {msg && <p className="text-sm text-green-700 mt-3">{msg}</p>}
      {err && <p className="text-sm text-red-700 mt-3" role="alert">{err}</p>}
      <div className="mt-4 space-y-4">
        {items.map((it) => (
          <ListenCard
            key={it.id}
            it={it}
            done={doneSet.has(`li-${it.id}`)}
            onToggle={toggle}
            onLogMistake={(q, qi, oi) => logMistake(it, q, qi, oi)}
            onQuizCorrect={(q) => quizCorrect(it, q)}
            onSaveOutput={saveOutput}
          />
        ))}
      </div>
      <div className="mt-6">
        <ShadowStudio onSaveOutput={saveOutput} />
      </div>
    </div>
  );
}
