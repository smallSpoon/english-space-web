"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import SpeakButton from "./SpeakButton";
import AudioButton from "./AudioButton";
import { analyzePlainSentence, hasRoleSegmentation, type PlainSeg } from "../lib/plain-segment";
import { longTrunkSegments } from "../lib/long-segments";
import { findOccurrences, findExampleSentence } from "../lib/occurrences";
import { findCuratedSceneQuote, sceneQuoteSource, type SceneQuote } from "../lib/scene-quotes";
import { COMMON_GLOSS, GLOBAL_GLOSS, PHONICS_STAGES, WORD_FRIENDS, WORD_IPA, WORD_LEVEL, WORD_ROOT, IELTS_WORDS, type WordRootInfo } from "../lib/content";
import poolLevels from "../lib/content/pool-levels.json";
import poolGloss from "../lib/content/pool-gloss.json";
import { speakWord } from "../lib/speak";
import { useWordLevel, isAboveLevel, LEVEL_COLOR, type WordLevel } from "../lib/word-level";
import { loadWordExtra, sameRootWords, type WordExtra } from "../lib/word-extra";
import { sameFamilyWords } from "../lib/word-relations";
import { addWordCard, loadLocalWordCards, type WordCardEntry } from "../lib/word-cards";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/auth";

/**
 * Shared reading typography — the original space's rules, kept as-is
 * (client/src/theme.css + cleanread.tsx), only the page layout is
 * responsive. Original tokens: --bg #F7F3EB, --surface #FDFBF7,
 * --accent #C8432B, --gold #9A7414, --key-bg #F5ECD2.
 * - Clean body text; focus words are pills: pale gold bg + gold-brown
 *   text before tap, red bg + white text when lit. Normal weight, never bold.
 * - Predicate in clean text: bold + red underline — the original's
 *   PRED_WORD (cleanread.tsx), restored verbatim. An earlier website
 *   build had dropped the bold; the verbatim-copy instruction restores it.
 * - No visible buttons: translations / grammar / full-text translation are
 *   <details> (invisible entries), shown only on tap.
 * - Sentence dot: tapping the small "•" after a sentence selects the whole
 *   sentence — light red-tint block (rgba(200,67,43,0.08) + inset border),
 *   box-decoration-break: clone, same font size/line-height/weight as body.
 *   Inside a selected sentence only: subject gold, predicate red bg + white
 *   text, object/complement blue, clause light purple, modifier light green
 *   (same colour set as the sentence card).
 * - Plain-text sentences (daily, long, writing) carry no part/role data in
 *   the extraction, so the original's rule-based analyser
 *   (analyzePlainSentence, one-word-one-predicate) finds the backbone at
 *   render time; when it finds no predicate it returns one plain segment
 *   and the sentence gets only the light block — no colours invented.
 * - The same word in the text and in the word list shares one active state:
 *   tapping either lights both.
 */

export type FocusWord = {
  w: string;
  pos?: string;
  zh?: string;
  f?: string;
  phonetic?: string;
  colloc?: string[];
};

export const FOCUS_IDLE = "rounded-full bg-[#F5ECD2] text-[#9A7414] px-1.5 py-px cursor-pointer";
export const FOCUS_LIT = "rounded-full bg-[#C8432B] text-white px-1.5 py-px cursor-pointer";

// Role colours inside a selected sentence — original cleanread.tsx
// SENT_ROLE_STYLE, verbatim.
const ROLE_STYLE: Record<string, { backgroundColor?: string; color?: string }> = {
  subj: { backgroundColor: "rgba(217,180,74,0.45)" },
  pred: { backgroundColor: "#C8432B", color: "#fff" },
  obj: { backgroundColor: "rgba(64,120,200,0.35)" },
  clause: { backgroundColor: "rgba(140,100,220,0.16)" },
  mod: { backgroundColor: "rgba(60,160,110,0.15)" },
  plain: {},
};
const ROLE_CLASS = "rounded px-0.5 py-px [box-decoration-break:clone] [-webkit-box-decoration-break:clone]";

const SELECTED_STYLE = {
  backgroundColor: "rgba(200,67,43,0.08)",
  boxShadow: "inset 0 0 0 1px rgba(200,67,43,0.28)",
  boxDecorationBreak: "clone" as const,
  WebkitBoxDecorationBreak: "clone" as const,
};

export function SentRoleLegend() {
  const items: { role: string; label: string }[] = [
    { role: "subj", label: "主语" },
    { role: "pred", label: "谓语" },
    { role: "obj", label: "宾语 / 表语" },
    { role: "clause", label: "从句（整块）" },
    { role: "mod", label: "修饰语" },
  ];
  return (
    <p className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
      <span className="font-bold text-[var(--dim)]">原文里这句已整句托底，色块是：</span>
      {items.map((it) => (
        <span key={it.role} className="rounded px-2 py-0.5 font-bold" style={{ backgroundColor: ROLE_STYLE[it.role]?.backgroundColor, color: ROLE_STYLE[it.role]?.color ?? "#1a1a1a" }}>
          {it.label}
        </span>
      ))}
    </p>
  );
}

/** 紧凑版色块图例：只有五个色块 + 名字，没有说明句，供默认就显示色块的
 * 页面（长难句）放在页首一行；颜色与句子卡、原文色块同一套。 */
export function RoleLegendCompact() {
  const items: { role: string; label: string }[] = [
    { role: "subj", label: "主语" },
    { role: "pred", label: "谓语" },
    { role: "obj", label: "宾语 / 表语" },
    { role: "clause", label: "从句" },
    { role: "mod", label: "修饰语" },
  ];
  return (
    <p className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]" aria-label="主谓宾色块图例">
      {items.map((it) => (
        <span key={it.role} className="rounded px-2 py-0.5 font-bold" style={{ backgroundColor: ROLE_STYLE[it.role]?.backgroundColor, color: ROLE_STYLE[it.role]?.color ?? "#1a1a1a" }}>
          {it.label}
        </span>
      ))}
    </p>
  );
}

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Split text into segments, marking occurrences of any focus word. */
export function splitByFocusWords(text: string, words: FocusWord[]) {
  const names = words.map((w) => w.w).filter(Boolean).sort((a, b) => b.length - a.length);
  if (!names.length) return [{ text, focus: null as string | null }];
  const re = new RegExp(`\\b(${names.map(escapeRegExp).join("|")})\\b`, "gi");
  const out: { text: string; focus: string | null }[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push({ text: text.slice(last, m.index), focus: null });
    out.push({ text: m[0], focus: m[0].toLowerCase() });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), focus: null });
  return out;
}

/**
 * Word lookup — real extracted data only, never invented.
 * IPA priority: (1) this article's focus-word phonetic field, (2) WORD_IPA
 * (455 words' IPA), (3) the phonics stage-7 exception list (自然拼读阶段 7
 * 例外词速认 — the, was, said, of, … — whose notes carry the word's own
 * IPA, e.g. the → /ðə/), (4) a /…/ embedded in the word's own讲解句 f
 * (e.g. giant's f starts "发音 /ˈdʒaɪənt/ …"). If none of these has an
 * IPA, the card shows "音标待核对" — never an invented IPA.
 * Meaning priority: (1) focus-word list, (2) the 6-word 认人档案
 * (WORD_FRIENDS, meaning + personal_hook), (3) COMMON_GLOSS (139 common
 * words), (4) GLOBAL_GLOSS — the site-wide table built from every
 * article's own `gloss` dictionary (previously extracted but never
 * consulted), every focus word on the site, and the IELTS words, plus
 * EXTRA_GLOSS for the most frequent words still missing after that
 * (each checked against the Free Dictionary API / Wiktionary, 2026-12-02).
 * Inflected forms are looked up by stripping a suffix and checking the
 * base form in the same tables, including irregular forms (made → make,
 * built → build, took → take) — the old suffix-only lemmatiser missed
 * all of those.
 * A word with no entry still gets a card ("暂无释义") and is still spoken.
 */
/** 词表 zh 自带的词性前缀（如 "n. 能力, 才干"）→ 词性 + 第一义。
 * 与单词篇自测同一套取法；a. 归一化成 adj.。供词表词（玩一玩 8,732 词）
 * 在站内释义库里没有时，给完整卡补一个词性与第一义，不编造。 */
export function parseTierZh(zh: string): { pos: string; first: string } {
  const m = String(zh ?? "").match(/^([a-zA-Z]+\.)\s+(.*)$/);
  const pos = m ? (m[1] === "a." ? "adj." : m[1]) : "";
  const first = String(m ? m[2] : zh ?? "").split(/[,，；;、]/)[0].trim();
  return { pos, first };
}

export type ResolvedWord = {
  display: string; // as it appears in the text
  key: string; // lookup key (lowercase, base form when lemmatised)
  pos?: string;
  zh?: string;
  f?: string;
  phonetic?: string;
  colloc?: string[];
  wordLevel?: string;
  levelSource?: string;
  root?: WordRootInfo;
  /** Verified antonyms (IELTS 58 words only). The Wiktionary batch's
   * antonyms arrive through the word-extra loader in the card. */
  antonyms?: string[];
  ieltsExamples?: { en: string; zh: string; context?: string }[];
  isFocus: boolean;
  hasGloss: boolean;
  baseForm?: string; // present when display is an inflected form of key
  speakOk?: boolean; // set by the tap handler after calling speakWord
  speakNote?: string; // 播放说明（真人录音 / 合成语音 · 暂无真人录音）
  speakIsRecording?: boolean; // 这次播的是不是真人录音
  speakEntry?: { author: string; license: string; source: string }; // 录音署名（有录音时）
};

/** Irregular inflections attested in the site's articles (past / participle
 * / 3rd-person forms whose base the suffix rules cannot recover). */
const IRREGULAR_LEMMA: Record<string, string> = {
  built: "build", made: "make", gave: "give", given: "give", taken: "take", took: "take",
  kept: "keep", began: "begin", begun: "begin", ran: "run", went: "go", gone: "go",
  bought: "buy", grew: "grow", grown: "grow", seen: "see", saw: "see", taught: "teach",
  felt: "feel", left: "leave", lost: "lose", told: "tell", became: "become",
  brought: "bring", drank: "drink", drunk: "drink", drew: "draw", drawn: "draw",
  knew: "know", known: "know", sang: "sing", sung: "sing", spoke: "speak", spoken: "speak",
  wrote: "write", written: "write", chose: "choose", chosen: "choose", broke: "break",
  broken: "break", caught: "catch", slept: "sleep", spent: "spend", sent: "send",
  met: "meet", sat: "sit", won: "win", paid: "pay", sold: "sell", wore: "wear", worn: "wear",
  fell: "fall", fallen: "fall", rose: "rise", risen: "rise", ate: "eat", eaten: "eat",
  swam: "swim", swum: "swim", rang: "ring", rung: "ring", drove: "drive", driven: "drive",
  rode: "ride", ridden: "ride", flew: "fly", flown: "fly", hid: "hide", hidden: "hide",
  lay: "lie", lain: "lie", laid: "lay", shook: "shake", shaken: "shake", stole: "steal",
  stolen: "steal", woke: "wake", woken: "wake", bore: "bear", born: "bear", bit: "bite",
  bitten: "bite", blew: "blow", blown: "blow", forgave: "forgive", forgiven: "forgive",
  froze: "freeze", frozen: "freeze", got: "get", gotten: "get", hung: "hang", led: "lead",
  lent: "lend", lit: "light", meant: "mean", shone: "shine", shot: "shoot", shut: "shut",
  sank: "sink", sunk: "sink", tore: "tear", torn: "tear", threw: "throw", thrown: "throw",
  thought: "think", found: "find", held: "hold", stood: "stand", understood: "understand",
  dreamt: "dream", learnt: "learn", burnt: "burn",
  spelt: "spell", spilt: "spill", spoilt: "spoil", wound: "wind",
};

