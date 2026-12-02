// Daily-three pack renderer — ONE component for both the static archive
// (42 packs, 8 target words) and the daily generated packs (5 target
// words). Same components, same fields, same hidden-by-default
// translations: the generated version is never a simplified render.
// Static packs carry extra imitate/para/apply/ref blocks; generated
// packs do not, and the block is simply omitted then.
// Pack shape (either):
//   { level, day?, date?, theme, targetWords: [{w,pos,zh,f,ph?}],
//     passages: [{index?,title,text,gist,ladder,forms,sentenceZh,
//                  sentenceAudio?}], imitate?, para?, apply?, ref? }
//
// 样式照搬原空间 client/src/daily.tsx（只做响应式适配，不发明样式）：
// - 包本身没有外层卡片，包头 + 词组卡 + 三篇卡片直接排在页面上；
// - 包头 h4 宋体 18px / font-black，日期括号 14px 正常字重灰色（已按
//   用户要求改过，保留）；下面两行来源标注是 12px dim；
// - 词组卡：rounded-[14px] border bg surface p-4，标题宋体 16px 加粗，
//   chip 是 KEY_CHIP / ACTIVE_CHIP（浅金底金棕字，点中红底白字），
//   chip 上带 ×出现次数（11px 加粗）；
// - 每篇是 article 卡片 rounded-[14px] border bg surface p-4，标题
//   en 宋体 16px 加粗“1. My Morning”，难度阶梯是单独一行的红色小字
//   pill：11px 加粗、红字 #C8432B、浅红底 #F9E8E2（原空间 daily.tsx:238
//   的原样，用户点名的那处）；大意在文末，13px dim，上方虚线分隔；
// - 正文 en 15px / 行高 1.95，重点词浅金 pill（点中红底白字，字重正常
//   不加粗），句末小点 11px；句子卡分三层（翻译默认展开，语法结构、
//   文风与重点词点开才看）；
// - 文末全文翻译是隐形入口：灰色虚线小字“· · · 全文翻译 / 解析答案”，
//   点开是整篇翻译 + 逐句对照（原句加粗 → 翻译 → 解析注）；
// - “同一词三种用法”对照表是金边卡片（2px 金边），每词一行，
//   “第 X 篇”是红色加粗，形式词是红色加粗。

"use client";

import { useMemo, useState } from "react";
import { PlainReader, HiddenDetails, WordCardSheet, MinimalWordTip, TappableText, useWordTap } from "./reader";
import { splitSentences } from "../lib/text";

export function packWords(pack: any) {
  return (pack.targetWords ?? []).map((w: any) => ({
    w: w.w,
    pos: w.pos,
    zh: w.zh,
    f: w.f,
    phonetic: w.phonetic ?? w.ph,
    colloc: w.colloc,
  }));
}

/** 原空间 daily.tsx 的词形口径（规则变形 + 不规则过去式），只用于
 * 统计目标词在三篇里的出现次数；正文高亮与单词卡查词走 reader.tsx。 */
const IRR: Record<string, string[]> = {
  leave: ["left"], buy: ["bought"], wake: ["woke", "woken"], sing: ["sang"], draw: ["drew"],
  grow: ["grew"], become: ["became"], eat: ["ate"], drink: ["drank"], run: ["ran"], take: ["took"],
  feel: ["felt"], sleep: ["slept"], keep: ["kept"], come: ["came"], go: ["went"], see: ["saw"],
  make: ["made"], say: ["said"], think: ["thought"], bring: ["brought"], teach: ["taught"],
  catch: ["caught"], find: ["found"], give: ["gave"], speak: ["spoke"], choose: ["chose"],
  drive: ["drove"], forget: ["forgot"], stand: ["stood"], understand: ["understood"], pay: ["paid"],
  lose: ["lost"], win: ["won"], build: ["built"], send: ["sent"], spend: ["spent"], break: ["broke"],
  wear: ["wore"], fall: ["fell"], fly: ["flew"], sit: ["sat"], swim: ["swam"], begin: ["began"],
  hold: ["held"], meet: ["met"], tell: ["told"], lead: ["led"], rise: ["rose"], shake: ["shook"],
};
function wordForms(word: string): Set<string> {
  const b = word.toLowerCase();
  const s = new Set<string>([b, b + "s", b + "es", b + "ed", b + "d", b + "ing", b + "ies", ...(IRR[b] ?? [])]);
  if (b.endsWith("e")) { const st = b.slice(0, -1); s.add(st + "ing"); s.add(st + "d"); s.add(st + "ed"); }
  if (b.endsWith("y")) { const st = b.slice(0, -1); s.add(st + "ies"); s.add(st + "ied"); }
  if (b.endsWith("f")) s.add(b.slice(0, -1) + "ves");
  const last = b[b.length - 1]!;
  if ("bcdfgklmnprstz".includes(last)) { s.add(b + last + "ed"); s.add(b + last + "ing"); }
  return s;
}
function countWord(word: string, texts: string[]): number {
  const forms = wordForms(word);
  let n = 0;
  for (const t of texts) for (const tk of t.toLowerCase().match(/[a-z]+/g) ?? []) if (forms.has(tk)) n++;
  return n;
}

