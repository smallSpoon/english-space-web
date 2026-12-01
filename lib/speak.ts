// Text-to-speech helpers (browser SpeechSynthesis, interim path).
// IMPORTANT limitation, stated honestly on the pages that use this:
// SpeechSynthesis cannot pronounce an IPA symbol itself. The phoneme
// approximations below are short English syllables that isolate the
// sound as closely as TTS allows (e.g. /iː/ -> long "eee", slow and
// steady). They are NOT the original space's built-in recordings, and
// their pitch/formants are not verified against those recordings.
// Built-in recordings are still to be migrated (see README).

const PHONEME_APPROX: Record<string, { text: string; rate: number; pitch: number }> = {
  "iː": { text: "eee", rate: 0.55, pitch: 1 },
  "ɪ": { text: "ih", rate: 0.8, pitch: 1 },
  "e": { text: "eh", rate: 0.8, pitch: 1 },
  "æ": { text: "a", rate: 0.8, pitch: 1 },
  "ɑː": { text: "aah", rate: 0.6, pitch: 1 },
  "ɒ": { text: "o", rate: 0.8, pitch: 1 },
  "ɔː": { text: "aw", rate: 0.6, pitch: 1 },
  "ʊ": { text: "uh", rate: 0.8, pitch: 1 },
  "uː": { text: "oo", rate: 0.55, pitch: 1 },
  "ʌ": { text: "uh", rate: 0.8, pitch: 1 },
  "ɜː": { text: "er", rate: 0.6, pitch: 1 },
  "ə": { text: "uh", rate: 0.9, pitch: 1 },
  "eɪ": { text: "ay", rate: 0.7, pitch: 1 },
  "aɪ": { text: "eye", rate: 0.7, pitch: 1 },
  "ɔɪ": { text: "oy", rate: 0.7, pitch: 1 },
  "əʊ": { text: "oh", rate: 0.7, pitch: 1 },
  "aʊ": { text: "ow", rate: 0.7, pitch: 1 },
  "ɪə": { text: "eer", rate: 0.7, pitch: 1 },
  "eə": { text: "air", rate: 0.7, pitch: 1 },
  "ʊə": { text: "oor", rate: 0.7, pitch: 1 },
  "p": { text: "puh", rate: 0.9, pitch: 1 },
  "b": { text: "buh", rate: 0.9, pitch: 1 },
  "t": { text: "tuh", rate: 0.9, pitch: 1 },
  "d": { text: "duh", rate: 0.9, pitch: 1 },
  "k": { text: "kuh", rate: 0.9, pitch: 1 },
  "ɡ": { text: "guh", rate: 0.9, pitch: 1 },
  "f": { text: "fff", rate: 0.8, pitch: 1 },
  "v": { text: "vvv", rate: 0.8, pitch: 1 },
  "θ": { text: "th", rate: 0.8, pitch: 1 },
  "ð": { text: "th", rate: 0.8, pitch: 1 },
  "s": { text: "sss", rate: 0.8, pitch: 1 },
  "z": { text: "zzz", rate: 0.8, pitch: 1 },
  "ʃ": { text: "sh", rate: 0.8, pitch: 1 },
  "ʒ": { text: "zh", rate: 0.8, pitch: 1 },
  "h": { text: "huh", rate: 0.9, pitch: 1 },
  "tʃ": { text: "ch", rate: 0.8, pitch: 1 },
  "dʒ": { text: "juh", rate: 0.8, pitch: 1 },
  "tr": { text: "truh", rate: 0.8, pitch: 1 },
  "dr": { text: "druh", rate: 0.8, pitch: 1 },
  "ts": { text: "ts", rate: 0.8, pitch: 1 },
  "dz": { text: "dz", rate: 0.8, pitch: 1 },
  "m": { text: "mmm", rate: 0.8, pitch: 1 },
  "n": { text: "nnn", rate: 0.8, pitch: 1 },
  "ŋ": { text: "ng", rate: 0.8, pitch: 1 },
  "l": { text: "lll", rate: 0.8, pitch: 1 },
  "r": { text: "rrr", rate: 0.8, pitch: 1 },
  "w": { text: "wuh", rate: 0.8, pitch: 1 },
  "j": { text: "yuh", rate: 0.8, pitch: 1 },
};

export function speakPhoneme(id: string): { ok: boolean; note: string } {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return { ok: false, note: "当前浏览器不支持语音朗读。" };
  }
  const approx = PHONEME_APPROX[id];
  if (!approx) return { ok: false, note: `没有 /${id}/ 的浏览器语音近似读法。` };
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(approx.text);
  u.lang = "en-GB";
  u.rate = approx.rate;
  u.pitch = approx.pitch;
  window.speechSynthesis.speak(u);
  return {
    ok: true,
    note: `正在用浏览器语音读 /${id}/ 本身（近似音节“${approx.text}”，非例词；TTS 近似，内置录音待迁移）。`,
  };
}

export function speakText(text: string, rate = 0.9): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-GB";
  u.rate = rate;
  const voices = window.speechSynthesis.getVoices();
  const gb = voices.find((v) => v.lang.startsWith("en-GB"));
  if (gb) u.voice = gb;
  window.speechSynthesis.speak(u);
  return true;
}