function lemmaCandidates(key: string): string[] {
  const out = [key];
  if (IRREGULAR_LEMMA[key]) out.push(IRREGULAR_LEMMA[key]);
  if (key.endsWith("'s")) out.push(key.slice(0, -2));
  if (key.endsWith("ies") && key.length > 3) out.push(`${key.slice(0, -3)}y`);
  if (key.endsWith("es") && key.length > 2) out.push(key.slice(0, -2));
  if (key.endsWith("s") && !key.endsWith("ss")) out.push(key.slice(0, -1));
  if (key.endsWith("ed") && key.length > 3) { out.push(key.slice(0, -2)); out.push(key.slice(0, -1)); }
  if (key.endsWith("ing") && key.length > 4) { out.push(key.slice(0, -3)); out.push(`${key.slice(0, -3)}e`); }
  if (key.endsWith("d") && key.length > 2) out.push(key.slice(0, -1));
  return [...new Set(out)];
}

/** IPA from a word's own讲解句, e.g. giant's f "发音 /ˈdʒaɪənt/ …". */
function extractIpa(text?: string): string | undefined {
  const m = String(text ?? "").match(/\/[^/\s][^/]*\//);
  return m ? m[0] : undefined;
}

/**
 * Word IPA from the phonics stage-7 exception list only (phG, 例外词速认).
 * Only this stage's notes are whole-word IPA (the → "/ðə/ 最高频"); other
 * stages' notes describe a letter combination (sh=/ʃ/), not the word, so
 * they must not be used as a word's IPA.
 */
const PHONICS_EXCEPTION_IPA: Record<string, string> = (() => {
  const m: Record<string, string> = {};
  for (const st of (PHONICS_STAGES as any[]) ?? []) {
    if (st?.id !== "phG") continue;
    for (const it of st?.items ?? []) {
      const w = String(it?.show ?? "").toLowerCase().trim();
      const mm = String(it?.note ?? "").match(/^\/([^/]+)\//);
      if (w && mm && !w.includes(" ")) m[w] = `/${mm[1]}/`;
    }
  }
  return m;
})();

function lookupPhonetic(cands: string[], explicit?: string, f?: string): string | undefined {
  if (explicit) return explicit;
  for (const cand of cands) {
    const ipa = (WORD_IPA as Record<string, any>)[cand]?.[0] as string | undefined;
    if (ipa) return ipa;
  }
  for (const cand of cands) {
    if (PHONICS_EXCEPTION_IPA[cand]) return PHONICS_EXCEPTION_IPA[cand];
  }
  return extractIpa(f);
}

function resolveWordBase(display: string, focusWords: FocusWord[]): ResolvedWord {
  const key = display.toLowerCase();
  const focus = focusWords.find((w) => w.w.toLowerCase() === key);
  if (focus) {
    // Focus words previously returned before WORD_IPA was ever consulted,
    // so giant (no phonetic field, IPA only inside its f) had no IPA.
    return { display, key, pos: focus.pos, zh: focus.zh, f: focus.f, phonetic: lookupPhonetic([key], focus.phonetic, focus.f), colloc: focus.colloc, isFocus: true, hasGloss: Boolean(focus.zh) };
  }
  const friend = (WORD_FRIENDS as any[]).find((w: any) => String(w.word ?? "").toLowerCase() === key);
  if (friend) {
    return { display, key, zh: friend.meaning, f: friend.personal_hook || undefined, phonetic: lookupPhonetic(lemmaCandidates(key), friend.phonetic, friend.personal_hook), isFocus: false, hasGloss: Boolean(friend.meaning) };
  }
  for (const cand of lemmaCandidates(key)) {
    const g = (COMMON_GLOSS as Record<string, any>)[cand];
    if (g?.zh) {
      return {
        display, key: cand, pos: g?.pos, zh: g?.zh,
        phonetic: (WORD_IPA as Record<string, any>)[cand]?.[0] ?? PHONICS_EXCEPTION_IPA[cand],
        isFocus: false, hasGloss: true,
        baseForm: cand !== key ? cand : undefined,
      };
    }
  }
  // Site-wide fallback: every other article's focus words + per-article
  // gloss dictionaries + IELTS words (+ the checked EXTRA_GLOSS batch).
  for (const cand of lemmaCandidates(key)) {
    const g = (GLOBAL_GLOSS as Record<string, any>)[cand];
    if (g?.zh) {
      return {
        display, key: cand, pos: g?.pos, zh: g?.zh, f: g?.f, colloc: g?.colloc,
        phonetic: g?.phonetic ?? (WORD_IPA as Record<string, any>)[cand]?.[0] ?? PHONICS_EXCEPTION_IPA[cand],
        isFocus: false, hasGloss: true,
        baseForm: cand !== key ? cand : undefined,
      };
    }
  }
  // 词表释义兜底（用户 2026-12-03 20:06：A2 下长难句点 welcome 弹出的卡
  // 是“暂无释义”）：站内释义表（焦点词、朋友词、139 常用词、全站表）只
  // 覆盖约 800 词，welcome 这类常用词不在里面。词表（ECDICT 6 档，
  // 8,568 词）里有这些词的中英文释义与音标，lib/content/pool-gloss.json
  // 是静态表；站内释义优先，没有才用词表释义补。这样全站任何词卡点开
  // 都有释义，不再“暂无释义”。
  for (const cand of lemmaCandidates(key)) {
    const g = (poolGloss as Record<string, { pos?: string; zh?: string; ph?: string }>)[cand];
    if (g?.zh) {
      return {
        display, key: cand, pos: g.pos || undefined, zh: g.zh,
        phonetic: g.ph || ((WORD_IPA as Record<string, any>)[cand]?.[0] ?? PHONICS_EXCEPTION_IPA[cand]),
        isFocus: false, hasGloss: true,
        baseForm: cand !== key ? cand : undefined,
      };
    }
  }
  // IPA-only fallback: the word is pronounceable (WORD_IPA / phonics
  // exception list) but has no gloss anywhere — still "暂无释义", honestly.
  for (const cand of lemmaCandidates(key)) {
    const ipa = (WORD_IPA as Record<string, any>)[cand]?.[0] as string | undefined;
    const phIpa = PHONICS_EXCEPTION_IPA[cand];
    if (ipa || phIpa) {
      return {
        display, key: cand, phonetic: ipa ?? phIpa,
        isFocus: false, hasGloss: false,
        baseForm: cand !== key ? cand : undefined,
      };
    }
  }
  return { display, key, phonetic: lookupPhonetic(lemmaCandidates(key)), isFocus: false, hasGloss: false };
}


/** Attach the word's CEFR level (site data only — see WORD_LEVEL) and
 * verified root info (IELTS extract only — see WORD_ROOT). No level data
 * in the map means "等级待核对" (wordLevel stays undefined).
 * 词表等级兜底（用户 2026-12-03 19:18：分级阅读点 in 弹出的卡没有等级，
 * 明显错了）：站内 WORD_LEVEL 只有约 650 词（焦点词），in/the 这类
 * 常用词不在里面，所以卡上没有等级。词表（ECDICT 6 档，8,568 词）里
 * 有这些词的词频等级（frqToLevel，按词频对照估计），lib/content/
 * pool-levels.json 是静态表；站内等级优先，没有才用词表等级补。
 * 这样全站任何词卡（分级阅读、每日三篇、兴趣阅读等）点开都有等级。 */
export function resolveWord(display: string, focusWords: FocusWord[]): ResolvedWord {
  const r = resolveWordBase(display, focusWords);
  // 等级：先查 r.key 本身；没有时按词形还原找原形（made -> make）。
  // 不规则过去式/过去分词（如 made）在站内释义表里是单独一条（所以
  // r.key 还是 "made"），但等级只记在原形 "make" 名下；只查 r.key
  // 会查不到等级、卡上不显示等级色块（用户 2026-12-03 20:40 报 B1
  // 下长难句点 made 没有等级）。站内等级优先，词表等级次之。
  const cands = lemmaCandidates(r.key);
  let lv: any = undefined;
  for (const cand of cands) {
    lv = (WORD_LEVEL as Record<string, any>)[cand];
    if (lv) break;
  }
  let poolLv: string | undefined = undefined;
  if (!lv) {
    for (const cand of cands) {
      poolLv = (poolLevels as Record<string, string>)[cand];
      if (poolLv) break;
    }
  }
  // 音标：r.phonetic 没有时（made 在站内释义里没音标、WORD_IPA 里也
  // 只有 make），同样按原形补一个（make /meik/），不然卡上显示
  // “音标待核对”。词根同样按原形补。
  let phonetic = r.phonetic;
  if (!phonetic) {
    for (const cand of cands) {
      phonetic = (WORD_IPA as Record<string, any>)[cand]?.[0] ?? PHONICS_EXCEPTION_IPA[cand] ?? (poolGloss as Record<string, { ph?: string }>)[cand]?.ph ?? undefined;
      if (phonetic) break;
    }
  }
  let root = (WORD_ROOT as Record<string, any>)[r.key];
  if (!root) {
    for (const cand of cands) {
      root = (WORD_ROOT as Record<string, any>)[cand];
      if (root) break;
    }
  }
  const ielts = (IELTS_WORDS as any[]).find((w: any) => String(w.word ?? "").toLowerCase() === r.key);
  return {
    ...r,
    ...(phonetic && phonetic !== r.phonetic ? { phonetic } : {}),
    ...(lv ? { wordLevel: lv.level, levelSource: lv.source } : {}),
    ...(!lv && poolLv ? { wordLevel: poolLv, levelSource: "词表词频对照估计" } : {}),
    ...(root ? { root } : {}),
    ...(ielts?.antonyms?.length ? { antonyms: (ielts.antonyms as string[]).map(String) } : {}),
    ...(ielts?.examples?.length ? { ieltsExamples: ielts.examples } : {}),
  };
}

/** 被点单词在视口里的位置（getBoundingClientRect 快照，滚动时跟着更新）。 */
export type WordAnchor = { top: number; left: number; right: number; bottom: number; width: number; height: number };
/** 点词回调：第二个参数是被点单词的元素（或点坐标锚点），单词卡就贴着它弹出。 */
export type WordSelect = (w: string | null, anchorEl?: HTMLElement | WordAnchor | null) => void;

const CARD_GAP = 8;
const CARD_MARGIN = 8;
const CARD_EST_H = 300;

type CardPlacement = {
  left?: number;
  right?: number;
  top: number;
  /** 卡片最大宽度（内容决定实际宽度，见下）。 */
  width: number;
  maxH: number;
  placement: "right" | "left" | "below" | "above" | "center";
};

/**
 * 单词卡出现位置——紧贴被点单词，并按浏览器屏幕大小自动调整：
 * - 桌面大屏：优先单词右侧，其次左侧，卡片与单词同一高度贴着，不跑到页面下方。
 * - 手机小屏 / 两侧都放不下：单词正下方贴着它；下方空间不够改放正上方。
 * - 单词在屏幕边缘或底部、上下都放不下完整卡片时：仍贴在单词下方，
 *   高度只取下方剩余空间、卡片内部滚动，绝不超出屏幕、不被边沿切掉。
 * 宽度由内容决定（用户 2026-12-03：按内容宽、绿色框那么宽才符合排版
 * 对称美观）：卡片最宽 360px（手机一屏内能看全），内容短就收窄、
 * 内容长就放宽到 360px；放左侧时用 right 锚住右沿，不用卡宽算 left。
 * 阅读视觉中心（用户 2026-12-03）：卡片顶边默认落在屏幕中上位置
 * （不低于视口高度的 42%），单词很低时卡片不会跟着沉到底部；卡片
 * 本身可拖拽，用户可自行挪到任意角落。定位一律用 top（不用 bottom），
 * 拖拽时好算。
 */
function placeWordCard(anchor: WordAnchor | null): CardPlacement {
  if (typeof window === "undefined" || !anchor) {
    return { left: 8, top: 80, width: 360, maxH: 480, placement: "center" };
  }
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const width = Math.min(vw - CARD_MARGIN * 2, 360);
  const clampX = (x: number) => Math.max(CARD_MARGIN, Math.min(x, vw - width - CARD_MARGIN));
  // 阅读视觉中心：卡片顶边不低于视口 42%（屏幕中上位置）。
  const topMax = Math.round(vh * 0.42);
  const clampTop = (t: number) => Math.max(CARD_MARGIN, Math.min(t, topMax));
  const maxHFor = (top: number) => Math.max(200, vh - top - CARD_MARGIN);

  // 横向：桌面优先单词右侧，其次左侧；手机（或两侧都放不下）与单词左对齐。
  // 卡片宽度由内容决定（用户 2026-12-03：按内容宽、绿色框那么宽才符合
  // 排版对称），所以放左侧时不用卡宽算 left，改用 right 让右沿贴着词。
  let left: number | undefined;
  let right: number | undefined;
  let placement: CardPlacement["placement"];
  if (vw >= 768 && anchor.right + CARD_GAP + width <= vw - CARD_MARGIN) {
    left = anchor.right + CARD_GAP;
    placement = "right";
  } else if (vw >= 768 && anchor.left - CARD_GAP - width >= CARD_MARGIN) {
    right = vw - anchor.left + CARD_GAP;
    placement = "left";
  } else {
    left = clampX(anchor.left);
    placement = "below";
  }

  // 纵向：贴着单词，但顶边夹到阅读视觉中心（屏幕中上），单词很低时
  // 卡片不跟着沉到底部。下面放不下就放上面，都放不下仍放下面、卡片
  // 内部滚动。
  let top: number;
  if (placement === "below") {
    const belowTop = anchor.bottom + CARD_GAP;
    const aboveTop = anchor.top - CARD_GAP - CARD_EST_H;
    if (belowTop + CARD_EST_H <= vh - CARD_MARGIN) {
      top = belowTop;
    } else if (anchor.top - CARD_GAP - CARD_MARGIN >= 200) {
      top = aboveTop;
      placement = "above";
    } else {
      top = belowTop;
    }
  } else {
    top = anchor.top;
  }
  top = clampTop(top);
  return { left, right, top, width, maxH: maxHFor(top), placement };
}

// 单词卡拖拽（用户 2026-12-03）：全站弹出的单词卡都可拖拽，点卡片上
// 任意地方（按钮/链接/输入框除外）按住拖动，可挪到屏幕任意角落。
// 点一下（移动 < 8px）不算拖拽，走原来的“点卡片任意地方关闭”；拖完
// 抬手后的那次点击会被吞掉，不会一拖完就把卡片关掉。卡片被夹住，顶边
// 始终留在屏幕内、至少留 200px（短卡整张）在屏内，拖不出去、找不回来。
// 新开一张卡时偏移清零，回到单词旁的默认位置。
/** 单词卡拖拽（2026-12-03 用户要求：全站所有单词卡片都能拖到屏幕任何地方）：
    点卡片任意地方（按钮/链接/输入框除外）按住拖，可挪到屏幕任意角落；
    移动 <8px 算点一下，拖完抬手那次点击被吞掉、不会一拖完就关；
    卡片被夹住、顶边始终留在屏内；新开一张卡时回到默认位置。 */
export function useCardDrag(resetKey: string | null) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const offsetRef = useRef(offset);
  offsetRef.current = offset;
  const dragRef = useRef<{
    startX: number; startY: number; startOffsetX: number; startOffsetY: number; dragging: boolean; el: HTMLElement;
  } | null>(null);
  const suppressClickRef = useRef(false);
  const suppressTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setOffset({ x: 0, y: 0 });
    offsetRef.current = { x: 0, y: 0 };
  }, [resetKey]);

  useEffect(() => () => {
    if (suppressTimerRef.current !== null) window.clearTimeout(suppressTimerRef.current);
  }, []);

  const onPointerDown = useCallback((e: React.PointerEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest("button, a, input, select, textarea, summary, [role='button']")) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    dragRef.current = {
      startX: e.clientX, startY: e.clientY,
      startOffsetX: offsetRef.current.x, startOffsetY: offsetRef.current.y,
      dragging: false, el: e.currentTarget,
    };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* 抓不到就随它去 */ }
  }, []);

  const onPointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const totalDx = e.clientX - d.startX;
    const totalDy = e.clientY - d.startY;
    if (!d.dragging && Math.abs(totalDx) + Math.abs(totalDy) < 8) return;
    d.dragging = true;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const rect = d.el.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;
    const baseLeft = rect.left - offsetRef.current.x;
    const baseTop = rect.top - offsetRef.current.y;
    // 夹住：整张卡留在视口里（2026-12-03 浏览器实测：旧夹法只留
    // 120px/200px 在屏内，收起 ✕ 和底部“加入单词卡”按钮会被拖出
    // 屏、点不到）。左/上不小于边距，右/下不超出视口；卡比视口
    // 宽/高时贴边放。
    const minLeft = CARD_MARGIN;
    const maxLeft = Math.max(CARD_MARGIN, vw - w - CARD_MARGIN);
    const minTop = CARD_MARGIN;
    const maxTop = Math.max(CARD_MARGIN, vh - h - CARD_MARGIN);
    const desiredLeft = baseLeft + d.startOffsetX + totalDx;
    const desiredTop = baseTop + d.startOffsetY + totalDy;
    const clampedLeft = Math.max(minLeft, Math.min(desiredLeft, maxLeft));
    const clampedTop = Math.max(minTop, Math.min(desiredTop, Math.max(minTop, maxTop)));
    const next = { x: clampedLeft - baseLeft, y: clampedTop - baseTop };
    offsetRef.current = next;
    setOffset(next);
  }, []);

  const endDrag = useCallback((dragged: boolean) => {
    dragRef.current = null;
    if (!dragged) return;
    // 拖完抬手会跟一次点击，吞掉它，卡片不会一拖完就关掉；300ms 后
    // 万一没来点击也自动放行，不影响下一次正常点按。
    suppressClickRef.current = true;
    if (suppressTimerRef.current !== null) window.clearTimeout(suppressTimerRef.current);
    suppressTimerRef.current = window.setTimeout(() => { suppressClickRef.current = false; }, 300);
  }, []);

  const onPointerUp = useCallback(() => {
    endDrag(Boolean(dragRef.current?.dragging));
  }, [endDrag]);

  const onPointerCancel = useCallback(() => {
    // 浏览器接管了手势（比如竖滑滚内容），拖拽作废，不吞点击。
    dragRef.current = null;
  }, []);

  const onClickCapture = useCallback((e: React.MouseEvent<HTMLElement>) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      e.stopPropagation();
      e.preventDefault();
    }
  }, []);

  return { offset, onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onClickCapture };
}

