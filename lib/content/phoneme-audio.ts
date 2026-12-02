// 48 音标真人录音（2026-12-03）：全部来自 Wikimedia Commons / Lingua Libre
// 的真人录音，已下载并转码为 MP3，自托管在 public/audio/phonemes/。
// iOS Safari 不播放 OGG，所以必须转 MP3；48 个文件共约 515 KB。
// 每条含 Commons 文件页（可查作者与许可证原文）、录音者、许可证、口音。
// CC BY-SA 的文件转码后仍为 CC BY-SA + 署名；CC0 / 公有领域文件无署名要求，
// 这里仍写明录音者以便核对。长元音用的是基元音的持续录音（[i]、[ɑ]、[ɔ]、
// [u]、[ɜ]），本身就是拉长稳住的，符合 /iː/ 要“坚定平稳的长音”的要求；
// 双元音没有独立录音的，用本身就是该双元音的单词录音（I=/aɪ/、air=/eə/、
// ear=/ɪə/、oh=/əʊ/、oi=/ɔɪ/、重读 a=/eɪ/），录音内容就是这个音，不是拼出来的。
// tr/dr 用的是非擦音塞擦音 [tɹ̠̊˔]/[dɹ̠˔]（不是 [tʃ]/[dʒ]）；r 用的是
// 龈后近音 [ɹ̠]（不是颤音 [r]）。

export type PhonemeAudioEntry = {
  /** 站内 MP3 路径，如 /audio/phonemes/i-long.mp3 */
  file: string;
  /** Commons 文件页，可查作者与许可证原文 */
  source: string;
  /** 录音者 / 上传者 */
  author: string;
  /** 许可证，如 CC BY-SA 3.0 */
  license: string;
  /** 口音：en-GB（英式，本页标准） */
  accent: string;
  /** 来源说明（录的是什么、为什么能代表这个音） */
  note?: string;
};

