"use client";

import { useState } from "react";

// Speak text with the browser SpeechSynthesis API (en-GB preferred).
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
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-GB";
    u.rate = 0.9;
    const voices = window.speechSynthesis.getVoices();
    const gb = voices.find((v) => v.lang.startsWith("en-GB"));
    if (gb) u.voice = gb;
    u.onstart = () => setSpeaking(true);
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(u);
  };
  return (
    <button onClick={speak} className="rounded-full border px-3 py-1 text-sm bg-white hover:bg-cream">
      {speaking ? "🔊 播放中…" : label}
    </button>
  );
}
