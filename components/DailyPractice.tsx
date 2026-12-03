"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { weekCycleDay } from "../lib/week-cycle";
import { shanghaiToday } from "../lib/interest-daily";
import { PRACTICE_SETS, type PracticeQuestion } from "../lib/content/practice-questions";
import { IELTS_WORDS } from "../lib/content";
import { loadLocalWordCards, type WordCardEntry } from "../lib/word-cards";
import { resolveWord } from "./reader";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/auth";
import AudioButton from "./AudioButton";
import SpeakButton from "./SpeakButton";

// “来吧，练习”——复习篇的每日 10 道小题（2026-12-03 用户要求）。
// 每天 10 道：先是你的“不认识”单词（单词卡里的词，考词义，最多 3 道），
// 再是随机语法题（手写题库，7 天 × 10 道，跟全站一周循环走）。
// 每道题干标等级 + 语法点，句子末尾附音频；选了立刻判对错，
// 答案与解析默认折着，点开再看；每道附易错分析。不存账号，就练。

type PracticeItem = {
  id: string;
  kind: "grammar" | "word";
  level: string;
  topic: string;
  stem: string;      // 语法：含 ____ 的句子；单词：单词本身
  phonetic?: string; // 单词题
  options: string[];
  answer: number;
  audio: string;     // 语法：完整正确句；单词：单词本身
  explain: string;
  pitfall: string;
};

// 词义只要第一义；去掉词首的词性前缀（n. / v. / adj. …）。
function firstMeaning(zh: string): string {
  const m = String(zh).match(/^[a-zA-Z]+\.\s+(.*)$/);
  const body = m ? m[1] : String(zh);
  return body.split(/[,，；;、]/)[0].trim();
}

