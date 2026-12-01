"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import SpeakButton from "./SpeakButton";
import AudioButton from "./AudioButton";
import { analyzePlainSentence, hasRoleSegmentation, type PlainSeg } from "../lib/plain-segment";
import { findOccurrences } from "../lib/occurrences";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/auth";

/**
 * Shared reading typography — the original space's rules, kept as-is
 * (client/src/theme.css + cleanread.tsx), only the page layout is
 * responsive. Original tokens: --bg #F7F3EB, --surface #FDFBF7,
 * --accent #C8432B, --gold #9A7414, --key-bg #F5ECD2.
 * - Clean body text; focus words are pills: pale gold bg + gold-brown
 *   text before tap, red bg + white text when lit. Normal weight, never bold.
 * - Predicate in clean text: red underline only (no bold — the settled
 *   user rule; the original's bold+underline pred mark was revised by
 *   the user to no-bold light gold / red underline).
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
      <span className="font-bold text-gray-500">原文里这句已整句托底，色块是：</span>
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

export function FocusWordPanel({
  words,
  activeWord,
  onSelect,
}: {
  words: FocusWord[];
  activeWord: string | null;
  onSelect: (w: string | null) => void;
}) {
  const { user } = useAuth();
  const active = words.find((w) => w.w.toLowerCase() === activeWord) ?? null;
  const [saveMsg, setSaveMsg] = useState("");
  const occs = useMemo(() => (active ? findOccurrences(active.w) : []), [active]);

  const saveWord = async () => {
    if (!active) return;
    setSaveMsg("");
    if (supabase && user) {
      const { error } = await supabase.from("word_progress").upsert(
        { user_id: user.id, word: active.w.toLowerCase(), familiarity: "unfamiliar" },
        { onConflict: "user_id,word" }
      );
      setSaveMsg(error ? `存档失败：${error.message}` : "已存进认人档案（不熟）。去单词篇继续认它。");
      return;
    }
    try {
      const key = "esw-word-friends";
      const cur = JSON.parse(localStorage.getItem(key) ?? "[]") as string[];
      if (!cur.includes(active.w.toLowerCase())) {
        cur.push(active.w.toLowerCase());
        localStorage.setItem(key, JSON.stringify(cur));
      }
      setSaveMsg("已存进本机认人档案（仅本机，未登录）。登录后可同步到账号。");
    } catch {
      setSaveMsg("本机保存失败。");
    }
  };

  return (
    <div className="mt-3">
      <div className="flex flex-wrap gap-1.5">
        {words.map((w) => {
          const lit = activeWord === w.w.toLowerCase();
          return (
            <button
              key={w.w}
              onClick={() => onSelect(lit ? null : w.w.toLowerCase())}
              className={`text-sm px-2.5 py-1 rounded-full ${lit ? "bg-[#C8432B] text-white" : "bg-[#F5ECD2] text-[#9A7414]"}`}
              title={w.zh ?? ""}
            >
              {w.w}
              {w.pos ? <span className="opacity-70"> {w.pos}</span> : ""}
            </button>
          );
        })}
      </div>
      {active && (
        <div className="mt-2 rounded border bg-white p-3 text-sm" role="status">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-base">{active.w}</span>
            {active.phonetic && <span className="text-gray-500">{active.phonetic}</span>}
            {active.pos && <span className="text-gray-500">{active.pos}</span>}
            <SpeakButton text={active.w} label="🔊 读音" />
            <button onClick={() => onSelect(null)} className="text-gray-400 text-xs underline underline-offset-2">
              收起
            </button>
          </div>
          {active.zh && <p className="mt-1">{active.zh}</p>}
          {active.f && <p className="mt-1 text-gray-600">{active.f}</p>}
          {active.colloc && active.colloc.length > 0 && (
            <p className="mt-1 text-gray-600">搭配：{active.colloc.join("；")}</p>
          )}
          <details className="mt-2">
            <summary className="cursor-pointer text-gray-400">展开更多：去学发音 / 存档 / 出现记录</summary>
            <div className="mt-2 space-y-2">
              <p>
                <Link href="/pronunciation" className="underline">去学这个音（发音篇）→</Link>
                {" · "}
                <Link href="/words" className="underline">看单词卡介绍（单词篇）→</Link>
              </p>
              <p>
                <button onClick={saveWord} className="rounded-full border px-3 py-1 text-xs bg-white">存进认人档案</button>
                {saveMsg && <span className="ml-2 text-xs text-gray-600">{saveMsg}</span>}
              </p>
              <div>
                <p className="font-bold text-[13px]">靠原文情景记它 · 出现记录（{occs.reduce((a, o) => a + o.count, 0)} 次）</p>
                {occs.length === 0 ? (
                  <p className="mt-1 text-xs text-gray-500">这个词在本空间其他阅读材料里还没有出现记录——读得越多，它的「出现记录」越长。</p>
                ) : (
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {occs.map((o, i) => (
                      <Link key={i} href={o.href} className="rounded-full border px-2.5 py-1 text-xs bg-white hover:bg-[#F7F3EB]">
                        回到原文：{o.label} <span className="text-gray-500">×{o.count}</span> →
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </details>
        </div>
      )}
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
  onSelect: (w: string | null) => void;
}) {
  const segs = useMemo(() => splitByFocusWords(text, words), [text, words]);
  return (
    <>
      {segs.map((s, i) =>
        s.focus ? (
          <span
            key={i}
            onClick={() => onSelect(activeWord === s.focus ? null : s.focus)}
            className={activeWord === s.focus ? FOCUS_LIT : FOCUS_IDLE}
          >
            {s.text}
          </span>
        ) : (
          <span key={i}>{s.text}</span>
        )
      )}
    </>
  );
}

function SentenceDot({ selected, onToggle }: { selected: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      aria-label={selected ? "取消选中整句" : "选中整句"}
      title={selected ? "取消选中整句" : "点小点选中整句"}
      className={`inline-block w-4 text-center align-baseline leading-none ${selected ? "text-[#C8432B]" : "text-gray-300 hover:text-gray-500"}`}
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
}: {
  sentences: ReaderSentence[];
  words: FocusWord[];
  sentenceNotes?: { g?: string; s?: string }[];
  fullZh?: string;
  grammar?: string[];
  quiz?: { q: string; options: string[]; answer: number; explain?: string }[];
  note?: string;
  sentenceAudio?: (string | null)[];
}) {
  const [activeWord, setActiveWord] = useState<string | null>(null);
  const [selected, setSelected] = useState<number | null>(null);

  const renderSentence = (s: ReaderSentence, idx: number) => {
    const isSel = selected === idx;
    const inner = s.parts.map((p, i) => {
      if (!isSel) {
        const ft = (
          <FocusText key={i} text={p.t} words={words} activeWord={activeWord} onSelect={setActiveWord} />
        );
        // Clean text: predicate gets a red underline (normal weight, no bold).
        return p.role === "pred" ? (
          <span key={i} className="underline decoration-[#C8432B] decoration-2 underline-offset-[3px]">{ft}</span>
        ) : (
          ft
        );
      }
      return (
        <span key={i} className={ROLE_CLASS} style={ROLE_STYLE[p.role] ?? {}}>
          <FocusText text={p.t} words={[]} activeWord={null} onSelect={() => {}} />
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
  return (
    <div>
      <p className="en leading-8">
        {sentences.map((s, i) => renderSentence(s, i))}
      </p>
      {note && <p className="mt-1 text-xs text-gray-400">{note}</p>}
      {selected !== null && sentences[selected] && (
        <div className="mt-3 rounded border bg-white p-3 text-sm" role="status">
          <p>
            <span className="text-gray-500">选中句：</span>
            {selText}
          </p>
          <SentRoleLegend />
          <div className="mt-2">
            <AudioButton src={sentenceAudio?.[selected] ?? null} text={selText} label="🔊 点读这句" />
          </div>
          {sentences[selected].zh && <p className="mt-2">单句翻译：{sentences[selected].zh}</p>}
          {selNote?.g && <p className="mt-1">语法：{selNote.g}</p>}
          {selNote?.s && <p className="mt-1">讲法：{selNote.s}</p>}
          <button onClick={() => setSelected(null)} className="mt-2 text-xs text-gray-400 underline underline-offset-2">
            收起句子卡
          </button>
        </div>
      )}
      <FocusWordPanel words={words} activeWord={activeWord} onSelect={setActiveWord} />
      {grammar && grammar.length > 0 && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-gray-400">语法解析（点开）</summary>
          <ul className="mt-2 list-disc pl-5 space-y-1">
            {grammar.map((g, i) => (
              <li key={i}>{g}</li>
            ))}
          </ul>
        </details>
      )}
      {fullZh && (
        <details className="mt-2 text-sm">
          <summary className="cursor-pointer text-gray-400">整篇翻译（点开）</summary>
          <p className="mt-2 leading-7">{fullZh}</p>
        </details>
      )}
      {quiz && quiz.length > 0 && (
        <details className="mt-2 text-sm">
          <summary className="cursor-pointer text-gray-400">理解自测（点开）</summary>
          <div className="mt-2 space-y-3">
            {quiz.map((q, i) => (
              <div key={i}>
                <p>
                  {i + 1}. {q.q}
                </p>
                <p className="text-gray-600">{q.options.join(" / ")}</p>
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
 */
