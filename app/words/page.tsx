"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SAMPLE_WORDS } from "../../lib/data";
import { IELTS_WORDS, WORD_FRIENDS, FAM_LEVELS, WORD_LEVEL } from "../../lib/content";
import { EXTERNAL_TIERS, frqToLevel, loadTier } from "../../lib/wordlists";
import { totalOccurrences } from "../../lib/occurrences";
import { answerWordCard, loadLocalWordCards, type WordCardEntry } from "../../lib/word-cards";
import { resolveWord, slashPhonetic } from "../../components/reader";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../lib/auth";
import SpeakButton from "../../components/SpeakButton";
import { speakWord } from "../../lib/speak";
import { playTypewriterKey, unlockAudio } from "../../lib/sfx";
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
  // 单词卡就地复习（2026-12-03 用户要求）：复习篇里没有这些卡，跳过去
  // 也没东西可复习，所以直接在“我的单词卡”下面测到期的词，不跳页面。
  const [reviewQueue, setReviewQueue] = useState<(WordCardEntry & { source: "账号" | "本机" })[] | null>(null);
  const [reviewIdx, setReviewIdx] = useState(0);
  const [reviewRevealed, setReviewRevealed] = useState(false);
  const [reviewAnswered, setReviewAnswered] = useState(false);
  const [reviewMsg, setReviewMsg] = useState("");
  const [reviewStats, setReviewStats] = useState({ correct: 0, wrong: 0 });
  const [saveMsg, setSaveMsg] = useState("");
  const [saveErr, setSaveErr] = useState("");

  // 自测词池（2026-12-03 用户要求）：不再只有 2 个示例词，玩一玩的
  // 全部来源词池（站内 748 + 6 档去重后 8,732 词）都能出现；再加一个
  // 可选等级（全部 / A1–C2），默认全部、点等级只练该级。词池加载方式
  // 与玩一玩同一份（站内优先去重），等级按词频对照估计、仅用于筛选。
  type QuizPoolWord = { word: string; level: string; source: string; zh?: string; ph?: string };
  const [quizLevel, setQuizLevel] = useState("全部");
  const [quizPool, setQuizPool] = useState<QuizPoolWord[] | null>(null);
  const [quizOrder, setQuizOrder] = useState<string[]>([]);
  const sitePool = useMemo(
    () =>
      Object.entries(WORD_LEVEL)
        .map(([word, info]: [string, any]) => ({ word, level: info.level as string, source: info.source as string }))
        .sort((a, b) => a.word.localeCompare(b.word)),
    []
  );
  useEffect(() => {
    let cancelled = false;
    Promise.all(EXTERNAL_TIERS.map((t) => loadTier(t.id)))
      .then((lists) => {
        if (cancelled) return;
        const seen = new Map<string, QuizPoolWord>();
        for (const w of sitePool) seen.set(w.word.toLowerCase(), w);
        lists.forEach((entries, i) => {
          const label = `${EXTERNAL_TIERS[i].label}词表`;
          for (const e of entries) {
            const k = String(e.w).toLowerCase();
            if (seen.has(k)) continue;
            seen.set(k, { word: e.w, level: frqToLevel(e.frq), source: label, zh: e.zh || undefined, ph: e.ph || undefined });
          }
        });
        setQuizPool(Array.from(seen.values()));
      })
      .catch(() => { if (!cancelled) setQuizPool([]); });
    return () => { cancelled = true; };
  }, [sitePool]);
  const quizFiltered = useMemo(
    () => (quizPool ?? []).filter((w) => quizLevel === "全部" || w.level === quizLevel),
    [quizPool, quizLevel]
  );
  const quizCounts = useMemo(() => {
    const c: Record<string, number> = { "全部": (quizPool ?? []).length };
    for (const w of quizPool ?? []) c[w.level] = (c[w.level] ?? 0) + 1;
    return c;
  }, [quizPool]);
  // 听写区（2026-12-03 用户要求）：在认人法自测里加一块听写——听读音
  // 或看中文意思，打出对应英文单词；词池与自测同一份（全部来源
  // 8,732 词），跟上面等级选择走。显示与规则（2026-12-03 用户定稿，
  // 默认规则、不另加说明文字）：字母格一行（格数就是字母数），单词
  // 旁边一个小喇叭；听音模式下任意键/点一下先播发音（不打字），播过
  // 之后才正常打字；每打一个字母出打字机音效；打满自动提交；对了下
  // 一个词自动出现；第二次不对，单词下面的翻译自动揭开；再不对，
  // 自动换一个低一级的词，直到一次写对；写对后回到之前的词池（没
  // 选等级就任意等级随机出现，选了等级就出现该等级的词）。
  const [dictMode, setDictMode] = useState<"listen" | "zh">("listen");
  const [dictIdx, setDictIdx] = useState(0);
  // 降级补救词（三次不对后换的低一级词）。null = 正常词池。
  const [dictOverride, setDictOverride] = useState<string | null>(null);
  const [dictLetters, setDictLetters] = useState<string[]>([]);
  const boxRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [dictAttempts, setDictAttempts] = useState(0);
  const [dictState, setDictState] = useState<"typing" | "correct">("typing");
  // 听音模式：这词发音播过没有。没播过时任意键/点一下先播发音、不打字。
  const [dictHeard, setDictHeard] = useState(false);
  // 单词下面的翻译揭开没有：默认藏着，第二次不对自动揭开；
  // 看中文模式里中文就是提示，一开始就是可见的。
  const [dictTranslationShown, setDictTranslationShown] = useState(false);
  const [dictMsg, setDictMsg] = useState("");
  // 等级一切换（或词池刚加载完）就重新洗牌，从头开始。
  useEffect(() => {
    const arr = quizFiltered.map((w) => w.word);
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    setQuizOrder(arr);
    setIdx(0);
    setRevealed(false);
    // 听写区也从头开始。
    setDictIdx(0);
    setDictOverride(null);
    setDictLetters([]);
    setDictAttempts(0);
    setDictState("typing");
    setDictHeard(false);
    setDictTranslationShown(false);
    setDictMsg("");
  }, [quizFiltered]);

  // 把自测词解析成卡片要显示的内容：有核实过的详细数据（示例词 /
  // 雅思 58 词）就用详细的；只有词表 zh/ph 的词，就只显示词、音标、
  // 词性+第一义，搭配/例句等没有的不编造，揭晓区如实标“待核实”。
  // 词性+第一义的取法与玩一玩网标签同一套（词池 zh 自带词性，
  // 如 "n. 能力, 才干"，只要第一义；a. 归一化成 adj.）。
  // 抽成函数，供自测卡与听写区共用。
  const resolveQuizWord = useCallback((word: string) => {
    const sample = SAMPLE_WORDS.find((x: any) => x.word.toLowerCase() === word.toLowerCase());
    if (sample) {
      return { word: sample.word, phonetic: `${sample.uk} / ${sample.us}`, pos: sample.pos, zh: sample.zh, en: sample.en, collocations: sample.collocations, synonyms: sample.synonyms, antonyms: sample.antonyms, examples: sample.examples, level: "", source: "示例词" };
    }
    const ielts = IELTS_WORDS.find((x: any) => String(x.word ?? "").toLowerCase() === word.toLowerCase());
    if (ielts) {
      return { word: ielts.word, phonetic: `${ielts.phonetic_uk} / ${ielts.phonetic_us}`, pos: ielts.pos, zh: ielts.meaning_zh, en: ielts.meaning_en, collocations: ielts.collocations ?? [], synonyms: ielts.synonyms ?? [], antonyms: ielts.antonyms ?? [], examples: (ielts.examples ?? []).map((e: any) => ({ en: e.en, zh: e.zh, context: e.context ?? "" })), level: "", source: "雅思 58 词" };
    }
    const pool = (quizPool ?? []).find((x) => x.word.toLowerCase() === word.toLowerCase());
    const rw = resolveWord(word, []);
    let zh = pool?.zh || rw.zh || "";
    let pos = rw.pos || "";
    const m = String(zh).match(/^([a-zA-Z]+\.)\s+(.*)$/);
    if (m) { pos = m[1]; zh = m[2]; }
    if (pos === "a.") pos = "adj.";
    const meaning = String(zh).split(/[,，；;、]/)[0].trim();
    const ph = pool?.ph ? `/${pool.ph}/` : (rw.phonetic || "");
    return { word, phonetic: ph, pos, zh: meaning, en: "", collocations: [], synonyms: [], antonyms: [], examples: [], level: pool?.level ?? "", source: pool?.source ?? "" };
  }, [quizPool]);
  const w = useMemo(
    () => (quizOrder.length === 0 ? null : resolveQuizWord(quizOrder[idx % quizOrder.length])),
    [quizOrder, idx, resolveQuizWord]
  );
  // 听写区当前词：与自测同一词池、同一顺序，各走各的序号。
  // 三次不对降级时，dictOverride 会盖掉正常词池的词（低一级的补救词）。
  const dw = useMemo(
    () => {
      if (dictOverride) return resolveQuizWord(dictOverride);
      return quizOrder.length === 0 ? null : resolveQuizWord(quizOrder[dictIdx % quizOrder.length]);
    },
    [quizOrder, dictIdx, dictOverride, resolveQuizWord]
  );
  // 听写区：换到下一个词。答对后自动走这里；降级补救词答对了，
  // 清掉补救词、回到正常词池（没选等级就任意等级随机，选了等级
  // 就该等级），同时序号往前推一位。
  const nextDictWord = () => {
    setDictOverride(null);
    setDictIdx((i) => i + 1);
    setDictLetters([]);
    setDictAttempts(0);
    setDictState("typing");
    setDictHeard(false);
    setDictTranslationShown(false);
    setDictMsg("");
  };
  // 听写区：播这词的发音（小喇叭 / 任意键 / 点词区都走这里）。
  const playDictPronunciation = () => {
    if (!dw) return;
    speakWord(dw.word);
    setDictHeard(true);
  };
  // 听写区：再不对（第三次），换一个低一级的词，直到一次写对。
  // 等级顺序 A1 < A2 < B1 < B2 < C1 < C2；已经是 A1 就留在 A1 里换词。
  // 当前词的等级优先用词池里的等级（自测解析对示例词/雅思词会把
  // level 置空，不能直接用 dw.level）。
  const dropDictLevel = () => {
    if (!dw) return;
    const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
    const poolLv = (quizPool ?? []).find((x) => x.word.toLowerCase() === dw.word.toLowerCase())?.level ?? "";
    const cur = poolLv || (quizLevel !== "全部" ? quizLevel : "B1");
    const li = LEVELS.indexOf(cur);
    const lower = li <= 0 ? "A1" : LEVELS[li - 1];
    const candidates = (quizPool ?? []).filter((x) => x.level === lower && x.word.toLowerCase() !== dw.word.toLowerCase());
    const pick = candidates.length > 0 ? candidates[Math.floor(Math.random() * candidates.length)].word : null;
    if (!pick) {
      // 词池里实在没有更低等级的词（理论上不会，A1 词最多），
      // 就留在原词、机会重算，再打一次。
      setDictLetters([]);
      setDictAttempts(0);
      setDictMsg("");
      return;
    }
    setDictOverride(pick);
    setDictLetters([]);
    setDictAttempts(0);
    setDictState("typing");
    setDictHeard(false);
    setDictTranslationShown(false);
    setDictMsg("");
  };
  // 听写区：判答案。大小写不敏感；只比字母，连字符等不算。只判对错，不给提示。
  // 对了：绿一下，下一个词自动出现（不用点按钮）。第二次不对：单词下面
  // 的翻译自动揭开。再不对（第三次）：换一个低一级的词，直到一次写对。
  // 400 秒卡片已取消（用户 2026-12-03 改成降级换词）。
  const checkDictAnswer = (answer: string) => {
    if (dictState !== "typing" || !dw) return;
    const ans = answer.trim().toLowerCase().replace(/[^a-z]/g, "");
    if (!ans) return;
    const target = dw.word.toLowerCase().replace(/[^a-z]/g, "");
    if (ans === target) {
      setDictState("correct");
      setDictMsg("");
      return;
    }
    const next = dictAttempts + 1;
    setDictAttempts(next);
    setDictLetters([]);
    if (next === 2) {
      setDictTranslationShown(true);
      setDictMsg(`不对，还剩 ${3 - next} 次机会。`);
    } else if (next >= 3) {
      dropDictLevel();
    } else {
      setDictMsg(`不对，还剩 ${3 - next} 次机会。`);
    }
  };
  // 字母格输入：一格一字母。输一个字母自动跳下一格；占满自动提交；
  // 回车没占满也提交当前已打的字母；退格删上一个字母。
  // 每打一个字母出打字机音效（用户 2026-12-03）。
  const dictTarget = dw ? dw.word.toLowerCase().replace(/[^a-z]/g, "") : "";
  const dictLen = dictTarget.length;
  const handleBoxChange = (i: number, val: string) => {
    const chars = val.replace(/[^a-zA-Z]/g, "").toLowerCase().split("");
    const next = [...dictLetters];
    // 补到整词长度再判：之前只补到当前格（next.length <= i），
    // 导致打第一个字母时 next 只有 1 个元素、every 全非空为真，
    // 一个字母就当整词提交，当然永远是错的（用户 2026-12-03 报
    // “不管输入什么字母都是错的”）。补满 dictLen 后，只有全部
    // 格子都填满，every 才为真，才自动提交。
    while (next.length < dictLen) next.push("");
    if (chars.length === 0) {
      next[i] = "";
      setDictLetters(next);
      return;
    }
    void playTypewriterKey();
    chars.forEach((c, k) => { if (i + k < dictLen) next[i + k] = c; });
    setDictLetters(next);
    if (next.every((c) => c !== "")) {
      checkDictAnswer(next.join(""));
    } else {
      const nextIdx = Math.min(i + chars.length, dictLen - 1);
      boxRefs.current[nextIdx]?.focus();
    }
  };
  const handleBoxKeyDown = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    // 听音模式、还没听过这词：任意键先播发音，不打字（用户 2026-12-03，
    // 参考 Qwerty Learner“按任意键继续”）。播过之后才正常打字。
    // Tab / 修饰键放行（不拦截焦点移动）；看中文模式不用这道门
    // （中文提示已经可见，直接打）。
    if (dictMode === "listen" && !dictHeard) {
      if (e.key === "Tab" || e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault();
      playDictPronunciation();
      return;
    }
    if (e.key === "Backspace" && (dictLetters[i] ?? "") === "" && i > 0) {
      e.preventDefault();
      const next = [...dictLetters];
      next[i - 1] = "";
      setDictLetters(next);
      boxRefs.current[i - 1]?.focus();
    } else if (e.key === "Enter") {
      e.preventDefault();
      const ans = dictLetters.join("");
      if (ans) checkDictAnswer(ans);
    } else if (e.key === "ArrowLeft" && i > 0) {
      e.preventDefault();
      boxRefs.current[i - 1]?.focus();
    } else if (e.key === "ArrowRight" && i + 1 < dictLen) {
      e.preventDefault();
      boxRefs.current[i + 1]?.focus();
    }
  };
  // 听写区：切换听音 / 看中文。同一词、机会重算（换种考法重新来）。
  // 降级补救词不换（还是同一词），只把这词的状态重算。
  const switchDictMode = (m: "listen" | "zh") => {
    setDictMode(m);
    setDictLetters([]);
    setDictAttempts(0);
    setDictState("typing");
    setDictHeard(false);
    setDictTranslationShown(false);
    setDictMsg("");
  };
  // 答对了：格子绿一下（600ms），下一个词自动出现，不用点按钮。
  useEffect(() => {
    if (dictState !== "correct") return;
    const t = window.setTimeout(() => nextDictWord(), 600);
    return () => window.clearTimeout(t);
  }, [dictState]); // eslint-disable-line react-hooks/exhaustive-deps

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
  // 加卡后列表自动刷新（不用再点“刷新”）：单词卡弹窗里点「加入单词卡」
  // 会发 esw-word-cards-changed 事件，这里收到就重读列表。
  useEffect(() => {
    const onChange = () => { loadMyCards(); };
    window.addEventListener("esw-word-cards-changed", onChange);
    return () => window.removeEventListener("esw-word-cards-changed", onChange);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const sortedCards = useMemo(() => {
    const arr = [...myCards];
    if (cardSort === "due") arr.sort((a, b) => a.dueAt.localeCompare(b.dueAt));
    else arr.sort((a, b) => b.addedAt.localeCompare(a.addedAt));
    return arr;
  }, [myCards, cardSort]);

  // 今天到期的卡（下次复习日 <= 今天），只测这些。
  const dueCards = useMemo(
    () => myCards.filter((c) => new Date(c.dueAt).getTime() <= Date.now()),
    [myCards]
  );
  const reviewCard = reviewQueue !== null && reviewIdx < reviewQueue.length ? reviewQueue[reviewIdx] : null;
  const reviewWord = reviewCard ? resolveWord(reviewCard.word, []) : null;
  const startReview = () => {
    setReviewQueue([...dueCards]);
    setReviewIdx(0);
    setReviewRevealed(false);
    setReviewAnswered(false);
    setReviewMsg("");
    setReviewStats({ correct: 0, wrong: 0 });
  };
  const answerReview = async (correct: boolean) => {
    if (!reviewQueue) return;
    const card = reviewQueue[reviewIdx];
    const res = await answerWordCard(card.word, card.step, correct, user?.id ?? null);
    setReviewStats((s) => ({ correct: s.correct + (correct ? 1 : 0), wrong: s.wrong + (correct ? 0 : 1) }));
    setReviewMsg(
      res.error ??
      `已保存：${correct ? "答对" : "答错"}，进入第 ${res.step} 步，下次复习 ${new Date(res.dueAt).toLocaleDateString("zh-CN")}。`
    );
    setReviewAnswered(true);
    await loadMyCards();
  };
  const nextReviewCard = () => {
    setReviewIdx((i) => i + 1);
    setReviewRevealed(false);
    setReviewAnswered(false);
    setReviewMsg("");
  };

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
        第二篇 · 单词：记单词，就是认人。浪叶轩特别篇的核心推导：你记住一个人，从来不是靠背他的身份证号。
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

      <h2 className="text-lg font-bold mt-6">认人法自测</h2>
      <div className="flex flex-wrap gap-2 mt-2 items-center text-sm">
        {(["全部", "A1", "A2", "B1", "B2", "C1", "C2"] as const).map((lv) => (
          <button key={lv} onClick={() => setQuizLevel(lv)}
            className={`rounded-full border px-3 py-1 ${quizLevel === lv ? "bg-black text-white" : "bg-white"}`}>
            {lv === "全部" ? `全部（${(quizCounts["全部"] ?? 0).toLocaleString()}）` : `${lv}（${quizCounts[lv] ?? 0}）`}
          </button>
        ))}
        <span className="text-gray-500">
          {quizPool === null ? "词池加载中…" : quizOrder.length === 0 ? "该等级暂无词" : `共 ${quizOrder.length.toLocaleString()} 词 · 第 ${Math.min(idx + 1, quizOrder.length)} 个`}
        </span>
      </div>
      <div className="flex flex-wrap gap-2 mt-2">
        {(["en-zh", "zh-en", "listen", "flip"] as const).map((m) => (
          <button key={m} onClick={() => { setMode(m); setRevealed(false); }}
            className={`rounded-full border px-3 py-1 text-sm ${mode === m ? "bg-black text-white" : "bg-white"}`}>
            {m === "en-zh" ? "看英文想中文" : m === "zh-en" ? "看中文想英文" : m === "listen" ? "听音猜词" : "卡片翻转"}
          </button>
        ))}
      </div>
      {w === null ? (
        <p className="mt-3 text-sm text-gray-500">词池加载中，稍等一下…</p>
      ) : (
      <article ref={quizRef} className="rounded border bg-white p-4 mt-3">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-2xl">{mode === "zh-en" || mode === "listen" ? (revealed ? w.word : "？？？") : w.word}</span>
          <SpeakButton text={w.word} label="🔊 发音" />
          <span className="aux">{[w.phonetic, w.pos].filter(Boolean).join(" · ")}{w.level ? ` · ${w.level}` : ""}</span>
        </div>
        <p className="mt-2">{mode === "en-zh" ? (revealed ? (w.zh || "中文意思待核实") : "先想想中文意思…") : mode === "zh-en" ? (w.zh || "中文意思待核实") : mode === "listen" ? "先听发音猜词…" : (revealed ? (w.zh || "中文意思待核实") : "？？？")}</p>
        <button onClick={() => setRevealed(!revealed)} className="mt-3 rounded border px-3 py-1 text-sm bg-white">
          {revealed ? "遮住" : "揭晓 / 翻转"}
        </button>
        {revealed && (
          <div className="mt-3 text-sm space-y-1">
            {w.en ? <p>英文释义：{w.en}</p> : <p className="aux">英文释义：待核实。</p>}
            {w.collocations.length > 0 ? <p>常见搭配：{w.collocations.join("；")}</p> : <p className="aux">常见搭配：待核实。</p>}
            {(w.synonyms.length > 0 || w.antonyms.length > 0) ? (
              <p>同义词：{w.synonyms.join("、") || "—"}　反义词：{w.antonyms.join("、") || "—"}</p>
            ) : (
              <p className="aux">同义词 / 反义词：待核实。</p>
            )}
            {w.examples.length > 0 ? w.examples.map((e: any, i: number) => (
              <p key={i}>例句：<TappableText text={e.en} /><br />{e.zh}（{e.context}）</p>
            )) : <p className="aux">例句：待核实。</p>}
            {w.source ? <p className="aux">来源：{w.source}{w.level ? ` · 等级 ${w.level}（按词频对照估计，仅用于筛选）` : ""}。</p> : null}
          </div>
        )}
        <div className="mt-3">{famButtons(w.word)}</div>
      </article>
      )}
      <button onClick={() => { setIdx(idx + 1); setRevealed(false); }} className="mt-4 rounded bg-black text-white px-4 py-2 text-sm" disabled={quizOrder.length === 0}>下一个词 →</button>
      <p className="mt-2 text-xs text-gray-500">自测词池与玩一玩同一份（全部来源，站内词优先去重）；等级按词频对照估计，仅用于筛选。词表里的词只有词、音标、词性+第一义，搭配/例句等没有的不编造、标“待核实”；示例词与雅思 58 词有核实过的详细数据，照常全显示。</p>

      <h2 className="text-lg font-bold mt-8">听写区</h2>
      <div className="flex flex-wrap gap-2 mt-2">
        {(["listen", "zh"] as const).map((m) => (
          <button key={m} onClick={() => switchDictMode(m)}
            className={`rounded-full border px-3 py-1 text-sm ${dictMode === m ? "bg-black text-white" : "bg-white"}`}>
            {m === "listen" ? "听音写词" : "看中文写词"}
          </button>
        ))}
      </div>
      {dw === null ? (
        <p className="mt-3 text-sm text-gray-500">词池加载中，稍等一下…</p>
      ) : (
        <article className="rounded border bg-white p-4 mt-3">
          {/* 听写不用专门的提交按钮（用户 2026-12-03）：一格一字母，格数就是
              单词字母数，点格子出键盘、打满自动提交。对了下一个词自动出现，
              不用点按钮。单词旁边一个小喇叭；听音模式下任意键/点一下先播
              发音（不打字），播过之后才正常打字。 */}
          <div
            className="flex items-center gap-2 flex-wrap"
            onClick={() => {
              if (dictMode === "listen" && !dictHeard) playDictPronunciation();
              void unlockAudio();
              const firstEmpty = dictLetters.findIndex((c) => c === "");
              const idx = firstEmpty === -1 ? 0 : firstEmpty;
              boxRefs.current[Math.min(idx, dictLen - 1)]?.focus();
            }}
          >
            <div className="flex gap-1.5 flex-wrap">
              {Array.from({ length: dictLen }).map((_, i) => (
                <input
                  key={i}
                  ref={(el) => { boxRefs.current[i] = el; }}
                  value={dictLetters[i] ?? ""}
                  onChange={(e) => handleBoxChange(i, e.target.value)}
                  onKeyDown={(e) => handleBoxKeyDown(i, e)}
                  onFocus={(e) => { e.target.select(); void unlockAudio(); }}
                  disabled={dictState === "correct"}
                  className={`h-11 w-9 rounded border text-center text-lg ${dictState === "correct" ? "border-green-600 bg-green-50 text-green-700" : ""}`}
                  inputMode="text"
                  autoCapitalize="off"
                  autoCorrect="off"
                  autoComplete="off"
                  spellCheck={false}
                  aria-label={`第 ${i + 1} 个字母，共 ${dictLen} 个`}
                />
              ))}
            </div>
            <button
              type="button"
              aria-label="发音"
              onClick={(e) => { e.stopPropagation(); playDictPronunciation(); }}
              className="rounded-full border px-2.5 py-1 text-base leading-none bg-white"
            >🔊</button>
            {dictState === "correct" && <span className="text-green-700 font-bold">✓</span>}
          </div>
          {/* 单词下面的翻译：默认藏着（看中文模式里中文就是提示，直接显示）；
              第二次不对自动揭开。规则默认如此，不另加说明文字。 */}
          <p className={`mt-2 text-sm text-gray-700 transition-opacity ${(dictMode === "zh" || dictTranslationShown) ? "opacity-100" : "opacity-0 select-none"}`}>
            {dw.zh ? `${dw.pos ? `${dw.pos} ` : ""}${dw.zh}` : "中文意思待核实"}
          </p>
          {dictMsg && <p className="mt-2 text-sm text-red-700">{dictMsg}</p>}
        </article>
      )}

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
        从任意单词卡点「加入单词卡」进来的词，按艾宾浩斯（当天 / 1 / 2 / 4 / 7 / 15 / 30 天）排复习。点词名回到单词卡；到期了点下面的「开始复习」直接测，答对延后、答错提前。
      </p>
      <div className="mt-2 flex flex-wrap gap-2 items-center text-sm">
        <button onClick={() => setCardSort("due")} className={`rounded-full border px-3 py-1 ${cardSort === "due" ? "bg-black text-white" : "bg-white"}`}>按下次复习排序</button>
        <button onClick={() => setCardSort("added")} className={`rounded-full border px-3 py-1 ${cardSort === "added" ? "bg-black text-white" : "bg-white"}`}>按加入时间排序</button>
        <button onClick={loadMyCards} className="rounded-full border px-3 py-1 bg-white">刷新</button>
        <span className="text-gray-500">共 {sortedCards.length} 个词</span>
      </div>
      {cardMsg && <p className="text-sm text-red-700 mt-1" role="alert">{cardMsg}</p>}
      {reviewQueue === null && dueCards.length > 0 && (
        <button onClick={startReview} className="mt-3 rounded bg-black text-white px-4 py-2 text-sm">
          开始复习（{dueCards.length} 个到期）→
        </button>
      )}
      {reviewQueue !== null && (
        <div className="rounded border bg-white p-4 mt-3">
          {reviewCard && reviewWord ? (
            <>
              <div className="flex items-center gap-3 flex-wrap">
                <p className="text-sm text-gray-500">第 {reviewIdx + 1} / {reviewQueue.length} 个 · 答对 {reviewStats.correct} · 答错 {reviewStats.wrong}</p>
                <button onClick={() => setReviewQueue(null)} className="ml-auto rounded border px-2 py-0.5 text-xs bg-white">退出复习</button>
              </div>
              <div className="flex items-center gap-3 flex-wrap mt-3">
                <span className="text-2xl">{reviewCard.word}</span>
                <SpeakButton text={reviewCard.word} label="🔊 发音" />
                <span className="aux">{[reviewWord.phonetic, reviewWord.pos].filter(Boolean).join(" · ")}</span>
              </div>
              <p className="mt-2">{reviewRevealed ? (reviewWord.zh || "中文意思待核实") : "先想想中文意思…"}</p>
              {!reviewAnswered ? (
                reviewRevealed ? (
                  <div className="flex gap-2 mt-3 flex-wrap">
                    <button onClick={() => answerReview(true)} className="rounded bg-black text-white px-4 py-2 text-sm">答对了</button>
                    <button onClick={() => answerReview(false)} className="rounded border px-4 py-2 text-sm bg-white">答错了</button>
                  </div>
                ) : (
                  <button onClick={() => setReviewRevealed(true)} className="mt-3 rounded border px-4 py-2 text-sm bg-white">揭晓</button>
                )
              ) : (
                <>
                  <p className="mt-3 text-sm text-green-700">{reviewMsg}</p>
                  <button onClick={nextReviewCard} className="mt-3 rounded bg-black text-white px-4 py-2 text-sm">下一个词 →</button>
                </>
              )}
            </>
          ) : (
            <>
              <p className="text-lg font-bold">今天到期都复习完了 🎉</p>
              <p className="mt-1 text-sm">答对 {reviewStats.correct} 个 · 答错 {reviewStats.wrong} 个</p>
              <button onClick={() => { setReviewQueue(null); loadMyCards(); }} className="mt-3 rounded bg-black text-white px-4 py-2 text-sm">返回列表</button>
            </>
          )}
        </div>
      )}
      {reviewQueue === null && (sortedCards.length === 0 ? (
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
                {r.phonetic && <span className="text-sm text-gray-500">{slashPhonetic(r.phonetic)}</span>}
                {r.zh && <span className="text-sm">{r.zh}</span>}
                <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${isDue ? "bg-[#C8432B] text-white" : "bg-[#F5ECD2] text-[#9A7414]"}`}>
                  {isDue ? "今天到期" : `下次复习 ${due.toLocaleDateString("zh-CN")}`}
                </span>
                <span className="text-xs text-gray-500">第 {c.step} 步 · {c.source}{c.source === "本机" ? "（仅本机）" : ""} · 加入于 {new Date(c.addedAt).toLocaleDateString("zh-CN")}</span>
              </article>
            );
          })}
        </div>
      ))}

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
