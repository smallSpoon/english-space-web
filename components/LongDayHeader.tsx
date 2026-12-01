// 长难句“日标题 + 今日目标词”——照搬原空间的两段结构，不要把两段压成一行：
// 原空间 long.tsx:277 日标题是一行 h4（宋体 18px / font-black），目标词是下面
// 单独一张卡（long.tsx:282-293）；每日生成版是 daily-gen.tsx:283 + 287 的同款
// 小一号写法。字号全部取原空间 theme.css 的刻度（lg 18 / xl 20 / base 16 /
// sm 14 / 13px），颜色全部取原空间变量（--text / --dim / --gold-soft /
// --gold / --border / --surface），没有自定字号颜色。
// 响应式只靠 flex-wrap 换行，不改样式。
"use client";

import { useState } from "react";
import Link from "next/link";
import { speakText } from "../lib/speak";
import { WORD_IPA } from "../lib/content";

type Word = {
  w: string;
  phonetic?: string;
  ph?: string;
  pos?: string;
  zh?: string;
  f?: string;
};

export default function LongDayHeader({
  day,
  date,
  theme,
  word,
  variant = "static",
}: {
  day?: number | string;
  date?: string;
  theme: string;
  word?: Word | null;
  variant?: "static" | "generated";
}) {
  const [speakNote, setSpeakNote] = useState("");
  const w = word?.w ?? "";
  const phonetic = word?.phonetic ?? word?.ph ?? "";
  const sound = w ? (WORD_IPA as Record<string, any>)[w.toLowerCase()]?.[1] : undefined;
  const hear = (rate: number) => {
    if (!speakText(w, rate))
      setSpeakNote("此设备不支持朗读发音，请照着音标自己读两遍——认人先听清名字，读出声也算数。");
    else setSpeakNote("");
  };

  return (
    <div>
      <h4 className="font-serif-d text-lg font-black">
        {variant === "generated" ? (
          <>今日长难句 · {theme}</>
        ) : (
          <>
            第 {day} 天{date ? `（${date}）` : ""} — {theme}
          </>
        )}
      </h4>

      {word && variant === "static" && (
        <div className="mt-3 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
          <h5 className="font-serif-d text-base font-bold">今日目标词 · 三句共用（先认人，再拆句）</h5>
          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-2">
            <span className="en text-xl font-bold">{w}</span>
            {phonetic && <span className="text-sm text-[var(--dim)]">{phonetic}</span>}
            <button
              type="button"
              onClick={() => hear(0.9)}
              aria-label={`听 ${w} 的读音（正常语速）`}
              className="rounded-full border border-[var(--border)] px-3 py-1 text-xs font-bold"
            >
              🔊 听读音
            </button>
            <button
              type="button"
              onClick={() => hear(0.55)}
              aria-label={`慢速听 ${w} 的读音`}
              className="rounded-full border border-[var(--border)] px-3 py-1 text-xs font-bold"
            >
              🐢 慢速
            </button>
            {sound && (
              <Link
                href="/pronunciation"
                className="rounded-full bg-[var(--gold-soft)] px-3 py-1 text-xs font-bold text-[var(--gold)]"
              >
                去学这个音 /{sound}/ →
              </Link>
            )}
            <span className="text-sm">
              {word.pos ? `${word.pos} · ` : ""}
              {word.zh}
            </span>
          </p>
          {speakNote && <p className="mt-1 text-xs text-[var(--accent)]">{speakNote}</p>}
          {word.f && (
            <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--dim)]">
              <span className="font-bold text-[var(--text)]">单词本身的特征：</span>
              {word.f}
            </p>
          )}
        </div>
      )}

      {word && variant === "generated" && (
        <div className="mt-2 rounded-lg bg-[var(--bg)] p-3 text-sm leading-relaxed">
          <p className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-black text-[var(--gold)]">今日目标词 · 三句共用</span>
            <span className="en text-base font-bold">{w}</span>
            {phonetic && <span className="text-[var(--dim)]">{phonetic}</span>}
            <span>
              {word.pos ? `${word.pos} ` : ""}
              {word.zh}
            </span>
            <button
              type="button"
              onClick={() => hear(0.9)}
              aria-label={`听 ${w} 的读音`}
              className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 text-xs font-bold"
            >
              🔊
            </button>
            {sound && (
              <Link
                href="/pronunciation"
                className="rounded-full bg-[var(--gold-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--gold)]"
              >
                去学这个音 /{sound}/ →
              </Link>
            )}
          </p>
          {speakNote && <p className="mt-1 text-xs text-[var(--accent)]">{speakNote}</p>}
          {word.f && <p className="mt-1 text-[13px] text-[var(--dim)]">单词特征：{word.f}</p>}
        </div>
      )}
    </div>
  );
}