export function PlainReader({
  text,
  words,
  sentenceZh,
  cardNote,
  showSpeakAll,
  sentenceAudio,
}: {
  text: string;
  words: FocusWord[];
  sentenceZh?: string[];
  cardNote?: string;
  showSpeakAll?: boolean;
  sentenceAudio?: (string | null)[];
}) {
  const [activeWord, setActiveWord] = useState<string | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const sentences = useMemo(() => splitSentences(text), [text]);
  const selSegs: PlainSeg[] | null = useMemo(
    () => (selected !== null && sentences[selected] ? analyzePlainSentence(sentences[selected]) : null),
    [selected, sentences]
  );
  const selHasRoles = selSegs ? hasRoleSegmentation(selSegs) : false;

  const renderPlainSentence = (s: string, i: number) => {
    const isSel = selected === i;
    let inner: ReactNode;
    if (isSel && selSegs && selHasRoles) {
      inner = (
        <>
          {selSegs.map((seg, j) => (
            <span key={j} className={ROLE_CLASS} style={ROLE_STYLE[seg.role] ?? {}}>
              <FocusText text={seg.t} words={[]} activeWord={null} onSelect={() => {}} />
            </span>
          ))}
        </>
      );
    } else {
      inner = <FocusText text={s} words={words} activeWord={activeWord} onSelect={setActiveWord} />;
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
      <p className="en leading-8">
        {sentences.map((s, i) => renderPlainSentence(s, i))}
      </p>
      {showSpeakAll && (
        <div className="mt-2">
          <AudioButton src={sentenceAudio && sentenceAudio.length === 1 ? sentenceAudio[0] : null} text={text} label="🔊 全文朗读" />
        </div>
      )}
      {selected !== null && sentences[selected] && (
        <div className="mt-3 rounded border bg-white p-3 text-sm" role="status">
          <p>
            <span className="text-gray-500">选中句：</span>
            {sentences[selected]}
          </p>
          {selHasRoles && <SentRoleLegend />}
          <div className="mt-2">
            <AudioButton src={sentenceAudio?.[selected] ?? null} text={sentences[selected]} label="🔊 点读这句" />
          </div>
          {sentenceZh?.[selected] && <p className="mt-2">单句翻译：{sentenceZh[selected]}</p>}
          {cardNote && <p className="mt-1 text-gray-600">{cardNote}</p>}
          {!selHasRoles && (
            <p className="mt-1 text-xs text-gray-400">
              这句按一词一谓没能找到主干，只加浅色块，未硬凑分色。
            </p>
          )}
          <button onClick={() => setSelected(null)} className="mt-2 text-xs text-gray-400 underline underline-offset-2">
            收起句子卡
          </button>
        </div>
      )}
      <FocusWordPanel words={words} activeWord={activeWord} onSelect={setActiveWord} />
    </div>
  );
}

/** Invisible-entry details wrapper (grey small summary, no button chrome). */
export function HiddenDetails({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details className="mt-2 text-sm">
      <summary className="cursor-pointer text-gray-400">{label}</summary>
      <div className="mt-2">{children}</div>
    </details>
  );
}