/** Tokenise keeping punctuation/spaces; every English word becomes one token. */
export function tokenizeWords(text: string): { text: string; isWord: boolean }[] {
  const parts = text.match(/[A-Za-z]+(?:['-][A-Za-z]+)*|[^A-Za-z]+/g) ?? [];
  return parts.map((t) => ({ text: t, isWord: /^[A-Za-z]/.test(t) }));
}

/**
 * Every English word is a tappable span. Focus words keep the pale-gold
 * pill (red when lit); ordinary words look exactly like body text
 * (normal weight, no colour, no underline) but are still tappable —
 * hover/active gives a pale-gold flash as tap feedback, and the tapped
 * ordinary word keeps a pale-gold tint while its card is open.
 */
export function WordTokens({
  text,
  words,
  activeKey,
  onSelect,
}: {
  text: string;
  words: FocusWord[];
  activeKey: string | null;
  onSelect: WordSelect;
}) {
  const tokens = useMemo(() => tokenizeWords(text), [text]);
  const focusMap = useMemo(() => {
    const m = new Map<string, FocusWord>();
    for (const w of words) m.set(w.w.toLowerCase(), w);
    return m;
  }, [words]);
  return (
    <>
      {tokens.map((t, i) => {
        if (!t.isWord) return <span key={i}>{t.text}</span>;
        const focus = focusMap.get(t.text.toLowerCase());
        const isActive = activeKey !== null && activeKey === t.text.toLowerCase();
        const cls = focus
          ? isActive ? FOCUS_LIT : FOCUS_IDLE
          : isActive
            ? "rounded bg-[#F5ECD2] text-[#9A7414] px-0.5 -mx-0.5 cursor-pointer"
            : "cursor-pointer rounded px-0.5 -mx-0.5 hover:bg-[#F5ECD2] active:bg-[#F5ECD2]";
        return (
          <span
            key={i}
            role="button"
            tabIndex={0}
            data-word={t.text}
            aria-label={`查单词 ${t.text}`}
            onClick={(e) => { e.stopPropagation(); onSelect(t.text, e.currentTarget); }}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(t.text, e.currentTarget); } }}
            className={cls}
          >
            {t.text}
          </span>
        );
      })}
    </>
  );
}

/**
 * Word card as an anchored popover: it opens right next to the tapped
 * word — desktop: beside the word (right first, then left); mobile /
 * no room beside: directly below the word, or above it when the word is
 * near the bottom. Position is computed from the tapped word's viewport
 * rect and clamped to the screen, so the card is never cut off by an
 * edge and never lands somewhere invisible below the page. Opening the
 * card never scrolls the page, so closing it leaves the reader exactly
 * where it was. Independent of the inline sentence card, so the two
 * never replace each other. Auto-speak happens in the tap handler (user
 * gesture); the 🔊 button inside replays.
 */

