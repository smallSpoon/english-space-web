"use client";

import { useState } from "react";
import { SAMPLE_WORDS } from "../../lib/data";
import SpeakButton from "../../components/SpeakButton";

export default function WordsPage() {
  const [mode, setMode] = useState<"en-zh" | "zh-en" | "listen" | "flip">("en-zh");
  const [revealed, setRevealed] = useState(false);
  const [idx, setIdx] = useState(0);
  const w = SAMPLE_WORDS[idx % SAMPLE_WORDS.length];
  return (
    <div>
      <h1 className="text-2xl font-bold">单词篇 · 认人法</h1>
      <p className="mt-2 text-gray-700">个人特征 = 单词本身的特征：词形、发音、词根词缀、词性变化、常见搭配、易混词。不是学习者本人的特质。</p>
      <div className="flex flex-wrap gap-2 mt-4">
        {(["en-zh", "zh-en", "listen", "flip"] as const).map((m) => (
          <button key={m} onClick={() => { setMode(m); setRevealed(false); }}
            className={`rounded-full border px-3 py-1 text-sm ${mode === m ? "bg-black text-white" : "bg-white"}`}>
            {m === "en-zh" ? "看英文想中文" : m === "zh-en" ? "看中文想英文" : m === "listen" ? "听音猜词" : "卡片翻转"}
          </button>
        ))}
      </div>
      <article className="rounded border bg-white p-4 mt-4">
        <div className="flex items-center gap-3">
          <span className="text-2xl font-bold">{mode === "zh-en" || mode === "listen" ? (revealed ? w.word : "？？？") : w.word}</span>
          <SpeakButton text={w.word} label="🔊 发音" />
          <span className="text-sm text-gray-500">{w.uk} / {w.us} · {w.pos}</span>
        </div>
        <p className="mt-2">{mode === "en-zh" ? (revealed ? w.zh : "先想想中文意思…") : mode === "zh-en" ? w.zh : mode === "listen" ? "先听发音猜词…" : (revealed ? w.zh : "点翻转看释义")}</p>
        <button onClick={() => setRevealed(!revealed)} className="mt-3 rounded border px-3 py-1 text-sm bg-white">
          {revealed ? "遮住" : "揭晓 / 翻转"}
        </button>
        {revealed && (
          <div className="mt-3 text-sm space-y-1">
            <p>英文释义：{w.en}</p>
            <p>常见搭配：{w.collocations.join("；")}</p>
            <p>同义词：{w.synonyms.join("、") || "—"}　反义词：{w.antonyms.join("、") || "—"}</p>
            {w.examples.map((e, i) => (
              <p key={i}>例句：{e.en}<br />{e.zh}（{e.context}）</p>
            ))}
          </div>
        )}
      </article>
      <button onClick={() => { setIdx(idx + 1); setRevealed(false); }} className="mt-4 rounded bg-black text-white px-4 py-2 text-sm">下一个词 →</button>
      <p className="mt-4 text-sm text-gray-500">示例仅 {SAMPLE_WORDS.length} 个词。完整词库（含雅思 58 词）待从原空间迁移，复习调度见 /review。</p>
    </div>
  );
}