/** 文末隐形入口：全文翻译 / 解析答案（原空间 cleanread.tsx
 * FullTranslation 的原样：灰色虚线小字入口，点开是整篇翻译 +
 * 逐句对照）。“（先自己读完再点开）”那半句按全站极简规则已删。 */
function PassageFullTranslation({ ps, pack }: { ps: any; pack: any }) {
  const [open, setOpen] = useState(false);
  const zhArr: string[] = ps.sentenceZh ?? [];
  const fullZh = zhArr.join("");
  if (!fullZh && zhArr.length === 0) {
    return (
      <div className="mt-3">
        <p className="text-xs font-bold text-[var(--dim)]">整篇大意（本篇逐句翻译暂缺，先看大意）</p>
        <p className="mt-1 text-sm leading-relaxed">{ps.gist}</p>
      </div>
    );
  }
  return (
    <div className="mt-3">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="min-h-0 text-xs font-bold text-[var(--dim)] underline decoration-dotted underline-offset-4">
        {open ? "收起全文翻译 / 解析答案 ↑" : "· · · 全文翻译 / 解析答案"}
      </button>
      {open && (
        <div className="mt-2 rounded-lg bg-[var(--bg)] p-3">
          {fullZh && (
            <>
              <p className="text-[11px] font-black tracking-wide text-[var(--gold)]">整篇翻译（大白话）</p>
              <p className="mt-1 text-sm leading-relaxed">{fullZh}</p>
            </>
          )}
          <p className={`text-[11px] font-black tracking-wide text-[var(--gold)] ${fullZh ? "mt-3" : ""}`}>逐句对照 · 原句 → 翻译 → 解析</p>
          <div className="mt-1.5 space-y-2.5">
            {splitSentences(ps.text).map((sent: string, si: number) => {
              const toks = new Set((sent.toLowerCase().match(/[a-z]+/g) ?? []));
              const hits = (pack.targetWords ?? []).filter((w: any) => [...wordForms(w.w)].some((f) => toks.has(f)));
              const noteText = hits.map((w: any) => {
                const f = ps.forms?.[w.w];
                return f ? `${w.w} 在本句是「${f[0]}」——${f[1]}；${f[2]}` : `${w.w}（${w.pos} · ${w.zh}）`;
              }).join("；");
              return (
                <div key={si} className="text-[13px] leading-relaxed">
                  <p className="en font-bold"><TappableText text={sent} /></p>
                  <p className="mt-0.5">{zhArr[si] ?? "（这句的翻译暂缺，先自己试着翻）"}</p>
                  {noteText && <p className="mt-0.5 text-[var(--dim)]">解析：{noteText}</p>}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default function DailyPackView({ pack }: { pack: any }) {
  const words = useMemo(() => packWords(pack), [pack]);
  // 包级共享点词状态：词组卡 + 三篇正文共用一个 activeWord，照搬原空间
  // daily.tsx 的包级 activeWord（点文中词，词组卡里同一个词同步变红）。
  const tap = useWordTap(words);
  const [showTable, setShowTable] = useState(false);
  const texts = useMemo(() => (pack.passages ?? []).map((p: any) => p.text as string), [pack]);
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const w of pack.targetWords ?? []) m.set(w.w, countWord(w.w, texts));
    return m;
  }, [pack, texts]);
  const totalHits = [...counts.values()].reduce((a, b) => a + b, 0);

  return (
    <article>
      {/* 包头照搬原空间 daily.tsx:204：h4 宋体 18px / font-black，
          “{level} · Day {day}（{date}）— {theme}”（网站沿用中文“第 X 天”说法）。
          日期括号 14px 正常字重灰色，已按用户要求改过，保留。 */}
      <h2 className="font-serif-d text-lg font-black">
        {pack.level} · 第 {pack.day} 天
        {pack.date ? <span className="text-sm font-normal text-[var(--dim)]">（{pack.date}）</span> : ""} — {pack.theme}
      </h2>
      <p className="mt-1 text-xs text-[var(--dim)]">来源标注：三篇短文均为本空间原创（为本等级的词长、句式与本组目标词专门写作，并按「篇内难度阶梯」规则重写：三篇难度递进、逐词标注），非转载、非教材课文。目标词共 {(pack.targetWords ?? []).length} 个，在三篇中合计出现 {totalHits} 次。</p>

      {/* 今日词组卡：原空间 daily.tsx:212-221 的原样，包头只出现一次。
          旧版网站漏了这张卡，目标词面板反而每篇重复出现一次。 */}
      <div className="mt-3 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
        <h5 className="font-serif-d text-base font-bold">今日词组 · 三篇共用</h5>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {(pack.targetWords ?? []).map((w: any) => {
            const lit = tap.activeWord?.key === w.w.toLowerCase();
            return (
              <button
                key={w.w}
                type="button"
                data-word
                aria-pressed={lit}
                onClick={(e) => tap.handleSelect(w.w, e.currentTarget)}
                className={`en rounded-full px-3 py-1.5 text-sm ${lit ? "bg-[var(--accent)] text-white" : "bg-[var(--key-bg)] text-[var(--key-text)]"}`}
              >
                {w.w} <span className="text-[11px] font-black">×{counts.get(w.w) ?? 0}</span>
              </button>
            );
          })}
        </div>
        <WordCardSheet active={tap.activeWord} anchor={tap.anchor} onClose={() => tap.handleSelect(null)} />
        <MinimalWordTip tip={tap.minimalTip} anchor={tap.anchor} onClose={() => tap.handleSelect(null)} />
      </div>

      <div className="mt-3 space-y-3">
        {(pack.passages ?? []).map((ps: any, pi: number) => (
          <article key={ps.index ?? pi} className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
            {/* 篇标题：原空间 h5 en 宋体 16px 加粗“1. My Morning”；难度阶梯
                不再塞进标题，而是单独一行红色小字 pill（原空间 daily.tsx:238：
                11px 加粗、红字、浅红底）；大意在文末，13px dim、虚线分隔。 */}
            <h5 className="en font-serif-d text-base font-bold">{pi + 1}. {ps.title}</h5>
            {ps.ladder && (
              <p className="mt-1.5">
                <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-black text-[var(--accent)]">难度阶梯 {ps.ladder}</span>
              </p>
            )}
            <div className="mt-2">
              <PlainReader
                text={ps.text}
                words={words}
                sentenceZh={ps.sentenceZh}
                sentenceAudio={ps.sentenceAudio}
                showSpeakAll
                speakAllLabel="🔊 全文朗读（本篇）"
                tap={tap}
                showWordPanel={false}
                grammarForSentence={(si: number) => {
                  const sent = splitSentences(ps.text)[si] ?? "";
                  const toks = [...new Set((sent.match(/[A-Za-z][A-Za-z'-]*/g) ?? []).map((t) => t.toLowerCase()))];
                  const hits = (pack.targetWords ?? []).filter((w: any) => toks.some((t) => wordForms(w.w).has(t)));
                  return [
                    "先自己找主干：数一数这句里有几个带时态的动词——带时态的那个就是谓语（一词一谓），其余动作都被降级成非谓语或藏进从句了。",
                    ...(ps.ladder ? [`本篇语法主线：${ps.ladder}`] : []),
                    ...hits.flatMap((w: any) => {
                      const f = ps.forms?.[w.w];
                      return f ? [`${w.w} 在本句是「${f[0]}」——${f[1]}；${f[2]}`] : [];
                    }),
                    ...(hits.length === 0 ? ["本句没有目标词，是把场景接起来的普通句：按本篇的语法主线读顺它，再看它怎么把前后句连起来。"] : []),
                  ];
                }}
                styleForSentence={(si: number) => {
                  const sent = splitSentences(ps.text)[si] ?? "";
                  const toks = [...new Set((sent.match(/[A-Za-z][A-Za-z'-]*/g) ?? []).map((t) => t.toLowerCase()))];
                  const hits = (pack.targetWords ?? []).filter((w: any) => toks.some((t) => wordForms(w.w).has(t)));
                  return hits.length > 0
                    ? hits.map((w: any) => `${w.w}（${w.pos} · ${w.zh}）：${w.f}`)
                    : ["本句没有目标词，重点在衔接：看它用什么词把上一句和下一句接起来（时间、转折还是因果），这种接法就是文风的一部分。"];
                }}
              />
            </div>
            <p className="mt-2 border-t border-dashed border-[var(--border)] pt-2 text-[13px] text-[var(--dim)]">大意：{ps.gist}</p>
            {ps.forms && (
              <div className="mt-2 rounded-lg border border-dashed border-[var(--border)]">
                <details>
                  <summary className="min-h-0 cursor-pointer px-3 py-2 text-left text-[13px] font-bold">
                    📐 本篇里这组词的用法标注（形式 · 语法点 · 为什么用这个形式）
                  </summary>
                  <ul className="space-y-1.5 px-3 pb-3 text-[13px] leading-relaxed">
                    {(pack.targetWords ?? []).map((w: any) => {
                      const f = ps.forms![w.w];
                      if (!f) return null;
                      return (
                        <li key={w.w}>
                          <span className="en font-bold">{w.w}</span>：本篇是 <span className="en font-bold text-[var(--accent)]">{f[0]}</span> —— {f[1]}；{f[2]}
                        </li>
                      );
                    })}
                  </ul>
                </details>
              </div>
            )}
            <PassageFullTranslation ps={ps} pack={pack} />
          </article>
        ))}
      </div>

      {/* 同一词三种用法对照表：原空间 daily.tsx 的金边卡片原样。旧版网站
          用的是 HiddenDetails + 表格，形式词是写死的浅黄底，不是原空间
          的红色加粗。 */}
      {(pack.passages?.[0]?.forms) && (
        <div className="mt-3 rounded-[var(--radius)] border-2 border-[var(--gold)] bg-[var(--surface)] p-4">
          <button type="button" aria-expanded={showTable} onClick={() => setShowTable(!showTable)} className="w-full text-left">
            <span className="font-serif-d text-base font-bold">同一词，三种用法 · 对照表</span>
            <span className="ml-2 text-xs font-bold text-[var(--gold)]">{showTable ? "收起 ↑" : "展开看每个词在三篇里的三种样子 ↓"}</span>
          </button>
          <p className="mt-1 text-[13px] leading-relaxed text-[var(--dim)]">同一个词，三篇里换了三次样子：词形变了、时态变了、在句子里站的位置也变了。横着读一行，就是这个词从「最简用法」到「进阶用法」的完整阶梯。</p>
          {showTable && (
            <div className="mt-3 space-y-3">
              {(pack.targetWords ?? []).map((w: any) => (
                <div key={w.w} className="rounded-lg bg-[var(--bg)] p-3">
                  <p className="en text-sm font-bold"><TappableText text={w.w} /> <span className="text-xs font-normal text-[var(--dim)]">{w.pos} · {w.zh}</span></p>
                  <div className="mt-1.5 space-y-1 text-[13px] leading-relaxed">
                    {(pack.passages ?? []).map((p: any, i: number) => {
                      const f = p.forms?.[w.w];
                      if (!f) return null;
                      return (
                        <p key={i}>
                          <span className="font-black text-[var(--accent)]">第 {i + 1} 篇</span>：<span className="en font-bold">{f[0]}</span> —— {f[1]}<span className="text-[var(--dim)]">（{f[2]}）</span>
                        </p>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {(pack.imitate || pack.para || pack.apply || pack.ref) && (
        <HiddenDetails label="仿写 / 写一段 / 运用 / 参考讲法">
          {pack.imitate && <p className="text-sm"><span className="text-gray-500">仿写：</span>{pack.imitate}</p>}
          {pack.para && <p className="text-sm mt-1"><span className="text-gray-500">写一段：</span>{pack.para}</p>}
          {pack.apply && <p className="text-sm mt-1"><span className="text-gray-500">运用：</span>{pack.apply}</p>}
          {pack.ref && <p className="text-sm mt-1"><span className="text-gray-500">参考讲法：</span>{pack.ref}</p>}
        </HiddenDetails>
      )}
    </article>
  );
}