/** 音标包进斜线（用户 2026-12-03：音标需要斜线 /…/）。
 * 已有斜线的原样返回；没有的包一对；英/美两个音标（用 " / " 隔开）
 * 各包一对。 */
export function slashPhonetic(ph: string): string {
  const s = String(ph ?? "").trim();
  if (!s) return s;
  if (s.startsWith("/") && s.endsWith("/")) return s;
  if (s.includes(" / ")) {
    return s.split(" / ").map((p) => {
      const t = p.trim();
      if (!t) return t;
      return t.startsWith("/") && t.endsWith("/") ? t : `/${t}/`;
    }).join(" / ");
  }
  return `/${s}/`;
}

/** 去掉中文意思最外层的一对括号（用户 2026-12-03：意思不用括号，
 * 如数据里的“（分析）”显示成“分析”）。只去包住整句的那一对，
 * 意思里本来的括号不动。 */
export function stripOuterParens(s: string): string {
  const t = String(s ?? "").trim();
  if (t.length >= 2) {
    const first = t[0], last = t[t.length - 1];
    if ((first === "（" && last === "）") || (first === "(" && last === ")")) return t.slice(1, -1).trim();
  }
  return t;
}

/** 单词卡顶部（完整卡与简单提示共用，2026-12-03 用户定稿；一处改、
 * 两处同改，免得两张卡再各改各的走偏）：
 * 第一排（一行）：单词 + 音标（/…/）+ 🔊 读音 + 等级色块 + 词性；
 * 录音署名：有真人录音才另起小字一行，没有不说明；
 * 第二排：只剩中文意思，加粗变红，不用括号。 */
export function WordCardTop(props: {
  display: string;
  phonetic?: string;
  wordKey?: string;
  wordLevel?: string;
  pos?: string;
  meaning: string | null;
  speakIsRecording?: boolean;
  speakEntry?: { author: string; license: string; source: string };
}) {
  const { display, phonetic, wordKey, wordLevel, pos, meaning, speakIsRecording, speakEntry } = props;
  return (
    <>
      <div className="mt-2 flex items-center gap-2 flex-wrap">
        <span className="en text-2xl font-bold">{display}</span>
        {phonetic ? (
          <span className="text-[var(--dim)]">{slashPhonetic(phonetic)}</span>
        ) : (
          <span className="text-xs text-[var(--dim)]">音标待核对</span>
        )}
        <SpeakButton text={display} label="🔊 读音" wordKey={wordKey} />
        {wordLevel && LEVEL_COLOR[wordLevel] && (
          <span className="rounded-full px-2 py-0.5 text-[11px] font-black leading-normal text-white" style={{ backgroundColor: LEVEL_COLOR[wordLevel] }}>{wordLevel}</span>
        )}
      </div>
      {speakIsRecording && speakEntry && (
        <p className="mt-1 text-xs text-[var(--dim)]">
          真人录音：{speakEntry.author}（{speakEntry.license}）·{" "}
          <a href={speakEntry.source} target="_blank" rel="noreferrer" className="underline">来源</a>
        </p>
      )}
      {/* 词性和单词意思同一行（用户 2026-12-03 18:56）：词性从顶行挪到意思行前面，同一行显示。
          两端对齐（用户 2026-12-03 19:10：简单版卡片也要两端对齐；完整版意思行同款，
          单行时无可见变化、多行时两端对齐）。 */}
      <p className="mt-1 text-base text-justify">
        {pos && <span className="text-[var(--dim)] mr-1">{pos}</span>}
        <span className="font-bold text-[#C8432B]">{meaning ?? "暂无释义"}</span>
      </p>
    </>
  );
}

