// Site-wide word level picker (全部 / CEFR A1–C2, default 全部).
// Small select in the top nav — minimal, same visual language as the
// login button. Changing it updates every word card on the site
// (see lib/word-level.ts): with 全部, every word opens the full card;
// with a level picked, only words above it open the full card, words
// at/below it get only a simple popup (word + phonetic + speaker +
// part of speech + Chinese meaning).
"use client";

import { WORD_LEVELS, useWordLevel, type WordLevel } from "../lib/word-level";

export default function WordLevelSelector() {
  const { level, setLevel } = useWordLevel();
  return (
    <label className="flex items-center gap-1 text-xs text-gray-600 shrink-0" title="你的单词等级：全部 = 点任何词都弹完整单词卡；选一个等级后，只有高于它的词弹完整卡，等于或低于的词只给简单提示（英文 + 音标 + 读音 + 翻译 + 词性）。">
      <span className="whitespace-nowrap">单词等级</span>
      <select
        aria-label="单词等级"
        value={level}
        onChange={(e) => setLevel(e.target.value as WordLevel)}
        className="rounded border border-[var(--border)] bg-white px-1 py-0.5 text-xs font-bold"
      >
        {WORD_LEVELS.map((l) => (
          <option key={l} value={l}>{l}</option>
        ))}
      </select>
    </label>
  );
}
