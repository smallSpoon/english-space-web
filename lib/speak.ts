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

// Male-voice standard — same as the daily pipeline's acceptance gate
// (lib/daily-gen/verify.ts, 2026-12-01): en-GB-RyanNeural, male, natural
// rate +0%, pitch +0Hz, F0 80–180 Hz, no fallback to a female/wrong voice.
// The pipeline synthesises that exact voice server-side. This file is
// only the browser fallback, used when a sentence has no built-in
// recording yet: it must pick the same kind of voice — a male en-GB
// voice at natural speed/pitch — never just the first en-GB voice
// (which on many devices is female). Device SpeechSynthesis cannot
// measure F0, so the F0 80–180 Hz check stays a manual spot-check on
// the synthesised mp3s (scripts/tts-verify.mts); here we do the part
// a browser can do: male voice selection + natural rate/pitch.
// iOS Safari / Chrome often return an empty voice list on the first
// getVoices() call, and only fill it after `voiceschanged` fires —
// if we only call getVoices() at tap time, we get [] and the browser
// falls back to its default (usually a mechanical female voice).
// Warm the list up as soon as this module loads on the client, so by
// the time the user taps a word/sentence the male voice is findable.
if (typeof window !== "undefined" && "speechSynthesis" in window) {
  try {
    window.speechSynthesis.getVoices();
    window.speechSynthesis.onvoiceschanged = () => {
      window.speechSynthesis.getVoices();
    };
  } catch { /* noop */ }
}

const MALE_VOICE_NAMES =
  /(daniel|ryan|guy|brian|arthur|george|oliver|james|fred|alex|aaron|thomas|charlie|harry|jack|matthew|david|christopher|andrew|peter|paul|mark|steven?|kevin|jason|adam|benjamin|samuel|daniel|dan|male)/i;
const FEMALE_VOICE_NAMES =
  /(samantha|karen|moira|tessa|veena|fiona|susan|zira|aria|jenny|sonia|female)/i;

function pickMaleVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  const en = voices.filter((v) => v.lang.startsWith("en"));
  const gb = en.filter((v) => v.lang.startsWith("en-GB"));
  const male = (list: SpeechSynthesisVoice[]) =>
    list.find((v) => MALE_VOICE_NAMES.test(v.name) && !FEMALE_VOICE_NAMES.test(v.name));
  return (
    male(gb) ??
    male(en) ??
    gb.find((v) => !FEMALE_VOICE_NAMES.test(v.name)) ??
    en.find((v) => !FEMALE_VOICE_NAMES.test(v.name)) ??
    gb[0] ??
    en[0]
  );
}

export function speakPhoneme(id: string, onEnd?: () => void): { ok: boolean; note: string } {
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
  if (onEnd) u.onend = () => onEnd();
  const voice = pickMaleVoice(window.speechSynthesis.getVoices());
  if (voice) u.voice = voice;
  window.speechSynthesis.speak(u);
  return {
    ok: true,
    note: `正在用浏览器语音读 /${id}/ 本身（近似音节“${approx.text}”，非例词；TTS 近似，内置录音待迁移）。`,
  };
}

export function speakText(text: string, rate = 0.9, onEnd?: () => void): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-GB";
  u.rate = rate;
  u.pitch = 1;
  if (onEnd) u.onend = () => onEnd();
  const voice = pickMaleVoice(window.speechSynthesis.getVoices());
  if (voice) u.voice = voice;
  window.speechSynthesis.speak(u);
  return true;
}