export function WordCardSheet({ active, anchor, onClose, onAdd }: { active: ResolvedWord | null; anchor?: WordAnchor | null; onClose: () => void; onAdd?: (word: string) => void }) {
  const { user } = useAuth();
  const [saveMsg, setSaveMsg] = useState("");
  const [cardMsg, setCardMsg] = useState("");
  const [cardDue, setCardDue] = useState<string | null>(null);
  // 已加入单词卡（用户 2026-12-03：点黑色的“加入单词卡”，按钮变红、
  // 字仍显示“加入单词卡”）：点完即红，表示这词已进卡；换一个词重开
  // 卡时清掉（见下面 active?.key 变化的 effect）。
  const [cardAdded, setCardAdded] = useState(false);
  const [dictEx, setDictEx] = useState<{ text: string; source: string; url: string } | null>(null);
  const [dictState, setDictState] = useState<"idle" | "loading" | "done" | "missing">("idle");
  const [wikiEx, setWikiEx] = useState<SceneQuote | null>(null);
  // 可拖拽（用户 2026-12-03）：新开一张卡时回到单词旁的默认位置。
  const drag = useCardDrag(active?.key ?? null);
  // Wiktionary batch data (lib/word-extra.ts): roots / examples /
  // antonyms for the whole pool, loaded lazily on first card open.
  // The 58 IELTS words' hand-verified data always wins over it.
  const [extraMap, setExtraMap] = useState<Record<string, WordExtra> | null>(null);
  const extra = extraMap && active ? extraMap[active.key] ?? null : null;
  const occs = useMemo(() => (active ? findOccurrences(active.key) : []), [active]);
  const scene = useMemo(() => (active ? findExampleSentence(active.key) : null), [active]);
  // Curated scene line (lib/scene-quotes.ts): a real, verified line
  // from a real work — instant, no fetch. Only used when the site
  // itself has no real sentence for this word.
  // 人工核实的经典台词（外部数据）。不被站内句子压住——例句默认用外部数据
  //（用户 2026-12-03），站内句子只是兜底。
  const curated = useMemo(() => (active ? findCuratedSceneQuote(active.key) : null), [active]);
  // Same-root words （同类词） + antonyms （反义词） for the 词根记忆
  // section: IELTS verified family/antonyms first, Wiktionary batch second.
  const famWords = useMemo(() => (active ? sameFamilyWords(active.key) : []), [active]);
  const jsonRootWords = useMemo(() => (active && extraMap ? sameRootWords(active.key, extraMap) : []), [active, extraMap]);
  const sameRoot = useMemo(() => [...new Set([...famWords, ...jsonRootWords])].slice(0, 6), [famWords, jsonRootWords]);
  const antonyms = useMemo(() => {
    const out = [...(active?.antonyms ?? []), ...(extra?.antonyms ?? [])];
    return [...new Set(out.map((s) => String(s).trim()).filter(Boolean))];
  }, [active?.antonyms, extra?.antonyms]);
  // Wiktionary batch examples for this word (shown after IELTS examples).
  const jsonEx = extra?.examples?.length ? extra.examples : null;
  // Clear messages when a different word is opened.
  useEffect(() => { setSaveMsg(""); setCardMsg(""); setCardDue(null); setCardAdded(false); setDictEx(null); setWikiEx(null); setDictState("idle"); setExtraMap(null); }, [active?.key]);
  // Load the Wiktionary batch map (cached after the first load).
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    loadWordExtra().then((map) => { if (!cancelled) setExtraMap(map); }).catch(() => { if (!cancelled) setExtraMap({}); });
    return () => { cancelled = true; };
  }, [active?.key]); // eslint-disable-line react-hooks/exhaustive-deps
  // 例句，默认用外部数据（用户 2026-12-03：默认抓全互联网人类有的
  // 经典作品句子，by 来源）。优先级：1) 人工核实的经典台词
  // 2) Wikiquote 现查（影视 / 小说引文） 3) Wiktionary 批量数据
  // 4) Free Dictionary 现查（Wiktionary） 5) 站内原文句子（兜底）
  // 6) 雅思已核实例句（兜底）。没有才说“例句待核实”，不编造。
  useEffect(() => {
    const a = active;
    if (!a) return;
    if (curated) { setDictState("done"); return; }
    // 等 Wiktionary 批量数据文件载入再定（它可能有这个词的例句）。
    if (extraMap === null) { setDictState("loading"); return; }
    if (jsonEx?.length) { setDictState("done"); return; }
    let cancelled = false;
    setDictState("loading");
    (async () => {
      // 2) Wikiquote 现查（真实影视 / 小说台词）。
      try {
        const r = await fetch(`/api/scene-quote?word=${encodeURIComponent(a.key)}`);
        const j = r.ok ? await r.json() : null;
        if (!cancelled && j?.found && j?.quote?.text) {
          setWikiEx({
            words: [a.key],
            text: j.quote.text,
            work: j.quote.work,
            year: j.quote.year ?? 0,
            kind: j.quote.kind,
            ...(j.quote.speaker ? { speaker: j.quote.speaker } : {}),
            url: j.quote.url,
          });
          setDictState("done");
          return;
        }
      } catch { /* fall through to the dictionary example */ }
      if (cancelled) return;
      // 4) Free Dictionary 现查（Wiktionary 数据）。
      try {
        const r = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(a.key)}`);
        const j = r.ok ? await r.json() : null;
        if (cancelled || !j) { setDictState("missing"); return; }
        for (const entry of j ?? []) {
          for (const m of entry?.meanings ?? []) {
            for (const def of m?.definitions ?? []) {
              if (def?.example) {
                setDictEx({ text: def.example, source: "Free Dictionary API（Wiktionary 数据）", url: `https://dictionaryapi.dev/` });
                setDictState("done");
                return;
              }
            }
          }
        }
        setDictState("missing");
      } catch { if (!cancelled) setDictState("missing"); }
    })();
    return () => { cancelled = true; };
  }, [active?.key, extraMap]); // eslint-disable-line react-hooks/exhaustive-deps
  // Esc closes the card; the page never scrolls while it is open.
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, onClose]);

  if (!active) return null;
  const place = placeWordCard(anchor ?? null);

  // 词根记忆（用户 2026-12-03）：前缀 / 词根 / 后缀 + 引申 + 同类词 +
  // 反义词。雅思 58 词的已核实数据优先，Wiktionary 批量数据其次。
  const rp = active.root?.prefix ?? extra?.prefix;
  const rr = active.root?.root ?? extra?.root;
  const rs = active.root?.suffix ?? extra?.suffix;
  const breakdown = [rp, rr, rs].filter(Boolean).join(" + ");
  const hasRoot = Boolean(breakdown || extra?.rootMeaning || active.root?.etymology || active.root?.mnemonic || sameRoot.length > 0 || antonyms.length > 0);
  const rootSources: string[] = [];
  if (active.root || famWords.length > 0 || (active.antonyms?.length ?? 0) > 0) rootSources.push("雅思单词空间已核实");
  if (extra || jsonRootWords.length > 0) rootSources.push("Wiktionary（CC BY-SA 4.0）");

  const saveWord = async () => {
    setSaveMsg("");
    if (supabase && user) {
      const { error } = await supabase.from("word_progress").upsert(
        { user_id: user.id, word: active.key, familiarity: "unfamiliar" },
        { onConflict: "user_id,word" }
      );
      setSaveMsg(error ? `存档失败：${error.message}` : "已存进认人档案（不熟）。去单词篇继续认它。");
      return;
    }
    try {
      const key = "esw-word-friends";
      const cur = JSON.parse(localStorage.getItem(key) ?? "[]") as string[];
      if (!cur.includes(active.key)) {
        cur.push(active.key);
        localStorage.setItem(key, JSON.stringify(cur));
      }
      setSaveMsg("已存进本机认人档案（仅本机，未登录）。登录后可同步到账号。");
    } catch {
      setSaveMsg("本机保存失败。");
    }
  };

  const addToWordCards = async () => {
    setCardMsg("");
    const res = await addWordCard(active.key, user?.id ?? null);
    setCardDue(new Date(res.entry.dueAt).toLocaleDateString("zh-CN"));
    setCardAdded(true); // 点完按钮变红（用户 2026-12-03），字仍显示“加入单词卡”
    // 通知调用方（玩一玩）：词已进单词卡，调用方可以同步自己的状态
    // （比如图里把词标成“·待复习”）。不传 onAdd 时什么都不做。
    onAdd?.(active.display);
    setCardMsg(res.savedTo === "account"
      ? `已加入单词卡，下次复习 ${new Date(res.entry.dueAt).toLocaleDateString("zh-CN")}（艾宾浩斯，单词篇·我的单词卡里到期可复习）。`
      : `已加入单词卡（仅本机，未登录），下次复习 ${new Date(res.entry.dueAt).toLocaleDateString("zh-CN")}。单词篇·我的单词卡里到期可复习；登录后可同步到账号。`);
    if (res.error) setCardMsg(`${res.error} 下次复习 ${new Date(res.entry.dueAt).toLocaleDateString("zh-CN")}（本机）。`);
  };

  return (
    <>
      {/* Transparent backdrop: tapping empty space closes the card. */}
      <div className="fixed inset-0 z-40" onClick={onClose} aria-hidden="true" />
      <div
        className="fixed z-50"
        style={{ left: place.left, right: place.right, top: place.top, width: "fit-content", minWidth: Math.min(280, place.width), maxWidth: place.width, transform: `translate(${drag.offset.x}px, ${drag.offset.y}px)`, touchAction: "pan-y" }}
        role="dialog"
        aria-label={`单词卡：${active.display}`}
        data-testid="word-card"
        data-placement={place.placement}
        // 可拖拽（用户 2026-12-03）：点卡片任意地方（按钮/链接除外）按住
        // 拖动，可挪到屏幕任意角落；点一下（没拖动）照常关闭。
        onPointerDown={drag.onPointerDown}
        onPointerMove={drag.onPointerMove}
        onPointerUp={drag.onPointerUp}
        onPointerCancel={drag.onPointerCancel}
        onClickCapture={drag.onClickCapture}
        // 点卡片任意地方都可以关闭（2026-12-03 用户要求）：卡片上的按钮/链接/
        // 展开项照常点（做它们自己的事、卡片不关），点卡片其他任何地方就关掉。
        onClick={(e) => { if ((e.target as HTMLElement).closest("button, a, summary, input, select, textarea, [role='button']")) return; onClose(); }}
      >
        <div className="overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[0_10px_44px_rgba(0,0,0,0.35)]" style={{ maxHeight: place.maxH }}>
        <div className="mb-1.5 flex cursor-grab items-center justify-between gap-2 active:cursor-grabbing" style={{ touchAction: "none" }}>
          <span className="text-[11px] font-black tracking-[0.14em] text-[var(--dim)]">词卡</span>
          <button onClick={onClose} className="min-h-[44px] lg:min-h-0 rounded-full border border-[var(--border)] px-3 py-1 text-xs font-bold" aria-label="收起单词卡">
            收起 ✕
          </button>
        </div>
        {/* 顶部（2026-12-03 用户定稿，完整卡与简单提示共用 WordCardTop）：
            第一排一行：单词 + 音标 + 🔊 读音 + 等级色块 + 词性；
            第二排只剩中文意思，加粗变红，不用括号。 */}
        <WordCardTop
          display={active.display}
          phonetic={active.phonetic}
          wordKey={active.key}
          wordLevel={active.wordLevel}
          pos={active.pos}
          meaning={active.hasGloss && active.zh ? stripOuterParens(active.zh) : null}
          speakIsRecording={active.speakOk !== false && active.speakIsRecording}
          speakEntry={active.speakEntry}
        />
        {active.speakOk === false && (
          <p className="mt-1 text-xs text-[#C8432B]">当前浏览器不支持语音朗读，所以这次没能自动发音。</p>
        )}
        {active.f && <p className="mt-1 text-justify text-sm text-gray-600">{active.f}</p>}
        {active.colloc && active.colloc.length > 0 && (
          <p className="mt-1 text-justify text-sm text-gray-600">搭配：{active.colloc.join("；")}</p>
        )}
        <div className="mt-2">
          <p className="text-[13px] font-bold">词根记忆</p>
          {hasRoot ? (
            <div className="mt-1 space-y-1 text-justify text-sm font-bold text-gray-700">
              {breakdown && <p>{breakdown}</p>}
              {extra?.rootMeaning && <p>{extra.rootMeaning}</p>}
              {active.root?.etymology && <p>词源：{active.root.etymology}</p>}
              {active.root?.mnemonic && <p>记忆法：{active.root.mnemonic}</p>}
              {sameRoot.length > 0 && <p>同类词：{sameRoot.join("、")}</p>}
              {antonyms.length > 0 && <p>反义词：{antonyms.join("、")}</p>}
              {rootSources.length > 0 && <p className="text-xs font-normal text-gray-400">来源：{rootSources.join(" · ")}。</p>}
            </div>
          ) : active.f && /词根|词缀|来自|构成/.test(active.f) ? (
            <p className="mt-1 text-sm text-gray-600">{active.f}</p>
          ) : (
            <p className="mt-1 text-xs text-[var(--dim)]">词根待核对——站内没有该词已核实的词根词缀与词源，不现编。</p>
          )}
        </div>
        <div className="mt-2">
          <p className="text-[13px] font-bold">例句</p>
          {/* 例句默认用外部数据（用户 2026-12-03）：人工核实的经典台词 →
              Wikiquote 现查 → Wiktionary 批量数据 → Free Dictionary 现查。
              站内原文句子与雅思实例句只是兜底，外部数据还在查时先显示
              “正在查…”，别用站内句子顶。 */}
          {(curated ?? wikiEx) ? (
            <div className="mt-1 text-sm">
              {/* 例句来源直接跟在句子后面（用户 2026-12-03）：不另取一排，简单。 */}
              <p className="text-justify leading-relaxed">{highlightTarget((curated ?? wikiEx)!.text, active.key)} <span className="text-xs font-normal text-gray-500">来源：{sceneQuoteSource((curated ?? wikiEx)!)} · <a href={(curated ?? wikiEx)!.url} target="_blank" rel="noreferrer" className="font-bold text-[var(--accent)] underline">Wikiquote 原文 →</a></span></p>
            </div>
          ) : jsonEx ? (
            <div className="mt-1 space-y-2 text-sm">
              {jsonEx.slice(0, 1).map((e, i) => (
                <div key={i}>
                  <p className="text-justify leading-relaxed">{highlightTarget(e.text, active.key)} <span className="text-xs font-normal text-gray-500">来源：{e.source}{e.url ? <> · <a href={e.url} target="_blank" rel="noreferrer" className="font-bold text-[var(--accent)] underline">来源页 →</a></> : null}</span></p>
                </div>
              ))}
            </div>
          ) : dictEx ? (
            <div className="mt-1 text-sm">
              <p className="text-justify leading-relaxed">{highlightTarget(dictEx.text, active.key)} <span className="text-xs font-normal text-gray-500">来源：{dictEx.source} · <a href={dictEx.url} target="_blank" rel="noreferrer" className="font-bold text-[var(--accent)] underline">来源页 →</a></span></p>
            </div>
          ) : dictState === "loading" || dictState === "idle" ? (
            <p className="mt-1 text-xs text-[var(--dim)]">正在查公开例句来源…</p>
          ) : scene ? (
            <div className="mt-1 text-sm">
              <p className="text-justify leading-relaxed">{highlightTarget(scene.text, active.key)} <span className="text-xs font-normal text-gray-500">来源：{scene.label}（站内原文原句）· <Link href={scene.href} className="font-bold text-[var(--accent)] underline">回到原文 →</Link></span></p>
            </div>
          ) : active.ieltsExamples?.length ? (
            <div className="mt-1 text-sm">
              {/* 只显示一个例子（用户 2026-12-03 18:54：只需要一个例子）：取第一条，来源注跟在它后面。 */}
              {(() => { const e = active.ieltsExamples[0]; return (
                <div>
                  <p className="text-justify leading-relaxed">{highlightTarget(e.en, active.key)}</p>
                  <p className="text-gray-600">{e.zh}{e.context ? `（${e.context}）` : ""}<span className="text-xs text-gray-400"> 来源：雅思单词空间已核实例句（学术/学习语境）。</span></p>
                </div>
              ); })()}
            </div>
          ) : (
            <p className="mt-1 text-xs text-[var(--dim)]">例句待核实——站内原文里没有该词的句子，Wikiquote（影视 / 小说引文）与 Wiktionary 公开例句也查不到现成例句，不编造电影/电视剧/动画/小说台词。</p>
          )}
        </div>
        <p className="mt-2">
          <button onClick={addToWordCards} className={`rounded-full px-4 py-1.5 text-xs font-bold text-[var(--bg)] ${cardAdded ? "bg-[#C8432B]" : "bg-[var(--ink)]"}`}>加入单词卡</button>
          {cardMsg && <span className="ml-2 text-xs text-gray-600">{cardMsg}</span>}
          {cardDue && <span className="ml-2 text-xs text-gray-600">下次复习：{cardDue}</span>}
        </p>
        <details className="mt-2">
          <summary className="min-h-0 cursor-pointer text-xs font-bold text-[var(--dim)] underline decoration-dotted underline-offset-4">展开更多：去学发音 / 存档 / 出现记录</summary>
          <div className="mt-2 space-y-2 text-sm">
            <p className="flex flex-wrap gap-1.5">
              <Link href="/pronunciation" className="rounded-full bg-[var(--gold-soft)] px-3 py-1 text-xs font-bold text-[var(--gold)]">去学这个音（发音篇）→</Link>
              <Link href="/words" className="rounded-full bg-[var(--gold-soft)] px-3 py-1 text-xs font-bold text-[var(--gold)]">看单词卡介绍（单词篇）→</Link>
            </p>
            <p>
              <button onClick={saveWord} className="rounded-full bg-[var(--ink)] px-4 py-1.5 text-xs font-bold text-[var(--bg)]">存进认人档案</button>
              {saveMsg && <span className="ml-2 text-xs text-gray-600">{saveMsg}</span>}
            </p>
            <div>
              <p className="font-bold text-[13px]">靠原文情景记它 · 出现记录（{occs.reduce((a, o) => a + o.count, 0)} 次）</p>
              {occs.length === 0 ? (
                <p className="mt-1 text-xs text-gray-500">这个词在本空间其他阅读材料里还没有出现记录——读得越多，它的「出现记录」越长。</p>
              ) : (
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {occs.map((o, i) => (
                    <Link key={i} href={o.href} className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-bold">
                      回到原文：{o.label} <span className="text-gray-500">×{o.count}</span> →
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </details>
        </div>
      </div>
    </>
  );
}

/** Simple popup for a word at or below the user's level (already mastered
 * level) — user 2026-12-03: only the English word, its phonetic with a
 * little speaker button, its part of speech, and its Chinese meaning.
 * No full card, no level tag. The full card is reserved for words above
 * the user's level. With level "全部", every word opens the full card. */
export type MinimalWordTipData = { display: string; key?: string; phonetic?: string; zh?: string; pos?: string; wordLevel?: string; speakIsRecording?: boolean; speakEntry?: { author: string; license: string; source: string } };
export function MinimalWordTip({ tip, anchor, onClose }: { tip: MinimalWordTipData | null; anchor?: WordAnchor | null; onClose: () => void }) {
  const { user } = useAuth();
  // 加入按钮（用户 2026-12-03 20:13：默认黑色“不认识”，点后变红
  // “已加入单词卡”，和玩一玩快卡同款黑→红；之前 19:10 曾让默认文字
  // 删掉不显示，结果按钮只剩 32×12 像素一块小红条、像坏了）：点一下
  // 把词加入单词卡，按钮变红、文字变成“已加入单词卡”。换一个词重开卡
  // 时回到默认（黑色“不认识”）状态。
  const [tipAdded, setTipAdded] = useState(false);
  useEffect(() => { setTipAdded(false); }, [tip?.key]);
  const addTipToWordCards = async () => {
    if (!tip) return;
    await addWordCard(tip.key ?? tip.display, user?.id ?? null);
    setTipAdded(true);
  };
  // 可拖拽（用户 2026-12-03）：新开一张卡时回到单词旁的默认位置。
  const drag = useCardDrag(tip?.key ?? tip?.display ?? null);
  useEffect(() => {
    if (!tip) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tip, onClose]);
  if (!tip) return null;
  const place = placeWordCard(anchor ?? null);
  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} aria-hidden="true" />
      <div
        className="fixed z-50"
        style={{ left: place.left, right: place.right, top: place.top, width: "fit-content", minWidth: Math.min(280, place.width), maxWidth: place.width, transform: `translate(${drag.offset.x}px, ${drag.offset.y}px)`, touchAction: "pan-y" }}
        role="dialog"
        aria-label={`单词提示：${tip.display}`}
        data-testid="word-tip"
        // 可拖拽（用户 2026-12-03）：点卡片任意地方（按钮/链接除外）按住
        // 拖动，可挪到屏幕任意角落；点一下（没拖动）照常关闭。
        onPointerDown={drag.onPointerDown}
        onPointerMove={drag.onPointerMove}
        onPointerUp={drag.onPointerUp}
        onPointerCancel={drag.onPointerCancel}
        onClickCapture={drag.onClickCapture}
        // 点卡片任意地方都可以关闭（2026-12-03 用户要求）：卡片上的按钮照常点，
        // 点卡片其他任何地方就关掉。
        onClick={(e) => { if ((e.target as HTMLElement).closest("button, a, summary, input, select, textarea, [role='button']")) return; onClose(); }}
      >
        <div className="overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[0_10px_44px_rgba(0,0,0,0.35)]" style={{ maxHeight: place.maxH }}>
          {/* 简单版（用户 2026-12-03）：大小粗细按玩一玩快卡那张截图——
              顶行一排紧凑：单词（大、粗）+ 音标 + 读音 + 等级色块 + 词性；
              意思在下面、大一号。只比完整版少 f 讲解句、搭配、词根记忆、
              例句、展开更多；加入单词卡有（下面按钮，默认黑色“不认识”、
              点后变红“已加入单词卡”）。截图里 see
              没有注音（那张本身没显示音标），有音标的词照常显示 /…/。 */}
          <div className="mb-1.5 flex cursor-grab items-center justify-between gap-2 active:cursor-grabbing" style={{ touchAction: "none" }}>
            <span className="text-[11px] font-black tracking-[0.14em] text-[var(--dim)]">词卡</span>
            <button onClick={onClose} className="min-h-[44px] lg:min-h-0 rounded-full border border-[var(--border)] px-3 py-1 text-xs font-bold" aria-label="收起提示">收起 ✕</button>
          </div>
          {/* 顶部（2026-12-03 用户定稿，和完整版共用 WordCardTop，
              大小粗细一模一样，只比完整版少下面的 f 讲解句、搭配、
              词根记忆、例句、加入单词卡、展开更多）。 */}
          <WordCardTop
            display={tip.display}
            phonetic={tip.phonetic}
            wordKey={tip.key}
            wordLevel={tip.wordLevel}
            pos={tip.pos}
            meaning={tip.zh ? stripOuterParens(tip.zh) : null}
            speakIsRecording={tip.speakIsRecording}
            speakEntry={tip.speakEntry}
          />
          {/* 红色加入按钮（用户 2026-12-03 20:13：默认黑色“不认识”，点后
              变红“已加入单词卡”，和玩一玩快卡“不认识”按钮同款黑→红）：
              默认黑色、文字“不认识”；点一下把词加入单词卡，按钮变红、
              文字变成“已加入单词卡”。按钮是 <button>，点它不会触发卡片
              “点任意地方关闭”。 */}
          <button
            onClick={addTipToWordCards}
            className={`mt-3 rounded-full px-4 py-1.5 text-xs font-bold text-white ${tipAdded ? "bg-[#C8432B]" : "bg-[var(--ink)]"}`}
            aria-label="不认识，加入单词卡"
          >{tipAdded ? "已加入单词卡" : "不认识"}</button>
        </div>
      </div>
    </>
  );
}

/** Shared tap handler for a reader: resolve, auto-speak (user gesture),
 * then — level rule (user 2026-12-02, default 全部 2026-12-03) — open
 * the full card for words above the user's level; at/below level show
 * the simple popup instead (word + phonetic + speaker + pos + meaning).
 * Words with no level data count as above level (full card). With level
 * 全部, every word opens the full card. Toggle off when tapping the same
 * word again. forceFull: the caller wants the full card regardless of
 * level (the graph page passes true always — user 2026-12-03 20:34:
 * 玩一玩不受全站等级限制，低于/等于/高于全站等级的词、点没点
 * “不认识”，直接点完整版之前各有各的问题、无法统一，所以一律出
 * 完整卡）。 */
export function useWordTap(words: FocusWord[]) {
  const { level: userLevel } = useWordLevel();
  const [activeWord, setActiveWord] = useState<ResolvedWord | null>(null);
  const [minimalTip, setMinimalTip] = useState<MinimalWordTipData | null>(null);
  const [anchor, setAnchor] = useState<WordAnchor | null>(null);
  const anchorElRef = useRef<HTMLElement | null>(null);
  const readAnchor = useCallback((el: HTMLElement): WordAnchor => {
    const r = el.getBoundingClientRect();
    return { top: r.top, left: r.left, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
  }, []);
  const handleSelect = useCallback((display: string | null, anchorEl?: HTMLElement | WordAnchor | null, fallback?: { zh?: string; phonetic?: string; level?: string }, forceFull?: boolean, silent?: boolean) => {
    if (!display) { setActiveWord(null); setMinimalTip(null); setAnchor(null); anchorElRef.current = null; return; }
    const base = resolveWord(display, words);
    // 词表词在站内释义库里没有时（玩一玩 8,732 词多数如此），用调用方给的
    // 词表 zh/ph 补一个词性与第一义——完整卡不能没有词性（用户 2026-12-03）。
    // 词性从 zh 前缀取，不编造；站内已有的数据优先，不覆盖。
    let resolved = base;
    if (fallback?.zh && (!base.pos || !base.zh)) {
      const parsed = parseTierZh(fallback.zh);
      resolved = {
        ...base,
        pos: base.pos ?? (parsed.pos || undefined),
        zh: base.zh ?? (parsed.first || undefined),
        phonetic: base.phonetic ?? fallback.phonetic,
        hasGloss: base.hasGloss || Boolean(parsed.first),
      };
    } else if (fallback?.phonetic && !base.phonetic) {
      resolved = { ...base, phonetic: fallback.phonetic };
    }
    // 词表词的等级（用户 2026-12-03 18:55：完整版需要显示单词等级）：
    // 站内数据里没有该词等级时，用调用方给的词表等级补上；站内已有的优先，不覆盖。
    // 玩一玩的词多数不在站内 748 词里，不补的话完整卡顶上就没有等级色块。
    if (!resolved.wordLevel && fallback?.level) {
      resolved = { ...resolved, wordLevel: fallback.level };
    }
    if ((activeWord && activeWord.key === resolved.key) || (minimalTip && minimalTip.display.toLowerCase() === resolved.key)) {
      setActiveWord(null); setMinimalTip(null); setAnchor(null); anchorElRef.current = null; return;
    }
    // 读一遍发音：有真人录音播录音，没有才用浏览器语音。录音文件若播失败
    // （清单里有、桶里还没有），内部回落到浏览器语音，onFallback 把卡片里
    // 的署名改成“合成语音 · 暂无真人录音”；只改当前这个词的卡片。
    // silent=true 时不自动读（玩一玩，用户 2026-12-03 23:19：只有鼠标
    // 悬浮经过单词才自动发音；点词弹卡不自动读，想听就点卡片里的 🔊
    // 读音按钮或桌面端悬停）。不传 silent 的调用方保持原样（弹卡即读）。
    // 静默时给一组中性默认值：ok=true 让卡片正常渲染（不显示“不支持
    // 语音”），isRecording=false / entry 为空所以不显示录音署名行
    // （还没播，不知道有没有录音；点 🔊 时 SpeakButton 自己会播）。
    const r = silent
      ? { ok: true, note: "", isRecording: false, entry: undefined }
      : speakWord(resolved.display, resolved.key, 0.9, undefined, () => {
      setActiveWord((prev) => (prev && prev.key === resolved.key
        ? { ...prev, speakIsRecording: false, speakNote: "合成语音 · 暂无真人录音。", speakEntry: undefined }
        : prev));
      setMinimalTip((prev) => (prev && prev.key === resolved.key
        ? { ...prev, speakIsRecording: false, speakEntry: undefined }
        : prev));
    });
    if (anchorEl instanceof HTMLElement) { anchorElRef.current = anchorEl; setAnchor(readAnchor(anchorEl)); }
    else if (anchorEl) { anchorElRef.current = null; setAnchor(anchorEl); } // 点坐标锚点：完整卡贴着被点的词弹出来，不跟元素走（词团会转，跟元素走会跑偏）
    else { anchorElRef.current = null; setAnchor(null); }
    if (forceFull || isAboveLevel(resolved.wordLevel, userLevel)) {
      setMinimalTip(null);
      setActiveWord({ ...resolved, speakOk: r.ok, speakNote: r.note, speakIsRecording: r.isRecording, speakEntry: r.entry ? { author: r.entry.author, license: r.entry.license, source: r.entry.source } : undefined });
    } else {
      setActiveWord(null);
      setMinimalTip({ display: resolved.display, key: resolved.key, phonetic: resolved.phonetic, zh: resolved.zh, pos: resolved.pos, wordLevel: resolved.wordLevel, speakIsRecording: r.isRecording, speakEntry: r.entry ? { author: r.entry.author, license: r.entry.license, source: r.entry.source } : undefined });
    }
  }, [words, activeWord, minimalTip, userLevel, readAnchor]);
  // 单词卡就近弹出：页面滚动 / 窗口大小变化时跟着被点单词走，始终贴在它旁边。
  useEffect(() => {
    if ((!activeWord && !minimalTip) || !anchorElRef.current) return;
    let raf = 0;
    const update = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = anchorElRef.current;
        if (el) setAnchor(readAnchor(el));
      });
    };
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
      cancelAnimationFrame(raf);
    };
  }, [activeWord, minimalTip, readAnchor]);
  return { activeWord, minimalTip, anchor, handleSelect };
}

