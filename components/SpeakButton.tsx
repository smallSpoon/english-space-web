"use client";

import { useState } from "react";
import { speakWord } from "../lib/speak";

// Speak a single word with the browser SpeechSynthesis API — or, when the
// word has a real human recording (Supabase, see lib/content/word-audio.ts),
// play that recording first and fall back to device speech only when the
// word has no recording yet. Uses the same male-voice standard as
// lib/speak.ts (male en-GB voice, natural speed/pitch — the daily
// pipeline's acceptance gate: en-GB-RyanNeural, male, F0 80–180 Hz, no
// female/wrong-voice fallback).
// wordKey (optional) is the dictionary base form (lowercase) used to look
// up the recording, e.g. analysed -> analyse; without it the displayed
// text itself is looked up. All current callers pass single words.
export default function SpeakButton({ text, label = "🔊 点读", wordKey }: { text: string; label?: string; wordKey?: string }) {
  const [speaking, setSpeaking] = useState(false);
  const speak = () => {
    if (!("speechSynthesis" in window) && typeof Audio === "undefined") {
      alert("当前浏览器不支持语音朗读。");
      return;
    }
    if (!speakWord(text, wordKey, 0.9).ok) {
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    window.setTimeout(() => setSpeaking(false), Math.max(1500, text.length * 90));
  };
  return (
    <button onClick={speak} className="rounded-full border px-3 py-1 text-sm bg-white hover:bg-cream">
      {speaking ? "🔊 播放中…" : label}
    </button>
  );
}
