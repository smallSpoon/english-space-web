"use client";

// 主题拆分：原空间 long.tsx:277 日标题整行是 h4 宋体 18px / font-black，
// 主题原文是“主词：副标题”（如“桥：从实物到比喻”，7 天全是这个结构）。
// 用户指出副标题和主词一样大一样重、区别不开。本次只在原空间刻度里拆分，
// 不发明新字号颜色：主词保持 h4 的 18px / font-black / 墨色；副标题（含冒号）
// 用原空间已有的 text-base 16px / 正常字重 / dim 色 #5C6B64。无冒号的主题
// （如每日生成版“一座桥，两岸人”）整段保持主词样式，不硬拆。
// 2026-12-02 用户再要求：日期“（12月X日）”整段（含括号）变小变灰——用原空间
// 已有的 text-sm 14px / 正常字重 / dim 色；主题主词前加目标词英文（即 word.w，
// 7 天逐一核对过正好就是主题词的英文：bridge 桥 / memory 记忆 / promise 承诺 /
// journey 旅程 / silence 沉默 / evidence 证据 / curious 好奇），英文用原空间
// 红色 --accent #C8432B 显示，其他部分颜色不动。2026-12-02 用户再要求：标题里
// 主题词前面的英文首字母大写（Memory / Bridge / Promise / Journey / Silence /
// Evidence / Curious），只改标题那一处，目标词卡里的词本身保持小写原样。
// 只改静态版（长难句 7 天），每日生成版主题结构不同，不动。
function splitTheme(theme: string): { main: string; sub: string } {
  const i = theme.search(/[：:]/);
  if (i < 0) return { main: theme, sub: "" };
  return { main: theme.slice(0, i), sub: theme.slice(i) };
}
// 原空间 long.tsx:277 日标题是一行 h4（宋体 18px / font-black），目标词是下面
// 单独一张卡（long.tsx:282-293）；每日生成版是 daily-gen.tsx:283 + 287 的同款
// 小一号写法。字号全部取原空间 theme.css 的刻度（lg 18 / xl 20 / base 16 /
// sm 14 / 13px），颜色全部取原空间变量（--text / --dim / --gold-soft /
// --gold / --border / --surface），没有自定字号颜色。
// 响应式只靠 flex-wrap 换行，不改样式。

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
  // 标题里主题词前面的英文首字母大写（Memory / Bridge …），目标词卡仍用原样小写。
  const capW = w ? w.charAt(0).toUpperCase() + w.slice(1) : "";
  const phonetic = word?.phonetic ?? word?.ph ?? "";
  const sound = w ? (WORD_IPA as Record<string, any>)[w.toLowerCase()]?.[1] : undefined;
  const hear = (rate: number) => {
    if (!speakText(w, rate))
      setSpeakNote("此设备不支持朗读发音，请照着音标自己读两遍——认人先听清名字，读出声也算数。");
    else setSpeakNote("");
  };

  const { main: themeMain, sub: themeSub } = splitTheme(theme);

  return (
    <div>
      <h4 className="font-serif-d text-lg font-black">
        {variant === "generated" ? (
          <>
            今日长难句 · {themeMain}
            {themeSub && <span className="text-base font-normal text-[var(--dim)]">{themeSub}</span>}
          </>
        ) : (
          <>
            第 {day} 天
            {date ? <span className="text-sm font-normal text-[var(--dim)]">（{date}）</span> : ""} —{" "}
            {w ? <span className="en text-[var(--accent)]">{capW}</span> : ""}
            {w ? " " : ""}
            {themeMain}
            {themeSub && <span className="text-base font-normal text-[var(--dim)]">{themeSub}</span>}
          </>
        )}
      </h4>

      {word && variant === "static" && (
        <div className="mt-3 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
          <h5 className="font-serif-d text-base font-bold">今日目标词 · 三句共用（先认人，再拆句）</h5>
          {/* 目标词卡分层（原空间 long.tsx:282-293 的字号照搬，只把原来挤在一行的
              内容按层级分成三行，不改字号颜色）：第 1 行词本身最大——bridge
              Georgia 20px 加粗 + 音标 14px 淡色；第 2 行词性·中文意思 14px；
              第 3 行三个小按钮 12px 加粗；特征说明 13px 淡色最弱。 */}
          <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
            <span className="en text-xl font-bold">{w}</span>
            {phonetic && <span className="text-sm text-[var(--dim)]">{phonetic}</span>}
          </p>
          <p className="mt-1 text-sm">
            {word.pos ? `${word.pos} · ` : ""}
            {word.zh}
          </p>
          <p className="mt-2 flex flex-wrap gap-2">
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