// 确定性洗牌：同一天、同一个词，选项顺序不变。
function seededShuffle<T>(arr: T[], seed: string): T[] {
  const a = [...arr];
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  for (let i = a.length - 1; i > 0; i--) {
    h = (h * 1103515245 + 12345) >>> 0;
    const j = h % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// 从用户的单词卡里出词义题：最该复习的先出（按下次复习日排序），最多 3 道。
// 干扰项先取其他卡的意思，不够再用雅思 58 词的意思补。
function buildWordItems(
  cards: (WordCardEntry & { source: "账号" | "本机" })[],
  dateStr: string
): PracticeItem[] {
  const usable = cards
    .map((c) => ({ card: c, r: resolveWord(c.word, []) }))
    .filter((x) => x.r.hasGloss && x.r.zh && firstMeaning(x.r.zh));
  if (usable.length === 0) return [];
  usable.sort((a, b) => a.card.dueAt.localeCompare(b.card.dueAt));
  const picked = usable.slice(0, 3);
  const poolMeanings = usable.map((x) => firstMeaning(x.r.zh!));
  const ieltsMeanings = (IELTS_WORDS as any[])
    .map((w: any) => firstMeaning(String(w.meaning_zh ?? "")))
    .filter(Boolean);
  return picked.map(({ card, r }) => {
    const correct = firstMeaning(r.zh!);
    const distractPool = Array.from(new Set([...poolMeanings, ...ieltsMeanings])).filter((m) => m !== correct);
    const distractors = seededShuffle(distractPool, card.word + dateStr).slice(0, 3);
    const options = seededShuffle([correct, ...distractors], card.word + dateStr + "-opt");
    return {
      id: `word-${card.word}`,
      kind: "word" as const,
      level: r.wordLevel ?? "B1",
      topic: "单词·词义",
      stem: card.word,
      phonetic: r.phonetic ?? "",
      options,
      answer: options.indexOf(correct),
      audio: card.word,
      explain: `“${card.word}”的意思是：${correct}。${r.pos ? `词性 ${r.pos}。` : ""}`,
      pitfall: `另外三个选项是你正在记的其他词的意思，别记混了。认人法：先想这个词本身的特征（词形、发音、词根、搭配），再回想它在哪里出现过。`,
    };
  });
}

export default function DailyPractice() {
  const { user } = useAuth();
  const day = weekCycleDay();
  const dateStr = shanghaiToday();
  const [myCards, setMyCards] = useState<(WordCardEntry & { source: "账号" | "本机" })[]>([]);
  const [picks, setPicks] = useState<Record<string, number>>({});
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});

  const loadCards = useCallback(async () => {
    const local = loadLocalWordCards().map((e) => ({ ...e, source: "本机" as const }));
    if (!user || !supabase) { setMyCards(local); return; }
    const { data, error } = await supabase.from("review_items")
      .select("item_key,step,due_at,created_at")
      .eq("user_id", user.id).eq("item_type", "word").order("due_at", { ascending: true });
    if (error) { setMyCards(local); return; }
    const byWord = new Map<string, (WordCardEntry & { source: "账号" | "本机" })>();
    for (const e of local) byWord.set(e.word, e);
    for (const r of data ?? []) byWord.set(String((r as any).item_key), {
      word: String((r as any).item_key), addedAt: String((r as any).created_at),
      step: (r as any).step ?? 0, dueAt: String((r as any).due_at), source: "账号",
    });
    setMyCards([...byWord.values()]);
  }, [user]);

  useEffect(() => { loadCards(); }, [loadCards]);
  useEffect(() => {
    const onChange = () => { loadCards(); };
    window.addEventListener("esw-word-cards-changed", onChange);
    return () => window.removeEventListener("esw-word-cards-changed", onChange);
  }, [loadCards]);

  const { items, wordCount } = useMemo(() => {
    const grammar: PracticeItem[] = (PRACTICE_SETS[day - 1] ?? []).map((q: PracticeQuestion) => ({
      id: q.id, kind: "grammar" as const, level: q.level, topic: q.topic,
      stem: q.stem, options: q.options, answer: q.answer,
      audio: q.audio, explain: q.explain, pitfall: q.pitfall,
    }));
    const wordItems = buildWordItems(myCards, dateStr);
    const all = [...wordItems, ...grammar].slice(0, 10);
    return { items: all, wordCount: wordItems.length };
  }, [day, dateStr, myCards]);

  // 只按当天的题计分（换天后旧的选项不算数）。
  const answered = items.filter((it) => picks[it.id] !== undefined).length;
  const correct = items.filter((it) => picks[it.id] === it.answer).length;
  const done = items.length > 0 && answered >= items.length;
  const reset = () => { setPicks({}); setRevealed({}); };

  const [y, m, d] = dateStr.split("-").map(Number);

  return (
    <div className="rounded border bg-white p-4 mt-4">
      <p className="text-xs font-bold tracking-widest text-[#9A7414]">来吧，练习 · 每日 10 道</p>
      <h2 className="mt-1 font-bold text-xl">来吧，练习</h2>
      <p className="mt-1 text-sm text-gray-600">
        今天是 Day {day}（{m}月{d}日），共 10 道小题
        {wordCount > 0
          ? `：先是 ${wordCount} 道你“不认识”的单词（单词卡里的词，考词义），再是 ${10 - wordCount} 道随机语法题。`
          : `：全是随机语法题（你还没有单词卡，先去阅读或玩一玩里点“不认识”攒词，明天就有单词题了）。`}
        每道题干都标了等级和语法点，句子末尾能听音频；选了选项立刻判对错，答案与解析默认折着，点开再看。
      </p>
      <p className="mt-2 text-sm">已答 {answered}/{items.length} · 答对 {correct}</p>

      {items.length === 0 && (
        <p className="mt-3 text-sm text-gray-500">今天的题库是空的（题库文件还没写好），明天再来。</p>
      )}

      <div className="mt-2 space-y-3">
        {items.map((it, i) => {
          const picked = picks[it.id];
          const answeredQ = picked !== undefined;
          const isCorrect = picked === it.answer;
          return (
            <article key={it.id} className="rounded border p-3 text-sm">
              <p>
                <span className="font-bold">{i + 1}.</span>{" "}
                <span className="rounded-full bg-[#F5ECD2] px-2 py-0.5 text-[11px] font-bold text-[#9A7414]">{it.level}</span>{" "}
                <span className="text-gray-500 text-xs">{it.topic}</span>
              </p>
              {it.kind === "word" ? (
                <div className="flex items-center gap-3 flex-wrap mt-2">
                  <span className="text-xl font-bold">{it.stem}</span>
                  {it.phonetic && <span className="text-gray-500">{it.phonetic}</span>}
                  <SpeakButton text={it.stem} label="🔊 发音" />
                </div>
              ) : (
                <p className="mt-2">
                  <span className="en">{it.stem}</span>{" "}
                  <AudioButton text={it.audio} label="🔊 读句子" />
                </p>
              )}
              <div className="mt-2 flex flex-wrap gap-1.5">
                {it.options.map((op, oi) => {
                  const isPick = picked === oi;
                  const isAnswer = oi === it.answer;
                  return (
                    <button
                      key={oi}
                      type="button"
                      disabled={answeredQ}
                      onClick={() => setPicks({ ...picks, [it.id]: oi })}
                      className={`rounded-full px-3 py-1.5 text-xs font-bold ${it.kind === "grammar" ? "en" : ""} ${
                        answeredQ && isAnswer
                          ? "bg-green-700 text-white"
                          : answeredQ && isPick
                            ? "bg-[#C8432B] text-white"
                            : isPick
                              ? "bg-black text-white"
                              : "border border-gray-300 bg-white"
                      }`}
                    >
                      {op}
                    </button>
                  );
                })}
              </div>
              {answeredQ && (
                <p className="mt-2 text-xs">
                  {isCorrect ? "✓ 对了。" : `✗ 错了，正确答案是 ${it.options[it.answer]}。`}
                </p>
              )}
              {answeredQ && (
                <div className="mt-2">
                  <button
                    onClick={() => setRevealed({ ...revealed, [it.id]: !revealed[it.id] })}
                    className="rounded-full border px-3 py-1 text-xs bg-white"
                  >
                    {revealed[it.id] ? "收起答案与解析 ↑" : "答案与解析 ↓"}
                  </button>
                  {revealed[it.id] && (
                    <div className="mt-2 rounded bg-[#F7F3EB] p-3 text-sm">
                      <p><span className="font-bold">答案：</span>{it.options[it.answer]}</p>
                      <p className="mt-1"><span className="font-bold">解析：</span>{it.explain}</p>
                      <p className="mt-1"><span className="font-bold">易错：</span>{it.pitfall}</p>
                    </div>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>

      {done && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <p className="text-sm font-bold">今天练完了 🎉 答对 {correct}/{items.length} 个</p>
          <button onClick={reset} className="rounded-full border px-3 py-1.5 text-xs font-bold bg-white">
            重新练一次
          </button>
        </div>
      )}
    </div>
  );
}
