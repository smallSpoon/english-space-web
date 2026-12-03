// Site-wide word level (CEFR A1–C2, or "全部" = all levels).
// Default "全部" (user 2026-12-03): clicking any word anywhere opens the
// full word card. Stored in localStorage (key esw-word-level-v2 —
// v2 because the default changed from B1 to 全部 on 2026-12-03, so the
// old stored B1 is ignored and everyone starts at 全部); when logged in
// it is also written to the progress table (key `word-level`) —
// fire-and-forget: a failure there never blocks the local change.
// Changing the level re-renders every word card on the site through
// the `esw-word-level-change` window event (see useWordLevel).
// Rule (user 2026-12-02, confirmed 2026-12-03): only words ABOVE the
// user's level open the full word card. Words at or below the level get
// only a simple popup (English word + phonetic + speaker + part of
// speech + Chinese meaning). With level "全部", every word is above it,
// so every click opens the full card.
"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "./supabase";
import { useAuth } from "./auth";

export const WORD_LEVELS = ["全部", "A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type WordLevel = (typeof WORD_LEVELS)[number];
export const DEFAULT_WORD_LEVEL: WordLevel = "全部";
export const WORD_LEVEL_KEY = "esw-word-level-v2";
export const WORD_LEVEL_EVENT = "esw-word-level-change";

/** Per-level colour (same as the 玩一玩 word cloud): used for the level
 * colour block on the full word card, e.g. a gold B1 pill. */
export const LEVEL_COLOR: Record<string, string> = {
  A1: "#6B8F57", // 绿
  A2: "#4E8CA8", // 蓝
  B1: "#C9A227", // 金
  B2: "#D97B29", // 橙
  C1: "#C8432B", // 红
  C2: "#7C3A9E", // 紫
};

const ORDER: Record<string, number> = { "全部": 0, A1: 1, A2: 2, B1: 3, B2: 4, C1: 5, C2: 6 };

export function isWordLevel(v: unknown): v is WordLevel {
  return typeof v === "string" && (WORD_LEVELS as readonly string[]).includes(v);
}

export function levelOrder(l: string | undefined): number {
  return l ? ORDER[l] ?? 0 : 0;
}

/** Is this word above the user's level (i.e. a word to learn)? Unknown level counts as above.
 * With user level "全部" (order 0), every word is above it, so this is always true. */
export function isAboveLevel(wordLevel: string | undefined, userLevel: WordLevel): boolean {
  if (!wordLevel) return true;
  return levelOrder(wordLevel) > levelOrder(userLevel);
}

export function readStoredLevel(): WordLevel {
  try {
    const v = localStorage.getItem(WORD_LEVEL_KEY);
    if (isWordLevel(v)) return v;
  } catch { /* noop */ }
  return DEFAULT_WORD_LEVEL;
}

export function useWordLevel(): { level: WordLevel; setLevel: (l: WordLevel) => void } {
  const { user } = useAuth();
  const [level, setLevelState] = useState<WordLevel>(DEFAULT_WORD_LEVEL);

  useEffect(() => { setLevelState(readStoredLevel()); }, []);
  useEffect(() => {
    const onChange = () => setLevelState(readStoredLevel());
    window.addEventListener(WORD_LEVEL_EVENT, onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener(WORD_LEVEL_EVENT, onChange);
      window.removeEventListener("storage", onChange);
    };
  }, []);

  const setLevel = useCallback((l: WordLevel) => {
    try { localStorage.setItem(WORD_LEVEL_KEY, l); } catch { /* noop */ }
    setLevelState(l);
    window.dispatchEvent(new Event(WORD_LEVEL_EVENT));
    // Logged-in sync, best effort only — never blocks or errors aloud.
    if (supabase && user) {
      void supabase.from("progress").upsert(
        { user_id: user.id, key: "word-level", pillar: "words", done: true },
        { onConflict: "user_id,key" }
      ).then(() => {});
      // NOTE: progress rows carry no value column, so the level itself
      // lives in localStorage; this row only records that a level was set.
    }
  }, [user]);

  return { level, setLevel };
}
