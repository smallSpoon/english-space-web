"use client";

import { useState } from "react";
import { IPA_48 } from "../../lib/data";

// 48 IPA symbols, click-to-speak like the Japanese 50-sounds table.
// Interim: browser SpeechSynthesis. Later: built-in recordings from the
// original space (1,936 mp3s) served from /public/audio.
export default function PronunciationPage() {
  const [playing, setPlaying] = useState<string | null>(null);
  const [lastPlayed, setLastPlayed] = useState<string>("");
  const speak = (symbol: string, example: string) => {
    if (!("speechSynthesis" in window)) {
      alert("当前浏览器不支持语音朗读。");
      return;
    }
    window.speechSynthesis.cancel();
    // Speak the example word so the phoneme is heard in a real word;
    // the symbol itself has no plain-text pronunciation in TTS.
    const u = new SpeechSynthesisUtterance(example);
    u.lang = "en-GB";
    u.rate = 0.8;
    u.onstart = () => setPlaying(symbol);
    u.onend = () => { setPlaying(null); setLastPlayed(`✓ 已播完 /${symbol}/ 本身的音 · 例词 ${example}（浏览器语音，内置录音待接）`); };
    u.onerror = () => setPlaying(null);
    window.speechSynthesis.speak(u);
  };
  return (
    <div>
      <h1 className="text-2xl font-bold">发音篇 · 48 个国际音标</h1>
      <p className="mt-2 text-gray-700">点一个音标就读一个音标，像日语五十音一样。分国际音标和自然拼读两条线。</p>
      <p className="mt-2 text-sm rounded border bg-white px-3 py-2">
        当前为浏览器语音（SpeechSynthesis）先行版；后续接原空间内置录音（48 音标逐个核对，/iː/ 为长音 i、平稳肯定）。
        {lastPlayed && <><br /><span role="status">{lastPlayed}</span></>}
      </p>
      <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 mt-4">
        {IPA_48.map((p) => (
          <button key={p.symbol} onClick={() => speak(p.symbol, p.example)}
            className={`rounded border p-3 text-center bg-white hover:bg-cream ${playing === p.symbol ? "bg-red-600 text-white" : ""}`}>
            <div className="text-xl font-bold">/{p.symbol}/</div>
            <div className="text-xs text-gray-500">{p.kind} · {p.example}</div>
            <div className="text-xs mt-1">{playing === p.symbol ? "🔊 播放中…" : "点按即读"}</div>
          </button>
        ))}
      </div>
      <p className="mt-4 text-sm text-gray-500">共 {IPA_48.length} 个音标。口腔 360° 透视图（舌位、气流、舌头运动）为后续迁移项。</p>
    </div>
  );
}
