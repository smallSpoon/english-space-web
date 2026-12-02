"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { SAMPLE_WORDS } from "../../lib/data";
import { IELTS_WORDS, WORD_FRIENDS, FAM_LEVELS } from "../../lib/content";
import { totalOccurrences } from "../../lib/occurrences";
import { loadLocalWordCards, type WordCardEntry } from "../../lib/word-cards";
import { resolveWord } from "../../components/reader";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../lib/auth";
import SpeakButton from "../../components/SpeakButton";
import { HiddenDetails, TappableText } from "../../components/reader";
import { SourceCredit } from "../../components/SourceCredit";
import { useCenterOnOpen } from "../../lib/use-center-on-open";

type Fam = "unfamiliar" | "familiar" | "mastered";
const FAM_LABEL: Record<Fam, string> = { unfamiliar: "不熟悉", familiar: "熟悉", mastered: "已掌握" };
const LOCAL_KEY = "word_progress_local";

function loadLocal(): Record<string, Fam> {
  try { return JSON.parse(localStorage.getItem(LOCAL_KEY) ?? "{}"); } catch { return {}; }
}

export default function WordsPage() {
  const { user } = useAuth();
  const [mode, setMode] = useState<"en-zh" | "zh-en" | "listen" | "flip">("en-zh");
  const [revealed, setRevealed] = useState(false);
  const [idx, setIdx] = useState(0);
  const [query, setQuery] = useState("");
  const [theme, setTheme] = useState("全部");
  const [progress, setProgress] = useState<Record<string, Fam>>({});
  // 一打开，自测卡片就落在屏幕正中间（2026-12-02 用户要求，分级阅读同款）。
  const quizRef = useRef<HTMLElement | null>(null);
  useCenterOnOpen(quizRef);
  const [myCards, setMyCards] = useState<(WordCardEntry & { source: "账号" | "本机" })[]>([]);
  const [cardSort, setCardSort] = useState<"added" | "due">("due");
  const [cardMsg, setCardMsg] = useState("");
  const [saveMsg, setSaveMsg] = useState("");
  const [saveErr, setSaveErr] = useState("");

  const w = SAMPLE_WORDS[idx % SAMPLE_WORDS.length];

  useEffect(() => {
    if (!user) { setProgress(loadLocal()); return; }
    if (!supabase) { setProgress(loadLocal()); return; }
    supabase.from("word_progress").select("word,familiarity").eq("user_id", user.id).then(({ data, error }) => {
      if (error) { setSaveErr(`读取单词进度失败：${error.message}`); setProgress(loadLocal()); return; }
      const map: Record<string, Fam> = {};
      (data ?? []).forEach((r: any) => { map[r.word] = r.familiarity; });
      setProgress(map);
    });
  }, [user]);

  const loadMyCards = async () => {
    const local = loadLocalWordCards().map((e) => ({ ...e, source: "本机" as const }));
    if (!user || !supabase) { setMyCards(local); return; }
    const { data, error } = await supabase.from("review_items").select("item_key,step,due_at,created_at").eq("user_id", user.id).eq("item_type", "word").order("due_at", { ascending: true });
    if (error) { setCardMsg(`读取单词卡失败：${error.message}，先显示本机部分。`); setMyCards(local); return; }
    const byWord = new Map<string, (WordCardEntry & { source: "账号" | "本机" })>();
    for (const e of local) byWord.set(e.word, e);
    for (const r of data ?? []) byWord.set(String((r as any).item_key), { word: String((r as any).item_key), addedAt: String((r as any).created_at), step: (r as any).step ?? 0, dueAt: String((r as any).due_at), source: "账号" });
    setMyCards([...byWord.values()]);
  };
  useEffect(() => { loadMyCards(); }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const sortedCards = useMemo(() => {
    const arr = [...myCards];
    if (cardSort === "due") arr.sort((a, b) => a.dueAt.localeCompare(b.dueAt));
    else arr.sort((a, b) => b.addedAt.localeCompare(a.addedAt));
    return arr;
  }, [myCards, cardSort]);

  const mark = async (word: string, fam: Fam) => {
    setSaveErr(""); setSaveMsg("");
    const next = { ...progress, [word]: fam };
    setProgress(next);
    if (user && supabase) {
      const { error } = await supabase.from("word_progress").upsert(
        { user_id: user.id, word, familiarity: fam },
        { onConflict: "user_id,word" }
      );
      if (error) setSaveErr(`保存“${word}”失败：${error.message}`);
      else setSaveMsg(`“${word}”已保存到 Supabase：${FAM_LABEL[fam]}。`);
    } else {
      try { localStorage.setItem(LOCAL_KEY, JSON.stringify(next)); } catch {}
      setSaveMsg(`“${word}”已保存，仅本机（未登录，localStorage）。登录后可同步到 Supabase。`);
    }
  };

  const themes = useMemo(() => ["全部", ...Array.from(new Set(IELTS_WORDS.map((x: any) => x.theme)))], []);
  const filtered = useMemo(
    () =>
      IELTS_WORDS.filter((x: any) => {
        const q = query.trim().toLowerCase();
        if (theme !== "全部" && x.theme !== theme) return false;
        if (!q) return true;
        return (
          x.word.toLowerCase().includes(q) ||
          (x.meaning_zh ?? "").includes(query.trim()) ||
          (x.meaning_en ?? "").toLowerCase().includes(q)
        );
      }),
    [query, theme]
  );

  const famButtons = (word: string) => (
    <span className="flex gap-1 items-center flex-wrap">
      {(Object.keys(FAM_LABEL) as Fam[]).map((f) => (
        <button
          key={f}
          onClick={() => mark(word, f)}
          className={`text-xs rounded-full border px-2 py-0.5 ${progress[word] === f ? "bg-black text-white" : "bg-white"}`}
        >
          {FAM_LABEL[f]}
        </button>
      ))}
      {progress[word] && <span className="text-xs text-gray-500">当前：{FAM_LABEL[progress[word]]}</span>}
    </span>
  );

  return (
    <div>
      <h1 className="text-3xl font-bold">单词篇 · 认人法</h1>
      <p className="lede mt-2">
        第二篇 · 单词：记单词，就是认人。浪叶轩特别篇的核心推导：你记住一个人，从来不是靠背他的身份证号。是先打个照面、多遇见几次、慢慢知道他的脾气和特征、再多和他交往——熟了，自然就记住了。单词完全一样。下面这套档案，就是把「认人」的每一步落成动作。
      </p>
      <div className="mt-3">
        <SourceCredit compact />
      </div>
      <div className="mt-4 rounded border-2 border-[#9A7414] bg-[#F5ECD2] p-4">
        <p className="text-xs font-bold tracking-widest text-[#9A7414]">先讲本质 · 底层逻辑</p>
        <p className="mt-1 text-sm leading-relaxed">
          单词篇的本质：记忆是关系，不是仓库。它和前后都连着：往前连发音篇——认人先听清名字（发音）和看清长相（拼读）；往后连阅读——分级读物负责让词反复来遇见你（i+1）；再往后连写作和听说——自己造句用出来才算真交往。
        </p>
      </div>
      <p className="mt-3 text-sm text-gray-700">个人特征 = 单词本身的特征：词形、发音、词根词缀、词性变化、常见搭配、易混词。不是学习者本人的特质。</p>
      <div className="mt-2 rounded border bg-white p-3 text-sm">
        <p className="font-bold">认人四级（熟悉度阶梯）：</p>
        <ul className="mt-1 space-y-1 text-gray-600">
          {FAM_LEVELS.map((f: any, i: number) => (
            <li key={i}><span className="font-bold text-black">{f.label}</span>：{f.hint}</li>
          ))}
        </ul>
        <p className="mt-1 text-gray-500">认人法五步：打招呼 → 重复遇见 → 渐渐熟悉 → 摸清单词本身的特征 → 多交往（自己造句用出来）。</p>
      </div>
      <p className="mt-1 aux">
        熟悉度保存：{user ? "已登录，保存到 Supabase word_progress 表。" : "未登录，仅保存在本机浏览器（localStorage），页面上标注“仅本机”。"}
      </p>
      {saveMsg && <p className="text-sm text-green-700 mt-1">{saveMsg}</p>}
      {saveErr && <p className="text-sm text-red-700 mt-1" role="alert">{saveErr}</p>}

      <h2 className="text-lg font-bold mt-6">认人法自测（2 个示例词）</h2>
      <div className="flex flex-wrap gap-2 mt-2">
        {(["en-zh", "zh-en", "listen", "flip"] as const).map((m) => (
          <button key={m} onClick={() => { setMode(m); setRevealed(false); }}
            className={`rounded-full border px-3 py-1 text-sm ${mode === m ? "bg-black text-white" : "bg-white"}`}>
            {m === "en-zh" ? "看英文想中文" : m === "zh-en" ? "看中文想英文" : m === "listen" ? "听音猜词" : "卡片翻转"}
          </button>
        ))}
      </div>
      <article ref={quizRef} className="rounded border bg-white p-4 mt-3">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-2xl">{mode === "zh-en" || mode === "listen" ? (revealed ? w.word : "？？？") : w.word}</span>
          <SpeakButton text={w.word} label="🔊 发音" />
          <span className="aux">{w.uk} / {w.us} · {w.pos}</span>
        </div>
        <p className="mt-2">{mode === "en-zh" ? (revealed ? w.zh : "先想想中文意思…") : mode === "zh-en" ? w.zh : mode === "listen" ? "先听发音猜词…" : (revealed ? w.zh : "？？？")}</p>
        <button onClick={() => setRevealed(!revealed)} className="mt-3 rounded border px-3 py-1 text-sm bg-white">
          {revealed ? "遮住" : "揭晓 / 翻转"}
        </button>
        {revealed && (
          <div className="mt-3 text-sm space-y-1">
            <p>英文释义：{w.en}</p>
            <p>常见搭配：{w.collocations.join("；")}</p>
            <p>同义词：{w.synonyms.join("、") || "—"}　反义词：{w.antonyms.join("、") || "—"}</p>
            {w.examples.map((e, i) => (
              <p key={i}>例句：<TappableText text={e.en} /><br />{e.zh}（{e.context}）</p>
            ))}
          </div>
        )}
        <div className="mt-3">{famButtons(w.word)}</div>
      </article>
      <button onClick={() => { setIdx(idx + 1); setRevealed(false); }} className="mt-4 rounded bg-black text-white px-4 py-2 text-sm">下一个词 →</button>
      <p className="mt-2 text-xs text-gray-500">自测区目前只有 2 个示例词（{SAMPLE_WORDS.map((w: any) => w.word).join("、")}），原空间的自测词库未随提取带出，见 README 缺口。</p>

      <h2 className="text-lg font-bold mt-8">认人档案（原空间 6 词）</h2>
      <p className="mt-1 text-sm text-gray-600">
        档案里的例句在原空间数据库中为空（6 词均未填例句），此处如实留空、未编造；个人数据（4 条错题、11 条进度标记）未迁移。
      </p>
      <div className="space-y-3 mt-3">
        {WORD_FRIENDS.map((f: any) => {
          const fam = FAM_LEVELS[f.familiarity ?? 0] ?? FAM_LEVELS[0];
          const occ = totalOccurrences(f.word);
          return (
            <article key={f.word} className="rounded border bg-white p-4">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="text-xl">{f.word}</span>
                <SpeakButton text={f.word} label="🔊 发音" />
                <span className="aux">{f.phonetic || "（原空间未填音标）"} · {f.meaning}</span>
                <span className="rounded-full bg-[#F5ECD2] px-2.5 py-0.5 text-[11px] font-bold text-[#9A7414]">
                  {fam.label} · 遇见 {f.encounter_count ?? 0} 次
                </span>
              </div>
              {f.personal_hook ? (
                <p className="mt-2 text-sm text-gray-700">单词本身的特征：{f.personal_hook}</p>
              ) : (
                <p className="mt-2 aux">单词本身的特征：原空间该档案未填。</p>
              )}
              {f.example_sentence ? (
                <p className="mt-1 text-sm">例句：{f.example_sentence}</p>
              ) : (
                <p className="mt-1 aux">例句：原空间该档案未填例句。</p>
              )}
              <p className="mt-1 aux">本空间出现记录：{occ} 次（分级阅读 / 每日三篇 / 长难句 / 写作打卡 / 兴趣阅读合计）。</p>
              <div className="mt-3">{famButtons(f.word)}</div>
            </article>
          );
        })}
      </div>

      <h2 className="text-lg font-bold mt-8">我的单词卡 · 待重复复习</h2>
      <p className="mt-1 text-sm text-gray-600">
        从任意单词卡点「加入单词卡」进来的词，按艾宾浩斯（当天 / 1 / 2 / 4 / 7 / 15 / 30 天）排复习。点词名回到单词卡；到期了去复习·错题页自测，答对延后、答错提前。
      </p>
      <div className="mt-2 flex flex-wrap gap-2 items-center text-sm">
        <button onClick={() => setCardSort("due")} className={`rounded-full border px-3 py-1 ${cardSort === "due" ? "bg-black text-white" : "bg-white"}`}>按下次复习排序</button>
        <button onClick={() => setCardSort("added")} className={`rounded-full border px-3 py-1 ${cardSort === "added" ? "bg-black text-white" : "bg-white"}`}>按加入时间排序</button>
        <button onClick={loadMyCards} className="rounded-full border px-3 py-1 bg-white">刷新</button>
        <span className="text-gray-500">共 {sortedCards.length} 个词</span>
      </div>
      {cardMsg && <p className="text-sm text-red-700 mt-1" role="alert">{cardMsg}</p>}
      {sortedCards.length === 0 ? (
        <p className="mt-2 text-sm text-gray-500">还没有加入的词。去阅读里点一个高于你等级的词，卡片里点「加入单词卡」，它就会出现在这里。</p>
      ) : (
        <div className="space-y-2 mt-3">
          {sortedCards.map((c) => {
            const r = resolveWord(c.word, []);
            const due = new Date(c.dueAt);
            const isDue = due.getTime() <= Date.now();
            return (
              <article key={c.word} className="rounded border bg-white p-3 flex flex-wrap items-center gap-3">
                <span className="text-lg font-bold"><TappableText text={c.word} /></span>
                {r.phonetic && <span className="text-sm text-gray-500">{r.phonetic}</span>}
                {r.zh && <span className="text-sm">{r.zh}</span>}
                <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${isDue ? "bg-[#C8432B] text-white" : "bg-[#F5ECD2] text-[#9A7414]"}`}>
                  {isDue ? "今天到期" : `下次复习 ${due.toLocaleDateString("zh-CN")}`}
                </span>
                <span className="text-xs text-gray-500">第 {c.step} 步 · {c.source}{c.source === "本机" ? "（仅本机）" : ""} · 加入于 {new Date(c.addedAt).toLocaleDateString("zh-CN")}</span>
              </article>
            );
          })}
        </div>
      )}

      <h2 className="text-lg font-bold mt-8">雅思 58 词专区</h2>
      <p className="mt-1 text-sm text-gray-600">
        来源：雅思单词空间（独立空间 ya-si-dan-ci-kong-jian），不是英语空间原创内容。共 58 词，分研究与方法 16、经济与社会 17、结构与过程 25。
      </p>
      <div className="flex flex-wrap gap-2 mt-3 items-center text-sm">
        <input className="rounded border px-3 py-1.5 text-sm w-56" placeholder="搜索单词 / 中文 / 英文释义…" value={query} onChange={(e) => setQuery(e.target.value)} />
        {themes.map((t) => (
          <button key={t} onClick={() => setTheme(t)} className={`rounded-full border px-3 py-1 ${theme === t ? "bg-black text-white" : "bg-white"}`}>{t}</button>
        ))}
        <span className="text-gray-500">共 {filtered.length} / 58 词</span>
      </div>
      <div className="space-y-3 mt-3">
        {filtered.map((x: any) => (
          <article key={x.word} className="rounded border bg-white p-4">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-xl">{x.word}</span>
              <SpeakButton text={x.word} label="🔊 发音" />
              <span className="aux">{x.phonetic_uk} / {x.phonetic_us} · {x.pos} · {x.theme}</span>
            </div>
            <p className="mt-2 text-sm">{x.meaning_zh}</p>
            <p className="text-sm text-gray-600"><TappableText text={x.meaning_en} /></p>
            <p className="text-sm mt-1 text-gray-600">
              {[x.prefix, x.root, x.suffix].filter(Boolean).join(" + ")}
              {x.etymology ? ` · 词源：${x.etymology}` : ""}
            </p>
            {x.mnemonic && <p className="text-sm mt-1 text-gray-600">记忆法：{x.mnemonic}</p>}
            <HiddenDetails label="搭配 / 同反义词 / 例句">
              <p className="text-sm">常见搭配：{(x.collocations ?? []).join("；")}</p>
              <p className="text-sm mt-1">同义词：{(x.synonyms ?? []).join("、") || "—"}　反义词：{(x.antonyms ?? []).join("、") || "—"}</p>
              {(x.examples ?? []).map((e: any, i: number) => (
                <p key={i} className="text-sm mt-1">例句：<TappableText text={e.en} />（{e.form ?? ""}）<br />{e.zh}（{e.context ?? ""}）</p>
              ))}
            </HiddenDetails>
            <div className="mt-3">{famButtons(x.word)}</div>
          </article>
        ))}
        {filtered.length === 0 && <p className="aux">没有匹配的词，换个关键词或主题试试。</p>}
      </div>
    </div>
  );
}
