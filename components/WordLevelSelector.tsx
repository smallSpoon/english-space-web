// Site-wide word level picker (CEFR A1–C2, default B1).
// Small select in the top nav — minimal, same visual language as the
// login button. Changing it updates every word card on the site
// (see lib/word-level.ts): only words above this level open the full
// card; words at/below it get only a minimal tip.
"use client";

import { WORD_LEVELS, useWordLevel, type WordLevel } from "../lib/word-level";

export default function WordLevelSelector() {
  const { level, setLevel } = useWordLevel();
  return (
    <label className="flex items-center gap-1 text-xs text-gray-600 shrink-0" title="你的单词等级：只有高于这个等级的词，点开才弹完整单词卡；等于或低于的词只给极简提示。">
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
