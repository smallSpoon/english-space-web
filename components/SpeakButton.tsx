"use client";

import { useState } from "react";
import { speakText } from "../lib/speak";

// Speak text with the browser SpeechSynthesis API.
// Uses the same male-voice standard as lib/speak.ts (male en-GB voice,
// natural speed/pitch — the daily pipeline's acceptance gate:
// en-GB-RyanNeural, male, F0 80–180 Hz, no female/wrong-voice fallback).
// This is the interim pronunciation path: the original space's 1,936
// built-in recordings are a later migration step (see README.md).
export default function SpeakButton({ text, label = "🔊 点读" }: { text: string; label?: string }) {
  const [speaking, setSpeaking] = useState(false);
  const speak = () => {
    if (!("speechSynthesis" in window)) {
      alert("当前浏览器不支持语音朗读。");
      return;
    }
    window.speechSynthesis.cancel();
    if (!speakText(text, 0.9)) {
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