export const PHONEME_AUDIO: Record<string, PhonemeAudioEntry> = {
  "iː": {
    file: "/audio/phonemes/i-long.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Close_front_unrounded_vowel.ogg",
    author: "Denelson83",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
    note: "cardinal [i], sustained; used for long /iː/",
  },
  "ɪ": {
    file: "/audio/phonemes/i-short.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Near-close_near-front_unrounded_vowel.ogg",
    author: "Denelson83",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
  },
  "e": {
    file: "/audio/phonemes/e.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Close-mid_front_unrounded_vowel.ogg",
    author: "Denelson83",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
  },
  "æ": {
    file: "/audio/phonemes/ae.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Near-open_front_unrounded_vowel.ogg",
    author: "Denelson83",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
  },
  "ɑː": {
    file: "/audio/phonemes/a-long.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Open_back_unrounded_vowel.ogg",
    author: "Denelson83",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
    note: "cardinal [ɑ], sustained; used for long /ɑː/",
  },
  "ɒ": {
    file: "/audio/phonemes/o-short.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Open_back_rounded_vowel.ogg",
    author: "Denelson83",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
  },
  "ɔː": {
    file: "/audio/phonemes/o-long.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Open-mid_back_rounded_vowel.ogg",
    author: "Denelson83",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
    note: "cardinal [ɔ], sustained; used for long /ɔː/",
  },
  "ʊ": {
    file: "/audio/phonemes/u-short.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Near-close_near-back_rounded_vowel.ogg",
    author: "Denelson83",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
  },
  "uː": {
    file: "/audio/phonemes/u-long.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Close_back_rounded_vowel.ogg",
    author: "Denelson83",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
    note: "cardinal [u], sustained; used for long /uː/",
  },
  "ʌ": {
    file: "/audio/phonemes/uh.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Open-mid_back_unrounded_vowel.ogg",
    author: "Denelson83",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
  },
  "ɜː": {
    file: "/audio/phonemes/er-long.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Open-mid_central_unrounded_vowel.ogg",
    author: "Denelson83",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
    note: "cardinal [ɜ], sustained; used for long /ɜː/",
  },
  "ə": {
    file: "/audio/phonemes/schwa.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Schwa.ogg",
    author: "Denelson83",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
  },
  "eɪ": {
    file: "/audio/phonemes/ei.mp3",
    source: "https://commons.wikimedia.org/wiki/File:LL-Q1860_%28eng%29-Pvanp7-a_%28stressed%29.wav",
    author: "Pvanp7 (Lingua Libre)",
    license: "CC0",
    accent: "en-GB",
    note: "stressed article 'a' = /eɪ/ in isolation; no bare /eɪ/ recording exists on Commons",
  },
  "aɪ": {
    file: "/audio/phonemes/ai.mp3",
    source: "https://commons.wikimedia.org/wiki/File:En-uk-I.ogg",
    author: "Shtooka / Judith Franck",
    license: "CC BY 3.0",
    accent: "en-GB",
    note: "word 'I' = /aɪ/; female voice, London",
  },
  "ɔɪ": {
    file: "/audio/phonemes/oi.mp3",
    source: "https://commons.wikimedia.org/wiki/File:En-uk-oi.ogg",
    author: "Wonderfool",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
    note: "word 'oi' = /ɔɪ/; Hampshire English (southern British)",
  },
  "əʊ": {
    file: "/audio/phonemes/ou.mp3",
    source: "https://commons.wikimedia.org/wiki/File:En-uk-oh.ogg",
    author: "Rockrunnerthecard",
    license: "CC BY-SA 4.0",
    accent: "en-GB",
    note: "word 'oh' = /əʊ/; described as typical British pronunciation",
  },
  "aʊ": {
    file: "/audio/phonemes/au.mp3",
    source: "https://commons.wikimedia.org/wiki/File:LL-Q1860_%28eng%29-Pvanp7-a%CA%8A_%28diphthong%29.wav",
    author: "Pvanp7 (Lingua Libre)",
    license: "CC0",
    accent: "en-GB",
    note: "bare diphthong; file is used on Wikipedia 'Received Pronunciation' article",
  },
  "ɪə": {
    file: "/audio/phonemes/ia.mp3",
    source: "https://commons.wikimedia.org/wiki/File:En-uk-ear.ogg",
    author: "Chris Melville",
    license: "Public domain",
    accent: "en-GB",
    note: "word 'ear' = /ɪə/; described as standard Received Pronunciation",
  },
  "eə": {
    file: "/audio/phonemes/ea.mp3",
    source: "https://commons.wikimedia.org/wiki/File:En-uk-air.ogg",
    author: "Shtooka / Judith Franck",
    license: "CC BY 3.0",
    accent: "en-GB",
    note: "word 'air' = /eə/; female voice, London",
  },
  "ʊə": {
    file: "/audio/phonemes/ua.mp3",
    source: "https://commons.wikimedia.org/wiki/File:LL-Q1860_%28eng%29-Pvanp7-%CA%8A%C9%99_%28diphthong%29.wav",
    author: "Pvanp7 (Lingua Libre)",
    license: "CC0",
    accent: "en-GB",
    note: "bare diphthong; file is used on Wikipedia 'Received Pronunciation' article",
  },
  "p": {
    file: "/audio/phonemes/p.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiceless_bilabial_plosive.ogg",
    author: "Joni",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
  },
  "b": {
    file: "/audio/phonemes/b.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiced_bilabial_plosive.ogg",
    author: "Karmosin",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
  },
  "t": {
    file: "/audio/phonemes/t.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiceless_alveolar_plosive.ogg",
    author: "Karmosin",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
  },
  "d": {
    file: "/audio/phonemes/d.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiced_alveolar_plosive.ogg",
    author: "Karmosin",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
  },
  "k": {
    file: "/audio/phonemes/k.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiceless_velar_plosive.ogg",
    author: "Karmosin",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
  },
  "ɡ": {
    file: "/audio/phonemes/g.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiced_velar_plosive.ogg",
    author: "Karmosin",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
  },
  "f": {
    file: "/audio/phonemes/f.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiceless_labiodental_fricative.ogg",
    author: "Karmosin",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
  },
  "v": {
    file: "/audio/phonemes/v.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiced_labiodental_fricative.ogg",
    author: "Karmosin",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
  },
  "θ": {
    file: "/audio/phonemes/th.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiceless_dental_fricative.ogg",
    author: "Peter Isotalo",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
  },
  "ð": {
    file: "/audio/phonemes/dh.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiced_dental_fricative.ogg",
    author: "Peter Isotalo",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
  },
  "s": {
    file: "/audio/phonemes/s.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiceless_alveolar_sibilant.ogg",
    author: "Peter Isotalo",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
  },
  "z": {
    file: "/audio/phonemes/z.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiced_alveolar_sibilant.ogg",
    author: "Karmosin",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
  },
  "ʃ": {
    file: "/audio/phonemes/sh.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiceless_palato-alveolar_sibilant.ogg",
    author: "Peter Isotalo",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
  },
  "ʒ": {
    file: "/audio/phonemes/zh.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiced_palato-alveolar_sibilant.ogg",
    author: "Peter Isotalo",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
  },
  "h": {
    file: "/audio/phonemes/h.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiceless_glottal_fricative.ogg",
    author: "Karmosin",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
  },
  "tʃ": {
    file: "/audio/phonemes/ch.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiceless_palato-alveolar_affricate.ogg",
    author: "Peter Isotalo",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
  },
  "dʒ": {
    file: "/audio/phonemes/j.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiced_palato-alveolar_affricate.ogg",
    author: "Octane",
    license: "Public domain",
    accent: "en-GB",
  },
  "tr": {
    file: "/audio/phonemes/tr.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiceless_postalveolar_non-sibilant_affricate.ogg",
    author: "Adamsa123",
    license: "CC BY-SA 4.0",
    accent: "en-GB",
    note: "non-sibilant [tɹ̠̊˔] = English 'tr' (NOT [tʃ])",
  },
  "dr": {
    file: "/audio/phonemes/dr.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiced_postalveolar_non-sibilant_affricate.ogg",
    author: "Adamsa123",
    license: "CC BY-SA 4.0",
    accent: "en-GB",
    note: "non-sibilant [dɹ̠˔] = English 'dr' (NOT [dʒ])",
  },
  "ts": {
    file: "/audio/phonemes/ts.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiceless_alveolar_affricate.ogg",
    author: "Karmosin",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
    note: "redirects to Voiceless alveolar sibilant affricate.oga",
  },
  "dz": {
    file: "/audio/phonemes/dz.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiced_alveolar_affricate.ogg",
    author: "Peter Isotalo",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
    note: "redirects to Voiced alveolar sibilant affricate.oga",
  },
  "m": {
    file: "/audio/phonemes/m.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Bilabial_nasal.ogg",
    author: "Karmosin",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
  },
  "n": {
    file: "/audio/phonemes/n.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Alveolar_nasal.ogg",
    author: "Peter Isotalo",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
  },
  "ŋ": {
    file: "/audio/phonemes/ng.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Velar_nasal.ogg",
    author: "Karmosin",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
  },
  "l": {
    file: "/audio/phonemes/l.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Alveolar_lateral_approximant.ogg",
    author: "Karmosin",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
  },
  "r": {
    file: "/audio/phonemes/r.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Postalveolar_approximant.ogg",
    author: "Peter Isotalo",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
    note: "postalveolar [ɹ̠] = English /r/ (NOT the trill [r])",
  },
  "w": {
    file: "/audio/phonemes/w.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiced_labio-velar_approximant.ogg",
    author: "Karmosin",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
  },
  "j": {
    file: "/audio/phonemes/y.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Palatal_approximant.ogg",
    author: "Karmosin",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
  },
};

/** 有真人录音的音标（即 PHONEME_AUDIO 的键）。没有录音的音标不在这里，
    调用方应回落到浏览器语音，并标注“合成语音 · 暂无真人录音”。 */
export function hasPhonemeRecording(id: string): boolean {
  return Object.prototype.hasOwnProperty.call(PHONEME_AUDIO, id);
}
