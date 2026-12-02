"use client";

// 单词关联图 · 复习小游戏
// 一团词围着屏幕中间转（360° 缓慢旋转、有大有小、不是方方正正的
// 网格），点一个词先自己想意思，想起来再揭晓；卡片上点“认识”
// 这个词就从团里飞走，点“不认识”它留下来、并进艾宾浩斯复习。
//
// 词库来源（六档，来源选择器里都列出来，默认“本网站出现的单词”）：
//  - 本网站出现的单词：站内已有数据（lib/content.ts WORD_LEVEL，
//    等级来自每日三篇/写作打卡/分级阅读/兴趣阅读已有的级别标注，
//    不编造；无等级数据的词不在这团里）。定位是针对性复习——复习
//    的就是本站学过、出现过的词。
//  - 初中 / 高中 / 四级 / 六级 / 雅思：外部词表，ECDICT 开源英汉
//    词典（MIT）按考试标签筛选，见 lib/wordlists.ts 与
//    lib/content/wordlists/NOTICE.md；等级按词频对照估计，仅用于
//    筛选，页面上写明是估计。ECDICT 标签是“考纲相关词”，不是官方
//    考试大纲原文，页面上如实标注。
// 点“完整单词卡”走站内现成的 useWordTap：高于用户等级出完整卡，
// 等于/低于只给极简提示。等级筛选默认按用户在导航栏选的单词等级。
// 认识/不认识的记录接进站内已有系统，不改复习系统本身：
//  - 认识：word_progress familiarity=已掌握（登录走 Supabase，
//    未登录走本机 localStorage，和单词篇 mark() 同一套键）。
//  - 不认识：addWordCard() 进 review_items（艾宾浩斯 step 0，
//    当天到期），和单词卡“加入单词卡”同一个入口。

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { WORD_LEVEL } from "../../../lib/content";
import { WORD_LEVELS, readStoredLevel, useWordLevel, type WordLevel } from "../../../lib/word-level";
import { EXTERNAL_TIERS, frqToLevel, loadTier, type ExternalTierId } from "../../../lib/wordlists";
import { addWordCard } from "../../../lib/word-cards";
import { resolveWord, useWordTap, WordCardSheet, MinimalWordTip, type ResolvedWord } from "../../../components/reader";
import SpeakButton from "../../../components/SpeakButton";
import { speakText } from "../../../lib/speak";
import { supabase } from "../../../lib/supabase";
import { useAuth } from "../../../lib/auth";

const BATCH_SIZE = 60;
const LOCAL_PROGRESS_KEY = "word_progress_local";

type SourceId = "site" | ExternalTierId;
const SOURCE_LABEL: Record<SourceId, string> = {
  site: "本网站出现的单词",
  zk: "初中",
  gk: "高中",
  cet4: "四级",
  cet6: "六级",
  ielts: "雅思",
};

// 等级越高字越大（px，另加随机抖动，要有明显的大小差别）。
const LEVEL_SIZE: Record<string, number> = { A1: 15, A2: 18, B1: 21, B2: 25, C1: 29, C2: 33 };
const LEVEL_COLOR: Record<string, string> = {
  A1: "#6b7280",
  A2: "#4b5563",
  B1: "#1f2937",
  B2: "#9A7414",
  C1: "#C8432B",
  C2: "#7c2d12",
};

type PoolWord = { word: string; level: string; source: string; zh?: string; ph?: string };
type CloudWord = PoolWord & {
  x: number; // px，相对容器左上角
  y: number; // px，相对容器左上角
  size: number; // px 字号
};