/** Self-contained tappable text (own word card + auto-speak) for reading
 * text rendered outside ArticleReader/PlainReader — e.g. the grammar
 * page's sentence-anatomy demo. Same tokeniser, lookup and anchored card. */
export function TappableText({ text, words = [], className }: { text: string; words?: FocusWord[]; className?: string }) {
  const { activeWord, minimalTip, anchor, handleSelect } = useWordTap(words);
  return (
    <span className={className}>
      <WordTokens text={text} words={words} activeKey={activeWord?.display.toLowerCase() ?? minimalTip?.display.toLowerCase() ?? null} onSelect={handleSelect} />
      <WordCardSheet active={activeWord} anchor={anchor} onClose={() => handleSelect(null)} />
      <MinimalWordTip tip={minimalTip} anchor={anchor} onClose={() => handleSelect(null)} />
    </span>
  );
}

/* 目标词的全部表面形式（规则变形 + 少量不规则），高亮与出现次数共用一套口径
   —— 照搬原空间 reading.tsx wordForms / IRR。 */
const IRR: Record<string, string[]> = {
  save: ["saved", "saves", "saving", "savings"], lend: ["lent", "lends", "lending"], borrow: ["borrowed", "borrows", "borrowing"],
  grow: ["grew", "grows", "growing", "growth"], earn: ["earned", "earns", "earning", "earnings"],
  quiet: ["quietly"],
  leave: ["left"], spend: ["spent", "spends", "spending"], fee: ["fees"], expense: ["expenses"],
};
function wordForms(word: string): Set<string> {
  const b = word.toLowerCase();
  const s = new Set<string>([b, b + "s", b + "es", b + "ed", b + "d", b + "ing", ...(IRR[b] ?? [])]);
  if (b.endsWith("e")) { const st = b.slice(0, -1); s.add(st + "ing"); s.add(st + "d"); s.add(st + "ed"); }
  if (b.endsWith("y")) { const st = b.slice(0, -1); s.add(st + "ies"); s.add(st + "ied"); }
  return s;
}
/* 例句里把目标词标红（用户 2026-12-03：例子中使用的该单词标红；
   2026-12-03 18:54 用户：例子不需要加黑——目标词只标红、不加粗）：
   按 wordForms 的全部词形、整词、忽略大小写匹配；标红的是
   句子中实际出现的那个词形（含屈折），其余文字不动。 */
