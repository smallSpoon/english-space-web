// 48 音标真人录音（2026-12-03，2026-12-03 核查修正）：全部来自 Wikimedia
// Commons / Lingua Libre 的真人录音，已下载并转码为 MP3，自托管在
// public/audio/phonemes/。iOS Safari 不播放 OGG，所以必须转 MP3。
// 每条含 Commons 文件页（可查作者与许可证原文）、录音者、许可证、口音。
// CC BY-SA 的文件转码后仍为 CC BY-SA + 署名；CC0 / 公有领域文件无署名要求，
// 这里仍写明录音者以便核对。长元音用的是基元音的持续录音（[i]、[ɑ]、[ɔ]、
// [u]、[ɜ]），本身就是拉长稳住的，符合 /iː/ 要“坚定平稳的长音”的要求；
// 双元音没有独立录音的，用本身就是该双元音的单词录音（I=/aɪ/、air=/eə/、
// ear=/ɪə/、oh=/əʊ/、oi=/ɔɪ/、重读 a=/eɪ/），录音内容就是这个音，不是拼出来的。
// tr/dr 用的是非擦音塞擦音 [tɹ̠̊˔]/[dɹ̠˔]（不是 [tʃ]/[dʒ]）；r 用的是
// 龈后近音 [ɹ̠]（不是颤音 [r]）。
//
// 2026-12-03 核查修正（用户反馈 /θ/ /ð/ 读音和单词没关系）：逐张频谱核实
// 48 张，43 张与清单来源一致、内容正确；8 张换了：
//   · /θ/ /ð/ /f/ /v/ /h/ —— 原 Isotalo/Karmosin 录音是“辅音+元音”音节
//     （[θa] [fa]…），弱擦音被后面的元音淹没，听起来就是个元音、和例词
//     没关系。改成例词本身的英式真人录音：think /θɪŋk/、this /ðɪs/、
//     fish /fɪʃ/、very /ˈveri/、hat /hæt/（和双元音用单词录音一个道理）。
//   · /eɪ/ /aʊ/ /ʊə/ —— 内容本就是正确的双元音，但盘上文件和清单写的
//     Lingua Libre 原文件对不上（来源标注错了）；已换成核实过的原文件。
// 其余 40 张内容不动。全部 48 张已去首尾静音、响度归一化到 -16 LUFS
// （原来最轻的 /ɔɪ/ /f/ 约 -29 dB，现在各张最响 0.2 秒都在 -11～-17 dBFS）。
// 48 个文件共约 1.4 MB（192k 码率，按需加载、不是一次全下）。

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
    note: "2026-12-03 审计微调：原文件 0.57s 太长（短元音比 /iː/ 还长），已剪到中间稳态段 0.35s，恢复长短对立",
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
    note: "2026-12-03 审计微调：原文件 0.68s 比 /ɔː/（0.56s）还长，已剪到中间稳态段 0.35s，恢复长短对立",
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
    note: "2026-12-03 审计微调：原文件 0.60s 太长，已剪到中间稳态段 0.35s，恢复长短对立",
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
    note: "stressed article 'a' = /eɪ/ in isolation; 2026-12-03 核查：盘上旧文件与该原文件对不上（标注错），已换成核实过的原文件",
  },
  "aɪ": {
    file: "/audio/phonemes/ai.mp3",
    source: "https://commons.wikimedia.org/wiki/File:En-uk-I.ogg",
    author: "Shtooka / Judith Franck",
    license: "CC BY 3.0",
    accent: "en-GB",
    note: "word 'I' = /aɪ/; female voice, London；2026-12-03 审计微调：原文件 1.102s 首尾有静音，已剪到 0.25–0.80s",
  },
  "ɔɪ": {
    file: "/audio/phonemes/oi.mp3",
    source: "https://commons.wikimedia.org/wiki/File:En-uk-oi.ogg",
    author: "Wonderfool",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
    note: "word 'oi' = /ɔɪ/; Hampshire English (southern British)；2026-12-03 审计复查：原文件尾部有直流偏移（均值 +0.0787，约 0.45s 的直流尾巴），已在 0.40s 处截断并高通去直流",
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
    note: "bare diphthong; file is used on Wikipedia 'Received Pronunciation' article; 2026-12-03 核查：盘上旧文件与该原文件对不上（标注错），已换成核实过的原文件",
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
    note: "bare diphthong; file is used on Wikipedia 'Received Pronunciation' article; 2026-12-03 核查：盘上旧文件与该原文件对不上（标注错），已换成核实过的原文件",
  },
  "p": {
    file: "/audio/phonemes/p.mp3",
    source: "https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Wodencafe-pin.wav",
    author: "Wodencafe (Lingua Libre)",
    license: "CC0",
    accent: "en-GB",
    note: "纯音标音 [pʰ]：从 Lingua Libre 英式单词 pin 词首剪出爆破+送气段（0.185–0.240s，VOT 约 50ms），无元音、无单词；频谱核实无元音、无声带振动。2026-12-03 复查：原 Karmosin [pə] 是不送气的 [p]、VOT 仅约 20ms，和 /b/ 听起来一样，/p/ 是错的，已换成送气的 [pʰ]",
  },
  "b": {
    file: "/audio/phonemes/b.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiced_bilabial_plosive.ogg",
    author: "Karmosin",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
    note: "纯音标音 [b]：从原 [bə] 音节剪出浊音杠尾段+爆破（1.13–1.24s），无元音、无单词；频谱核实有声带振动（浊音杠）、无元音。2026-12-03 复查：和 /p/ 一起修，/p/ 换成送气音后两者一听就分得清",
  },
  "t": {
    file: "/audio/phonemes/t.mp3",
    source: "https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-top.wav",
    author: "Grendelkhan (Lingua Libre)",
    license: "CC0",
    accent: "en-GB",
    note: "纯音标音 [tʰ]：从 Lingua Libre 英式单词 top 词首剪出爆破+送气段（0.165–0.240s，VOT 约 60–70ms），无元音、无单词；频谱核实无元音、无声带振动。2026-12-03 复查：用户报 /t/ /d/ 发音一样、/t/ 错了；原 Karmosin [tə] 是不送气的 [t]、VOT 仅约 10–20ms（闭合段静音是对的，但没有送气），元音 [ə] 又占主导，听起来和 /d/ 一样，已换成送气的 [tʰ]",
  },
  "d": {
    file: "/audio/phonemes/d.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiced_alveolar_plosive.ogg",
    author: "Karmosin",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
    note: "纯音标音 [d]：从原 [də] 音节剪出浊音杠+爆破（1.02–1.13s，闭合段浊音杠 50–300Hz 占 85–99%、F0 约 110Hz），无元音、无单词；频谱核实有声带振动、无元音。2026-12-03 复查：/t/ 换成送气音后两者一听就分得清；2026-12-03 审计微调：高通去直流偏移（均值 −0.0238→约 0），峰值不变",
  },
  "k": {
    file: "/audio/phonemes/k.mp3",
    source: "https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Grendelkhan-cat.wav",
    author: "Grendelkhan (Lingua Libre)",
    license: "CC0",
    accent: "en-GB",
    note: "纯音标音 [kʰ]：从 Lingua Libre 英式单词 cat 词首剪出爆破+送气段（从实测爆破点 0.246s 起切 60ms，峰值 −3.5 dB，不做动态提升），无元音、无单词；实测送气段为 breathy（自相关峰值 ≤0.60，未达浊元音水平）、无 3000–3500Hz /i/ 染色。2026-12-03 审计复查：cold 版 0.185–0.245s 是错的——前 55ms 是放大的闭合期嘶嘶声、最后 5ms 才是爆破，中间没有送气；cold 实测 VOT 只有约 30ms。已换源到 cat",
  },
  "ɡ": {
    file: "/audio/phonemes/g.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiced_velar_plosive.ogg",
    author: "Karmosin",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
    note: "纯音标音 [ɡ]：从原 [ɡə] 音节剪出浊音杠尾段+爆破（0.40–0.52s，闭合段浊音杠 50–300Hz 占 81–99%、F0 约 110–120Hz），无元音、无单词；频谱核实有声带振动、无元音。2026-12-03 复查：和 /k/ 一起修，/k/ 换成送气音后两者一听就分得清",
  },
  "f": {
    file: "/audio/phonemes/f.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiceless_labiodental_fricative.ogg",
    author: "Karmosin",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
    note: "纯音标音 [f]：从原 [fa] 音节剪出擦音部分（0.35–0.48s），无元音、无单词；频谱核实无元音、响度归一化到 -16 LUFS。2026-12-03 复查：音标卡片要发音标本身、不是发单词，上一轮换成的例词 fish 已换回纯音",
  },
  "v": {
    file: "/audio/phonemes/v.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiced_labiodental_fricative.ogg",
    author: "Karmosin",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
    note: "纯音标音 [v]：从原 [va] 音节剪出浊擦音部分（0.28–0.45s），无元音、无单词；频谱核实无元音、响度归一化到 -16 LUFS。2026-12-03 复查：音标卡片要发音标本身，上一轮换成的例词 very 已换回纯音",
  },
  "θ": {
    file: "/audio/phonemes/th.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiceless_dental_fricative.ogg",
    author: "Peter Isotalo",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
    note: "纯音标音 [θ]：从原 [θa] 音节剪出擦音部分（1.38–1.62s），无元音、无单词；频谱核实是持续擦音（非 /t/ 爆破）、无元音，响度归一化到 -16 LUFS。2026-12-03 复查：上一轮换成的例词 think（Soundguys）词首擦音几乎听不见、听着像 tink（/t/），已换回纯 [θ]；音标卡片要发音标本身、不是发单词；2026-12-03 审计微调：高通去直流偏移（均值 −0.0123→约 0），峰值不变",
  },
  "ð": {
    file: "/audio/phonemes/dh.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiced_dental_fricative.ogg",
    author: "Peter Isotalo",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
    note: "纯音标音 [ð]：从原 [ða] 音节剪出浊擦音部分（1.58–1.80s），无元音、无单词；频谱核实无元音、响度归一化到 -16 LUFS。2026-12-03 复查：音标卡片要发音标本身，上一轮换成的例词 this 已换回纯音",
  },
  "s": {
    file: "/audio/phonemes/s.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiceless_alveolar_sibilant.ogg",
    author: "Peter Isotalo",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
    note: "纯音标音 [s]：从原 [sə]+[əsə] 两音节剪出擦音部分（0.25–0.43s），无元音；频谱核实无元音、响度归一化到 -16 LUFS。2026-12-03 复查：原录音是 [sə] 音节、不是纯 [s]，用户说 /s/ 发音不对",
  },
  "z": {
    file: "/audio/phonemes/z.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiced_alveolar_sibilant.ogg",
    author: "Karmosin",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
    note: "纯音标音 [z]：从原 [zə] 音节剪出浊擦音部分（0.25–0.40s），无元音；频谱核实无元音、响度归一化到 -16 LUFS。2026-12-03 复查：原录音是 [zə] 音节",
  },
  "ʃ": {
    file: "/audio/phonemes/sh.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiceless_palato-alveolar_sibilant.ogg",
    author: "Peter Isotalo",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
    note: "纯音标音 [ʃ]：从原 [ʃə] 音节剪出擦音部分（0.18–0.43s），无元音；频谱核实无元音、响度归一化到 -16 LUFS。2026-12-03 复查：原录音是 [ʃə] 音节",
  },
  "ʒ": {
    file: "/audio/phonemes/zh.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiced_palato-alveolar_sibilant.ogg",
    author: "Peter Isotalo",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
    note: "纯音标音 [ʒ]：从原 [ʒə] 音节剪出浊擦音部分（0.38–0.53s），无元音；频谱核实无元音、响度归一化到 -16 LUFS。2026-12-03 复查：原录音是 [ʒə] 音节",
  },
  "h": {
    file: "/audio/phonemes/h.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiceless_glottal_fricative.ogg",
    author: "Karmosin",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
    note: "纯音标音 [h]：从原 [hə] 音节剪出送气部分（0.26–0.40s），无元音、无单词；频谱核实尾段 300–1000Hz 占 15%、>2kHz 占 53%、无 F0 峰，是纯擦音不是 huh。2026-12-03 审计复查：原 0.28s 文件尾巴带元音、听着是 huh，已重剪；音标卡片要发音标本身，例词 hat 已换回纯音",
  },
  "tʃ": {
    file: "/audio/phonemes/ch.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiceless_palato-alveolar_affricate.ogg",
    author: "Peter Isotalo",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
    note: "纯音标音 [tʃ]：从原 [tʃə] 音节剪出爆破+擦音部分（0.18–0.32s），无元音；频谱核实无元音、响度归一化到 -16 LUFS。2026-12-03 复查：原录音是 [tʃə] 音节",
  },
  "dʒ": {
    file: "/audio/phonemes/j.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiced_palato-alveolar_affricate.ogg",
    author: "Octane",
    license: "Public domain",
    accent: "en-GB",
    note: "纯音标音 [dʒ]：从原 [dʒə] 音节剪出爆破+浊擦音部分（0.03–0.13s），无元音；频谱核实无元音、响度归一化到 -16 LUFS。2026-12-03 复查：原录音是 [dʒə] 音节；2026-12-03 审计微调：高通去直流偏移（均值 −0.0149→约 0），峰值不变",
  },
  "tr": {
    file: "/audio/phonemes/tr.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiceless_postalveolar_non-sibilant_affricate.ogg",
    author: "Adamsa123",
    license: "CC BY-SA 4.0",
    accent: "en-GB",
    note: "non-sibilant [tɹ̠̊˔] = English 'tr' (NOT [tʃ])；从原文件第一个 [tɹə] 剪出 [t] 擦音+[ɹ]（0.10–0.40s，0.3s），无元音尾。2026-12-03 审计复查：原文件 2.276s 未剪、含三个 [tɹə]，已换成单个事件",
  },
  "dr": {
    file: "/audio/phonemes/dr.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiced_postalveolar_non-sibilant_affricate.ogg",
    author: "Adamsa123",
    license: "CC BY-SA 4.0",
    accent: "en-GB",
    note: "non-sibilant [dɹ̠˔] = English 'dr' (NOT [dʒ])；从原文件第一个 [dɹə] 剪出 [d] 爆破+[ɹ]（0.10–0.35s，0.25s），无元音尾。2026-12-03 审计复查：原文件 1.933s 未剪、含三个 [dɹə]，已换成单个事件",
  },
  "ts": {
    file: "/audio/phonemes/ts.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiceless_alveolar_affricate.ogg",
    author: "Karmosin",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
    note: "纯音标音 [ts]：从原 [ətsə] 剪出爆破+擦音部分（0.33–0.47s），无元音；频谱核实无元音、响度归一化到 -16 LUFS。2026-12-03 复查：原录音是 [tsə] 音节（ts/dz 来源标注未对照 Commons 原文件核对、内容正确）",
  },
  "dz": {
    file: "/audio/phonemes/dz.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiced_alveolar_affricate.ogg",
    author: "Peter Isotalo",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
    note: "纯音标音 [dz]：从原 [dzə] 音节剪出爆破+浊擦音部分（0.30–0.45s），无元音；频谱核实无元音、响度归一化到 -16 LUFS。2026-12-03 复查：原录音是 [dzə] 音节（ts/dz 来源标注未对照 Commons 原文件核对、内容正确）",
  },
  "m": {
    file: "/audio/phonemes/m.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Bilabial_nasal.ogg",
    author: "Karmosin",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
    note: "纯音标音 [m]：从原文件两个 [mə] 音节里只剪第一个的鼻音哼鸣段（0.15–0.35s，0.2s），无元音、无第二个音节；频谱核实 95% 能量在 300Hz 以下、F0 约 127Hz、声带振动稳定。2026-12-03 复查：原文件 1.85s 未剪、含两个 [mə]，点开听着是 muh-muh，已换成纯哼鸣",
  },
  "n": {
    file: "/audio/phonemes/n.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Alveolar_nasal.ogg",
    author: "Peter Isotalo",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
    note: "纯音标音 [n]：从原文件第一个 [nə] 音节只剪鼻音哼鸣段（0.40–0.50s，0.1s），无元音；频谱核实 86% 能量在 300Hz 以下、F0 约 125–135Hz。2026-12-03 审计复查：原文件 1.988s 未剪、含三个 [nə]，点开听着是 nuh-nuh-nuh，已换成纯哼鸣",
  },
  "ŋ": {
    file: "/audio/phonemes/ng.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Velar_nasal.ogg",
    author: "Karmosin",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
    note: "纯音标音 [ŋ]：从原文件第二个 [ŋə] 音节只剪鼻音哼鸣段（1.20–1.33s，0.13s），无元音；频谱核实 95% 能量在 300Hz 以下、F0 约 124–134Hz。2026-12-03 审计复查：原文件 1.714s 未剪、含两个 [ŋə]，已换成纯哼鸣",
  },
  "l": {
    file: "/audio/phonemes/l.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Alveolar_lateral_approximant.ogg",
    author: "Karmosin",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
    note: "纯音标音 [l]：从原文件第一个 [lə] 只剪边音段（0.20–0.45s，0.25s），无元音；频谱核实 71% 能量在 300Hz 以下、F0 约 121–135Hz。2026-12-03 审计复查：原文件 1.943s 未剪、含两个发音，已换成单个稳态段",
  },
  "r": {
    file: "/audio/phonemes/r.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Postalveolar_approximant.ogg",
    author: "Peter Isotalo",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
    note: "postalveolar [ɹ̠] = English /r/ (NOT the trill [r])；从原文件第一个 [ɹə] 只剪近音段（0.25–0.50s，0.25s），无元音。2026-12-03 审计复查：原文件 1.998s 未剪、含两个发音，已换成单个稳态段",
  },
  "w": {
    file: "/audio/phonemes/w.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Voiced_labio-velar_approximant.ogg",
    author: "Karmosin",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
    note: "纯音标音 [w]：从原文件第三个 [wə] 剪出滑音+元音起音（1.15–1.35s，0.2s）；频谱核实是滑音（F2 从约 650Hz 滑向 750Hz、响度由弱渐强），不是稳态元音。2026-12-03 审计复查：原文件 1.775s 未剪、含三个 [wə]，已换成单个滑音",
  },
  "j": {
    file: "/audio/phonemes/y.mp3",
    source: "https://commons.wikimedia.org/wiki/File:Palatal_approximant.ogg",
    author: "Karmosin",
    license: "CC BY-SA 3.0",
    accent: "en-GB",
    note: "纯音标音 [j]：从原文件第一个 [jə] 剪出滑音+元音起音（0.25–0.55s，0.3s）；频谱核实是滑音（F2 从约 2400Hz 滑向 800Hz），不是稳态元音。2026-12-03 审计复查：原文件 1.912s 未剪、含两个发音，已换成单个滑音",
  },
};

/** 有真人录音的音标（即 PHONEME_AUDIO 的键）。没有录音的音标不在这里，
    调用方应回落到浏览器语音，并标注“合成语音 · 暂无真人录音”。 */
export function hasPhonemeRecording(id: string): boolean {
  return Object.prototype.hasOwnProperty.call(PHONEME_AUDIO, id);
}