// 确定性伪随机（同一批号撒出来的位置可复现，不闪烁）。
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function scatter(pool: PoolWord[], seed: number, size: number): CloudWord[] {
  const rand = mulberry32(seed);
  const arr = [...pool];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  const picked = arr.slice(0, BATCH_SIZE);
  // 字号按容器缩放（手机上等比缩小），等级越高字越大，另加随机抖动。
  const scale = Math.max(0.55, Math.min(1, size / 680));
  const items: CloudWord[] = picked.map((w) => {
    let s = (LEVEL_SIZE[w.level] ?? 21) * scale + (rand() - 0.5) * 6 * scale;
    if (w.word.length > 8) s *= 0.9; // 长词略收一点，少撞在一起
    return { ...w, angle: 0, radius: 0, x: 0, y: 0, size: Math.round(Math.max(11, Math.min(36, s))) };
  });
  // 大词先放：按字号从大到小排，逐个在容器里找不撞的位置（拒绝采样，
  // 按字号估算词的宽高盒）；随机 400 次找不到，就按环形逐格扫描，
  // 再找不到就把字号缩小一档重试，最小不小于 11px，不丢词、不叠词。
  const cx = size / 2, cy = size / 2, maxR = size * 0.44;
  const placed: { x: number; y: number; w: number; h: number }[] = [];
  const collides = (x: number, y: number, w: number, h: number) =>
    x - w / 2 < 4 || x + w / 2 > size - 4 || y - h / 2 < 4 || y + h / 2 > size - 4 ||
    placed.some((p) => Math.abs(p.x - x) < (p.w + w) / 2 + 6 && Math.abs(p.y - y) < (p.h + h) / 2 + 6);
  for (const it of [...items].sort((a, b) => b.size - a.size)) {
    let placedOk = false;
    for (let attempt = 0; attempt < 3 && !placedOk; attempt++) {
      const scaleDown = Math.pow(0.85, attempt);
      const fs = Math.max(11, Math.round(it.size * scaleDown));
      const w = fs * 0.68 * it.word.length + 10;
      const h = fs * 1.4;
      for (let t = 0; t < 400 && !placedOk; t++) {
        const ang = rand() * Math.PI * 2;
        const r = maxR * Math.pow(rand(), 0.6); // 越往里越密，整团集中在中间
        const x = cx + r * Math.cos(ang);
        const y = cy + r * Math.sin(ang);
        if (!collides(x, y, w, h)) {
          placed.push({ x, y, w, h });
          it.x = x; it.y = y; it.size = fs;
          placedOk = true;
        }
      }
      if (!placedOk) {
        // 环形逐格扫描：从外圈往里，每 15° 一个候选点。
        outer: for (let r = maxR; r >= 0; r -= 12) {
          for (let deg = 0; deg < 360; deg += 15) {
            const ang = (deg * Math.PI) / 180;
            const x = cx + r * Math.cos(ang);
            const y = cy + r * Math.sin(ang);
            if (!collides(x, y, w, h)) {
              placed.push({ x, y, w, h });
              it.x = x; it.y = y; it.size = fs;
              placedOk = true;
              break outer;
            }
          }
        }
      }
    }
    if (!placedOk) { it.x = cx; it.y = cy; } // 实在放不下就叠在正中间，不丢词
  }
  return items;
}