function highlightTarget(text: string, word: string): ReactNode {
  const forms = wordForms(word);
  const parts = text.split(/([A-Za-z]+)/g);
  return parts.map((p, i) =>
    p && forms.has(p.toLowerCase()) ? (
      <span key={i} className="text-[#C8432B]">{p}</span>
    ) : (
      <span key={i}>{p}</span>
    )
  );
}
export function countWords(word: string, texts: string[]): number {
  const forms = wordForms(word);
  let n = 0;
  for (const t of texts) for (const tk of t.toLowerCase().match(/[a-z]+/g) ?? []) if (forms.has(tk)) n++;
  return n;
}

/* 目标词列表（原空间 MaterialCard / ArticleCard 的目标词区，原样）：
   浅金圆角 chip（与正文同款），点中变红底白字；chip 上带 ×出现次数。 */
export function FocusWordPanel({
  words,
  active,
  anchor,
  onSelect,
  counts,
  title,
  minimalTip,
}: {
  words: FocusWord[];
  active: ResolvedWord | null;
  anchor?: WordAnchor | null;
  onSelect: WordSelect;
  counts?: Map<string, number>;
  title?: string;
  minimalTip?: MinimalWordTipData | null;
}) {
  return (
    <div className="mt-3 rounded-lg bg-[var(--bg)] p-3">
      <p className="text-sm">{title ?? "目标词"}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {words.map((w) => {
          const lit = active?.key === w.w.toLowerCase();
          return (
            <button
              key={w.w}
              onClick={(e) => onSelect(w.w, e.currentTarget)}
              className={`en rounded-full px-3 py-1.5 text-sm ${lit ? "bg-[var(--accent)] text-white" : "bg-[var(--key-bg)] text-[var(--key-text)]"}`}
              title={w.zh ?? ""}
            >
              {w.w} <span className="text-[11px] font-black">×{counts?.get(w.w.toLowerCase()) ?? 0}</span>
            </button>
          );
        })}
      </div>
      <WordCardSheet active={active} anchor={anchor} onClose={() => onSelect(null)} />
      <MinimalWordTip tip={minimalTip ?? null} anchor={anchor} onClose={() => onSelect(null)} />
    </div>
  );
}

function FocusText({
  text,
  words,
  activeWord,
  onSelect,
}: {
  text: string;
  words: FocusWord[];
  activeWord: string | null;
  onSelect: WordSelect;
}) {
  // Every word tappable (was: only focus words were spans, the rest plain
  // text). Kept as the shared renderer so role segments, selected
  // sentences and plain text all go through the same tokeniser.
  return <WordTokens text={text} words={words} activeKey={activeWord} onSelect={onSelect} />;
}

function SentenceDot({ selected, onToggle }: { selected: boolean; onToggle: () => void }) {
  // 照搬原空间 cleanread / reading.tsx 的句末小点：11px、px-0.5，平时
  // dim 45% 透明，选中变红加粗不透明。网站旧版继承正文 15px、宽 16px，
  // 小点偏大偏粗。
  return (
    <button
      onClick={onToggle}
      aria-label={selected ? "取消选中整句" : "选中整句"}
      className={`min-h-0 cursor-pointer px-0.5 align-middle text-[11px] leading-none ${selected ? "font-black text-[var(--accent)] opacity-100" : "text-[var(--dim)] opacity-45"}`}
    >
      •
    </button>
  );
}

export type ReaderSentence = {
  parts: { t: string; role: string }[];
  zh?: string;
};

/**
 * Reader for sentences that carry part/role segmentation (graded reading,
 * AO3 excerpts). Default view is clean plain text; roles only colour inside
 * a selected sentence. Predicates in clean text carry a red underline
 * (no bold) so they stay findable without breaking the clean look.
 */
export function ArticleReader({
  sentences,
  words,
  sentenceNotes,
  fullZh,
  grammar,
  quiz,
  note,
  sentenceAudio,
  panelTitle,
}: {
  sentences: ReaderSentence[];
  words: FocusWord[];
  sentenceNotes?: { g?: string; s?: string }[];
  fullZh?: string;
  grammar?: string[];
  quiz?: { q: string; options: string[]; answer: number; explain?: string }[];
  note?: string;
  sentenceAudio?: (string | null)[];
  panelTitle?: string;
}) {
  const { activeWord, minimalTip, anchor, handleSelect } = useWordTap(words);
  const [selected, setSelected] = useState<number | null>(null);

  const renderSentence = (s: ReaderSentence, idx: number) => {
    const isSel = selected === idx;
    const inner = s.parts.map((p, i) => {
      if (!isSel) {
        const ft = (
          <FocusText key={i} text={p.t} words={words} activeWord={activeWord?.display.toLowerCase() ?? null} onSelect={handleSelect} />
        );
        // Clean text: predicate bold + red underline — original PRED_WORD.
        return p.role === "pred" ? (
          <span key={i} className="font-bold underline decoration-[var(--accent)] decoration-2 underline-offset-[3px]">{ft}</span>
        ) : (
          ft
        );
      }
      // Selected sentence: words stay tappable (was words=[] — every word
      // inside a selected sentence was dead). Role colours are unchanged.
      return (
        <span key={i} className={ROLE_CLASS} style={ROLE_STYLE[p.role] ?? {}}>
          <FocusText text={p.t} words={words} activeWord={activeWord?.display.toLowerCase() ?? null} onSelect={handleSelect} />
        </span>
      );
    });
    return (
      <span key={idx}>
        {isSel ? (
          <span className="rounded-[6px] px-[3px] py-[2px]" style={SELECTED_STYLE}>
            {inner}
          </span>
        ) : (
          inner
        )}
        <SentenceDot selected={isSel} onToggle={() => setSelected(isSel ? null : idx)} />{" "}
      </span>
    );
  };

  const selNote = selected !== null ? sentenceNotes?.[selected] : undefined;
  const selText = selected !== null && sentences[selected] ? sentences[selected].parts.map((p) => p.t).join("") : "";
  const bodyTexts = useMemo(() => sentences.map((s) => s.parts.map((p) => p.t).join("")), [sentences]);
  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const w of words) map.set(w.w.toLowerCase(), countWords(w.w, bodyTexts));
    return map;
  }, [words, bodyTexts]);
  return (
    <div>
      <p className="en text-[15px] leading-[2.05]">
        {sentences.map((s, i) => renderSentence(s, i))}
      </p>
      {note && <p className="mt-1 text-xs text-[var(--dim)]">{note}</p>}
      {selected !== null && sentences[selected] && (
        <div className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-sm" role="status">
          <p>
            <span className="text-[var(--dim)]">选中句：</span>
            {selText}
          </p>
          <SentRoleLegend />
          <div className="mt-2">
            <AudioButton src={sentenceAudio?.[selected] ?? null} text={selText} label="🔊 点读这句" />
          </div>
          {sentences[selected].zh && <p className="mt-2">单句翻译：{sentences[selected].zh}</p>}
          {selNote?.g && <p className="mt-1">语法：{selNote.g}</p>}
          {selNote?.s && <p className="mt-1">讲法：{selNote.s}</p>}
          <button onClick={() => setSelected(null)} className="mt-2 text-xs text-[var(--dim)] underline underline-offset-2">
            收起句子卡
          </button>
        </div>
      )}
      <FocusWordPanel words={words} active={activeWord} anchor={anchor} onSelect={handleSelect} counts={counts} title={panelTitle} minimalTip={minimalTip} />
      {grammar && grammar.length > 0 && (
        <div className="mt-3">
          <p className="text-sm font-bold">本篇语法点（都连回语法篇）</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[13px] leading-relaxed text-[var(--dim)]">
            {grammar.map((g, i) => (
              <li key={i}>{g}</li>
            ))}
          </ul>
        </div>
      )}
      {fullZh && (
        <details className="mt-3">
          <summary className="min-h-0 cursor-pointer text-xs font-bold text-[var(--dim)] underline decoration-dotted underline-offset-4 hover:text-[var(--accent)]">
            · · · 全文翻译 / 解析答案
          </summary>
          <div className="mt-2 rounded-lg bg-[var(--bg)] p-3">
            <p className="text-[11px] font-black tracking-wide text-[var(--gold)]">整篇翻译（大白话）</p>
            <p className="mt-1 text-sm leading-relaxed">{fullZh}</p>
          </div>
        </details>
      )}
      {quiz && quiz.length > 0 && (
        <details className="mt-2 text-sm">
          <summary className="min-h-0 cursor-pointer text-xs font-bold text-[var(--dim)] underline decoration-dotted underline-offset-4 hover:text-[var(--accent)]">理解自测</summary>
          <div className="mt-2 space-y-3">
            {quiz.map((q, i) => (
              <div key={i}>
                <p>
                  {i + 1}. {q.q}
                </p>
                <p className="text-[var(--dim)]">{q.options.join(" / ")}</p>
                <details className="mt-1">
                  <summary className="cursor-pointer text-gray-400">答案</summary>
                  <p className="mt-1">
                    {q.options[q.answer]}
                    {q.explain ? ` —— ${q.explain}` : ""}
                  </p>
                </details>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}

import { splitSentences } from "../lib/text";
export { splitSentences };

/**
 * Reader for plain text (daily passages, writing samples, non-fiction).
 * A selected sentence is segmented at render time by the original's
 * rule-based analyser (one-word-one-predicate); when it finds no
 * predicate the sentence gets only the light block — no colours invented.
 * Long sentences pass `alwaysSegments` (lib/long-segments.ts: hand-checked
 * against each sentence's backbone, because the analyser mislabels most
 * long sentences): then the role colours are on by default — no need to
 * tap the sentence dot first — and a trunk strip (subj/pred/obj only, same
 * colours) sits under the sentence. Word tap, the dot, the sentence card
 * and the audio buttons all keep working exactly as before.
 */
export function PlainReader({
  text,
  words,
  sentenceZh,
  cardNote,
  showSpeakAll,
  sentenceAudio,
  alwaysSegments,
  // 每日三篇专用（其他页不传，行为一处不动）：
  // tap —— 包级共享点词状态（词组卡 + 三篇正文共用一个 activeWord，
  // 照搬原空间 daily.tsx 的包级 activeWord；不传则各篇各自维护）；
  // showWordPanel —— false 时不渲染每篇下面的目标词面板（词组卡只在
  // 包头出现一次，照搬原空间）；speakAllLabel —— 全文朗读按钮文字
  // （原空间每日三篇是“全文朗读（本篇）”）；
  // grammarForSentence / styleForSentence —— 句子卡第二/三层的内容
  // （原空间 SentenceLayers：翻译默认展开，语法结构、文风与重点词点开才看）。
  tap,
  showWordPanel = true,
  speakAllLabel,
  grammarForSentence,
  styleForSentence,
}: {
  text: string;
  words: FocusWord[];
  sentenceZh?: string[];
  cardNote?: string;
  showSpeakAll?: boolean;
  sentenceAudio?: (string | null)[];
  alwaysSegments?: PlainSeg[] | null;
  tap?: { activeWord: ResolvedWord | null; minimalTip?: MinimalWordTipData | null; anchor: WordAnchor | null; handleSelect: WordSelect };
  showWordPanel?: boolean;
  speakAllLabel?: string;
  grammarForSentence?: (idx: number) => string[];
  styleForSentence?: (idx: number) => string[];
}) {
  const ownTap = useWordTap(words);
  const { activeWord, minimalTip, anchor, handleSelect } = tap ?? ownTap;
  const [selected, setSelected] = useState<number | null>(null);
  const sentences = useMemo(() => splitSentences(text), [text]);
  const selSegs: PlainSeg[] | null = useMemo(
    () => (selected !== null && sentences[selected] ? analyzePlainSentence(sentences[selected]) : null),
    [selected, sentences]
  );
  const selHasRoles = selSegs ? hasRoleSegmentation(selSegs) : false;
  // Long sentences: verified segments, always on (single-sentence text only).
  const alwaysSegs = alwaysSegments && sentences.length === 1 ? alwaysSegments : null;
  const alwaysHasRoles = alwaysSegs ? hasRoleSegmentation(alwaysSegs) : false;
  const cardHasRoles = selected === 0 && alwaysSegs ? alwaysHasRoles : selHasRoles;
  const trunkSegs = useMemo(() => (alwaysSegs ? longTrunkSegments(alwaysSegs) : []), [alwaysSegs]);
  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const w of words) map.set(w.w.toLowerCase(), countWords(w.w, [text]));
    return map;
  }, [words, text]);

  const renderPlainSentence = (s: string, i: number) => {
    const isSel = selected === i;
    let inner: ReactNode;
    // Long sentences: verified segments, colours on by default.
    // Other plain text: colours only inside the selected sentence.
    const segs = alwaysSegs && i === 0 ? alwaysSegs : isSel ? selSegs : null;
    const coloured = alwaysSegs && i === 0 ? alwaysHasRoles : isSel && selSegs !== null && selHasRoles;
    if (coloured && segs) {
      inner = (
        <>
          {segs.map((seg, j) => (
            <span key={j} className={ROLE_CLASS} style={ROLE_STYLE[seg.role] ?? {}}>
              <FocusText text={seg.t} words={words} activeWord={activeWord?.display.toLowerCase() ?? null} onSelect={handleSelect} />
            </span>
          ))}
        </>
      );
    } else {
      inner = <FocusText text={s} words={words} activeWord={activeWord?.display.toLowerCase() ?? null} onSelect={handleSelect} />;
    }
    return (
      <span key={i}>
        {isSel ? (
          <span className="rounded-[6px] px-[3px] py-[2px]" style={SELECTED_STYLE}>
            {inner}
          </span>
        ) : (
          inner
        )}
        <SentenceDot selected={isSel} onToggle={() => setSelected(isSel ? null : i)} />{" "}
      </span>
    );
  };

  return (
    <div>
      <p className="en text-[15px] leading-[1.95]">
        {sentences.map((s, i) => renderPlainSentence(s, i))}
      </p>
      {alwaysSegs && trunkSegs.length > 0 && (
        <p className="mt-2 flex flex-wrap items-baseline gap-x-1 text-[15px] leading-[1.95]" aria-label="主干">
          <span className="mr-1 shrink-0 text-[11px] font-bold text-[var(--dim)]">主干</span>
          {trunkSegs.map((seg, j) => (
            <span key={j} className={ROLE_CLASS} style={ROLE_STYLE[seg.role] ?? {}}>
              {seg.t}
            </span>
          ))}
        </p>
      )}
      {showSpeakAll && (
        <div className="mt-2">
          <AudioButton src={sentenceAudio && sentenceAudio.length === 1 ? sentenceAudio[0] : null} text={text} label={speakAllLabel ?? "🔊 全文朗读"} />
        </div>
      )}
      {selected !== null && sentences[selected] && (
        <div className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-sm" role="status">
          <p>
            <span className="text-[var(--dim)]">选中句：</span>
            {sentences[selected]}
          </p>
          {cardHasRoles && <SentRoleLegend />}
          <div className="mt-2">
            <AudioButton src={sentenceAudio?.[selected] ?? null} text={sentences[selected]} label="🔊 点读这句" />
          </div>
          {grammarForSentence || styleForSentence ? (
            // 原空间 SentenceLayers 三层：第一层整句翻译默认展开，第二层
            // 语法结构、第三层文风与重点词点开才看（每日三篇专用）。
            <div className="mt-3">
              <div className="rounded-lg bg-[var(--bg)] p-3">
                <p className="text-[11px] font-black tracking-wide text-[var(--gold)]">第一层 · 整句翻译（大白话）</p>
                <p className="mt-1 text-sm leading-relaxed">{sentenceZh?.[selected] ?? "本句翻译暂缺，先看下方大意和语法层，自己试着翻一翻。"}</p>
              </div>
              <details className="mt-2 rounded-lg border border-[var(--border)]">
                <summary className="min-h-0 cursor-pointer px-3 py-2 text-left text-[13px] font-bold">第二层 · 语法结构（一词一谓主干）</summary>
                <div className="px-3 pb-3 text-[13px] leading-relaxed">
                  {cardNote && <p className="rounded bg-[var(--surface2)] px-2 py-1.5"><span className="font-black">主干：</span>{cardNote}</p>}
                  {(grammarForSentence?.(selected) ?? []).length > 0 && (
                    <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[var(--dim)]">
                      {grammarForSentence!(selected).map((g) => <li key={g}>{g}</li>)}
                    </ul>
                  )}
                </div>
              </details>
              <details className="mt-2 rounded-lg border border-[var(--border)]">
                <summary className="min-h-0 cursor-pointer px-3 py-2 text-left text-[13px] font-bold">第三层 · 文风与重点词</summary>
                <div className="space-y-1.5 px-3 pb-3 text-[13px] leading-relaxed text-[var(--dim)]">
                  {(styleForSentence?.(selected) ?? []).length > 0
                    ? styleForSentence!(selected).map((s) => <p key={s}>{s}</p>)
                    : <p>本句没有特别的文风机关，重点词都在正文里用浅金圆角标着，点词看词卡。</p>}
                </div>
              </details>
            </div>
          ) : (
            <>
              {sentenceZh?.[selected] && <p className="mt-2">单句翻译：{sentenceZh[selected]}</p>}
              {cardNote && <p className="mt-1 text-[var(--dim)]">{cardNote}</p>}
            </>
          )}
          {!cardHasRoles && (
            <p className="mt-1 text-xs text-[var(--dim)]">
              这句按一词一谓没能找到主干，只加浅色块，未硬凑分色。
            </p>
          )}
          <button onClick={() => setSelected(null)} className="mt-2 text-xs text-[var(--dim)] underline underline-offset-2">
            收起句子卡
          </button>
        </div>
      )}
      {showWordPanel && <FocusWordPanel words={words} active={activeWord} anchor={anchor} onSelect={handleSelect} counts={counts} minimalTip={minimalTip} />}
    </div>
  );
}

/** Invisible-entry details wrapper (grey small summary, no button chrome). */
export function HiddenDetails({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details className="mt-2 text-sm">
      <summary className="min-h-0 cursor-pointer text-xs font-bold text-[var(--dim)] underline decoration-dotted underline-offset-4 hover:text-[var(--accent)]">{label}</summary>
      <div className="mt-2">{children}</div>
    </details>
  );
}