export default function WordGraphPage() {
  const { user } = useAuth();
  const { level: userLevel } = useWordLevel();
  const { activeWord, minimalTip, anchor, handleSelect } = useWordTap([]);
  const [source, setSource] = useState<SourceId>("site");
  const [tierPool, setTierPool] = useState<PoolWord[] | null>(null); // 外部词表加载后才有值
  const [tierLoading, setTierLoading] = useState(false);
  const [levelFilter, setLevelFilter] = useState<"全部" | WordLevel>("全部");
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1e9));
  const [paused, setPaused] = useState(false);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [batch, setBatch] = useState<CloudWord[]>([]);
  const [batchTotal, setBatchTotal] = useState(0);
  const [known, setKnown] = useState<Set<string>>(new Set());
  const [unknown, setUnknown] = useState<Set<string>>(new Set());
  const [gone, setGone] = useState<Set<string>>(new Set()); // 正在飞走淡出的词
  const [selected, setSelected] = useState<{ w: CloudWord; resolved: ResolvedWord } | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [msg, setMsg] = useState("");
  const goneTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const levelInit = useRef(false);
  const cloudRef = useRef<HTMLDivElement | null>(null);
  const [cloudSize, setCloudSize] = useState(680); // 容器实际边长，实测后按它排词

  // 等级筛选默认按用户在导航栏选的单词等级（只在首次挂载时跟一次）。
  useEffect(() => {
    if (!levelInit.current) { levelInit.current = true; setLevelFilter(readStoredLevel()); }
  }, []);

  // 站内词池（同步就有）：带等级数据的词。
  const sitePool: PoolWord[] = useMemo(
    () =>
      Object.entries(WORD_LEVEL)
        .map(([word, info]: [string, any]) => ({ word, level: info.level as string, source: info.source as string }))
        .sort((a, b) => a.word.localeCompare(b.word)),
    []
  );

  // 切到外部档位时按需加载词表 JSON（首屏不打包）。
  useEffect(() => {
    if (source === "site") { setTierPool(null); return; }
    let cancelled = false;
    setTierLoading(true);
    setTierPool(null);
    loadTier(source)
      .then((entries) => {
        if (cancelled) return;
        setTierPool(entries.map((e) => ({
          word: e.w,
          level: frqToLevel(e.frq),
          source: `${SOURCE_LABEL[source]}词表`,
          zh: e.zh || undefined,
          ph: e.ph || undefined,
        })));
      })
      .catch(() => { if (!cancelled) setTierPool([]); })
      .finally(() => { if (!cancelled) setTierLoading(false); });
    return () => { cancelled = true; };
  }, [source]);

  const pool: PoolWord[] = source === "site" ? sitePool : (tierPool ?? []);
  const filtered = useMemo(
    () => (levelFilter === "全部" ? pool : pool.filter((w) => w.level === levelFilter)),
    [pool, levelFilter]
  );

  // 实测容器边长（手机上比桌面小，词按实测尺寸排、字号等比缩）。
  useEffect(() => {
    const el = cloudRef.current;
    if (!el) return;
    const update = () => setCloudSize(el.clientWidth || 680);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // 换一批 / 换来源 / 换等级筛选 = 重新撒一团，分数清零。
  useEffect(() => {
    if (source !== "site" && tierPool === null) return; // 外部词表还在加载，等它
    const next = scatter(filtered, seed, cloudSize);
    setBatch(next);
    setBatchTotal(next.length);
    setKnown(new Set());
    setUnknown(new Set());
    setGone(new Set());
    setSelected(null);
    setMsg("");
  }, [filtered, seed, source, tierPool, cloudSize]);

  useEffect(() => () => { goneTimers.current.forEach(clearTimeout); }, []);

  const reviewed = known.size + unknown.size;
  const done = batchTotal > 0 && batch.length === 0; // 团里一个不剩 = 全认识了
  const spinning = !paused && !hoverPaused && !selected;

  const openWord = useCallback((w: CloudWord) => {
    setPaused(true);
    setRevealed(false);
    setSelected({ w, resolved: resolveWord(w.word, []) });
    speakText(w.word, 0.9); // 先听发音、自己想意思，意思先盖住
  }, []);

  const closeOverlay = useCallback(() => {
    setSelected(null);
    setPaused(false);
  }, []);

  const markKnown = useCallback(async (word: string) => {
    setKnown((prev) => new Set(prev).add(word));
    setUnknown((prev) => { const n = new Set(prev); n.delete(word); return n; });
    // 认识：写进 word_progress（familiarity=已掌握），和单词篇 mark() 同一套。
    if (user && supabase) {
      const { error } = await supabase.from("word_progress").upsert(
        { user_id: user.id, word, familiarity: "mastered" },
        { onConflict: "user_id,word" }
      );
      setMsg(error ? `“${word}”已记为认识，但保存失败：${error.message}` : `“${word}”认识 ✓ 已记为已掌握。`);
    } else {
      try {
        const cur = JSON.parse(localStorage.getItem(LOCAL_PROGRESS_KEY) ?? "{}");
        cur[word] = "mastered";
        localStorage.setItem(LOCAL_PROGRESS_KEY, JSON.stringify(cur));
        setMsg(`“${word}”认识 ✓ 已记为已掌握（仅本机，未登录）。`);
      } catch { setMsg(`“${word}”认识 ✓（本机保存失败）。`); }
    }
    // 先飞走淡出，再从团里拿掉。
    setGone((prev) => new Set(prev).add(word));
    goneTimers.current.push(setTimeout(() => {
      setBatch((b) => b.filter((x) => x.word !== word));
    }, 450));
    closeOverlay();
  }, [user, closeOverlay]);

  const markUnknown = useCallback(async (word: string) => {
    setUnknown((prev) => new Set(prev).add(word));
    setKnown((prev) => { const n = new Set(prev); n.delete(word); return n; });
    // 不认识：进艾宾浩斯复习（review_items，step 0 当天到期），和“加入单词卡”同一个入口。
    const res = await addWordCard(word, user?.id ?? null);
    setMsg(res.savedTo === "account"
      ? `“${word}”不认识，已加入单词卡，下次复习 ${new Date(res.entry.dueAt).toLocaleDateString("zh-CN")}（艾宾浩斯）。它留在团里，下一批还会遇见。`
      : `“${word}”不认识，已加入单词卡（仅本机，未登录），下次复习 ${new Date(res.entry.dueAt).toLocaleDateString("zh-CN")}。它留在团里，下一批还会遇见。`);
    closeOverlay();
  }, [user, closeOverlay]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const w of pool) c[w.level] = (c[w.level] ?? 0) + 1;
    return c;
  }, [pool]);

  const sourceCounts: Record<SourceId, number> = {
    site: sitePool.length,
    zk: 1598,
    gk: 3671,
    cet4: 3846,
    cet6: 5406,
    ielts: 5038,
  };

  return (
    <div>
      <style>{`
        @keyframes cloud-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes cloud-spin-rev { from { transform: rotate(0deg); } to { transform: rotate(-360deg); } }
        .cloud-rotor { animation: cloud-spin 240s linear infinite; }
        .cloud-word-inner { animation: cloud-spin-rev 240s linear infinite; display: inline-block; }
        .cloud-paused .cloud-rotor, .cloud-paused .cloud-word-inner { animation-play-state: paused; }
        .cloud-word { transition: opacity 0.45s ease; }
        .cloud-word.gone { opacity: 0; }
        @media (prefers-reduced-motion: reduce) {
          .cloud-rotor, .cloud-word-inner { animation: none; }
        }
      `}</style>

      <h1 className="text-3xl font-bold">单词关联图 · 复习小游戏</h1>
      <p className="lede mt-2">
        一团词围着屏幕中间慢慢转，有大有小，等级越高字越大。点一个词，先听发音、自己想意思，想起来再揭晓；认识的就飞走，不认识的留下来、进艾宾浩斯明天再见。悬停或点词时旋转会停，方便你点。
      </p>

      {/* 词库来源：六档 */}
      <div className="mt-4">
        <p className="text-sm font-bold">词库来源</p>
        <div className="mt-1 flex flex-wrap gap-2 text-sm">
          {(["site", ...EXTERNAL_TIERS.map((t) => t.id)] as SourceId[]).map((id) => (
            <button
              key={id}
              onClick={() => setSource(id)}
              className={`rounded-full border px-3 py-1.5 ${source === id ? "bg-black text-white" : "bg-white"}`}
            >
              {SOURCE_LABEL[id]}（{sourceCounts[id].toLocaleString()}）
            </button>
          ))}
        </div>
        <p className="mt-1 text-xs text-gray-500">
          {source === "site"
            ? `本网站出现的单词：站内已核实等级的 ${sitePool.length} 个词，复习的就是本站学过、出现过的词，针对性复习。`
            : `${SOURCE_LABEL[source]}词表：ECDICT 开源英汉词典（MIT）按 ${source} 考试标签筛选，共 ${sourceCounts[source].toLocaleString()} 词；标签是“考纲相关词”，不是官方考试大纲原文。等级按词频对照估计，仅用于筛选。`}
        </p>
      </div>

      {/* 等级筛选：默认按导航栏选的单词等级 */}
      <div className="mt-3">
        <p className="text-sm font-bold">等级筛选<span className="ml-2 text-xs font-normal text-gray-500">默认按导航栏选的单词等级（当前 {userLevel}），字越大、颜色越深 = 等级越高（A1 最小 → C2 最大）</span></p>
        <div className="mt-1 flex flex-wrap gap-1 items-center text-sm">
          {(["全部", ...WORD_LEVELS] as const).map((lv) => (
            <button
              key={lv}
              onClick={() => setLevelFilter(lv)}
              className={`rounded-full border px-3 py-1 text-xs ${levelFilter === lv ? "bg-black text-white" : "bg-white"}`}
            >
              {lv === "全部" ? `全部（${pool.length.toLocaleString()}）` : `${lv}（${counts[lv] ?? 0}）`}
            </button>
          ))}
        </div>
      </div>

      {/* 记分与控制 */}
      <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
        <span className="rounded-full bg-white border px-3 py-1">这批 {batchTotal} 个 · 已复习 {reviewed} · 认识 {known.size} · 不认识 {unknown.size}</span>
        <button onClick={() => setSeed(Math.floor(Math.random() * 1e9))} className="rounded-full bg-black text-white px-4 py-1.5 font-bold">换一批 ↻</button>
        <button onClick={() => setPaused(!paused)} className="rounded-full border px-4 py-1.5 bg-white font-bold">{paused ? "继续转 ▶" : "暂停旋转 ⏸"}</button>
      </div>
      {msg && <p className="mt-2 text-sm text-green-700">{msg}</p>}

      {tierLoading ? (
        <p className="mt-6 text-sm text-gray-500">正在加载{SOURCE_LABEL[source]}词表…</p>
      ) : (
        <>
          {/* 词团：整团旋转，词本身反向旋转保持正向可读 */}
          <div
            ref={cloudRef}
            className={`relative mx-auto mt-4 aspect-square w-full max-w-[680px] select-none ${spinning ? "" : "cloud-paused"}`}
            onMouseEnter={() => setHoverPaused(true)}
            onMouseLeave={() => setHoverPaused(false)}
            role="group"
            aria-label="单词云，缓慢旋转，点一个词开始复习"
          >
            <div className="cloud-rotor absolute inset-0">
              {batch.map((w) => {
                const isGone = gone.has(w.word);
                const isUnknown = unknown.has(w.word);
                return (
                  <div
                    key={w.word}
                    className={`cloud-word absolute ${isGone ? "gone" : ""}`}
                    style={{ left: `${w.x}px`, top: `${w.y}px`, transform: "translate(-50%, -50%)" }}
                  >
                    <button
                      onClick={() => openWord(w)}
                      className="cloud-word-inner cursor-pointer rounded-full px-1.5 py-0.5 font-bold hover:bg-[#F5ECD2] hover:underline"
                      style={{ fontSize: `${w.size}px`, color: LEVEL_COLOR[w.level] ?? "#1f2937", lineHeight: 1.2 }}
                      aria-label={`${w.word}（等级 ${w.level}），点开复习`}
                    >
                      {w.word}
                      {isUnknown && <span className="ml-1 align-middle text-[10px] font-black text-[#C8432B]">·待复习</span>}
                    </button>
                  </div>
                );
              })}
            </div>
            {batch.length === 0 && !done && (
              <p className="absolute inset-0 flex items-center justify-center text-sm text-gray-500">这一等级没有词，换个等级试试。</p>
            )}
          </div>

          {done && (
            <div className="mt-2 rounded border-2 border-[#9A7414] bg-[#F5ECD2] p-4 text-center">
              <p className="font-bold">这批复习完了 🎉 认识 {known.size}/{batchTotal} 个</p>
              <p className="mt-1 text-sm text-gray-600">不认识的已经进了艾宾浩斯复习，明天再见。想继续就换一批新的。</p>
              <button onClick={() => setSeed(Math.floor(Math.random() * 1e9))} className="mt-3 rounded-full bg-black text-white px-4 py-2 text-sm font-bold">换一批新的 ↻</button>
            </div>
          )}
        </>
      )}

      {/* 点词后的小游戏卡片：先想、再揭晓、再选认识/不认识 */}
      {selected && (
        <>
          <div className="fixed inset-0 z-40 bg-black/20" onClick={closeOverlay} aria-hidden="true" />
          <div className="fixed left-1/2 top-1/2 z-50 w-[min(92vw,420px)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border bg-white p-5 shadow-2xl" role="dialog" aria-label={`复习：${selected.w.word}`}>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black tracking-[0.14em] text-gray-500">先想想 · 再揭晓</span>
              <button onClick={closeOverlay} className="rounded-full border px-3 py-1 text-xs font-bold" aria-label="关闭">收起 ✕</button>
            </div>
            <div className="mt-2 flex items-center gap-2 flex-wrap">
              <span className="text-2xl font-bold">{selected.w.word}</span>
              <SpeakButton text={selected.w.word} label="🔊 读音" />
              <span className="rounded-full bg-[#F5ECD2] px-2 py-0.5 text-[11px] font-bold text-[#9A7414]">等级 {selected.w.level}（{selected.w.source}）</span>
              {(selected.w.ph ?? selected.resolved.phonetic) && <span className="text-gray-500">{selected.w.ph ?? selected.resolved.phonetic}</span>}
              {selected.resolved.pos && <span className="text-gray-500">{selected.resolved.pos}</span>}
            </div>
            {revealed ? (
              <div className="mt-3 text-sm space-y-1">
                {(selected.w.zh ?? selected.resolved.zh) ? (
                  <p className="text-base">{selected.w.zh ?? selected.resolved.zh}</p>
                ) : (
                  <p className="text-gray-500">暂无释义——这个词不在已提取的释义表里，没有现编意思。</p>
                )}
                {selected.resolved.f && <p className="text-gray-600">{selected.resolved.f}</p>}
                {selected.resolved.colloc && selected.resolved.colloc.length > 0 && <p className="text-gray-600">搭配：{selected.resolved.colloc.join("；")}</p>}
              </div>
            ) : (
              <p className="mt-3 text-sm text-gray-500">意思先盖住——自己想一想，想起来再点揭晓。</p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              {!revealed && (
                <button onClick={() => setRevealed(true)} className="rounded-full bg-black text-white px-4 py-2 text-sm font-bold">想起来了，看意思</button>
              )}
              {revealed && (
                <>
                  <button onClick={() => markKnown(selected.w.word)} className="rounded-full bg-[#2e7d32] text-white px-4 py-2 text-sm font-bold">认识 ✓（飞走）</button>
                  <button onClick={() => markUnknown(selected.w.word)} className="rounded-full bg-[#C8432B] text-white px-4 py-2 text-sm font-bold">不认识（留下复习）</button>
                </>
              )}
              <button
                onClick={(e) => { const el = e.currentTarget; closeOverlay(); setTimeout(() => handleSelect(selected.w.word, el), 0); }}
                className="rounded-full border px-4 py-2 text-sm font-bold bg-white"
              >
                看完整单词卡 →
              </button>
            </div>
            <p className="mt-2 text-xs text-gray-500">完整单词卡走站内现成的卡片：高于你等级出整卡（含词根、场景例句、加入单词卡），等于/低于只给极简提示。</p>
          </div>
        </>
      )}

      {/* 站内现成的单词卡（完整卡 / 极简提示，按等级分流），由“看完整单词卡”打开 */}
      <WordCardSheet active={activeWord} anchor={anchor} onClose={() => handleSelect(null)} />
      <MinimalWordTip tip={minimalTip} anchor={anchor} onClose={() => handleSelect(null)} />
    </div>
  );
}
