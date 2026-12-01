// Sample content only — a small, real, hand-checked seed.
// Full content (1936 audio files, 42 daily packs, 58 IELTS words, etc.)
// lives in the original Muse space (slug: ying-yu-xue-xi-kong-jian)
// and is migrated in a later step; see README.md "Content migration".

export type Word = {
  word: string;
  uk: string;
  us: string;
  pos: string;
  zh: string;
  en: string;
  collocations: string[];
  synonyms: string[];
  antonyms: string[];
  examples: { en: string; zh: string; context: string }[];
};

export const SAMPLE_WORDS: Word[] = [
  {
    word: "uncertainty",
    uk: "/ʌnˈsɜːtnti/",
    us: "/ʌnˈsɜːrtnti/",
    pos: "n.",
    zh: "不确定性；不确定",
    en: "the state of being uncertain; something that is not known or definite",
    collocations: ["economic uncertainty", "face uncertainty", "in the face of uncertainty"],
    synonyms: ["doubt", "ambiguity"],
    antonyms: ["certainty", "assurance"],
    examples: [
      {
        en: "Uncertainty often grows when official information arrives late.",
        zh: "官方信息来得晚时，不确定性常常会增长。",
        context: "作主语，指社会层面的不确定性",
      },
      {
        en: "We have to make decisions in the face of uncertainty.",
        zh: "我们不得不在不确定面前做决定。",
        context: "in the face of uncertainty 固定搭配",
      },
    ],
  },
  {
    word: "serendipity",
    uk: "/ˌserənˈdɪpəti/",
    us: "/ˌserənˈdɪpəti/",
    pos: "n.",
    zh: "意外发现美好事物的运气",
    en: "the fact of finding interesting or valuable things by chance",
    collocations: ["by serendipity", "a moment of serendipity"],
    synonyms: ["chance", "luck"],
    antonyms: [],
    examples: [
      {
        en: "By serendipity, I found the book I had been looking for.",
        zh: "机缘巧合，我找到了那本一直在找的书。",
        context: "by serendipity 表“偶然、机缘巧合”",
      },
      {
        en: "Their meeting was pure serendipity.",
        zh: "他们的相遇纯属机缘巧合。",
        context: "作表语，强调偶然性",
      },
    ],
  },
];

// 48 IPA symbols (British English). Audio: browser SpeechSynthesis for now;
// built-in recordings from the original space are a later migration step.
export const IPA_48: { symbol: string; kind: string; example: string }[] = [
  { symbol: "iː", kind: "长元音", example: "sheep" },
  { symbol: "ɪ", kind: "短元音", example: "ship" },
  { symbol: "e", kind: "短元音", example: "bed" },
  { symbol: "æ", kind: "短元音", example: "cat" },
  { symbol: "ɑː", kind: "长元音", example: "car" },
  { symbol: "ɒ", kind: "短元音", example: "hot" },
  { symbol: "ɔː", kind: "长元音", example: "door" },
  { symbol: "ʊ", kind: "短元音", example: "book" },
  { symbol: "uː", kind: "长元音", example: "food" },
  { symbol: "ʌ", kind: "短元音", example: "cup" },
  { symbol: "ɜː", kind: "长元音", example: "bird" },
  { symbol: "ə", kind: "短元音", example: "about" },
  { symbol: "eɪ", kind: "双元音", example: "day" },
  { symbol: "aɪ", kind: "双元音", example: "my" },
  { symbol: "ɔɪ", kind: "双元音", example: "boy" },
  { symbol: "əʊ", kind: "双元音", example: "go" },
  { symbol: "aʊ", kind: "双元音", example: "now" },
  { symbol: "ɪə", kind: "双元音", example: "here" },
  { symbol: "eə", kind: "双元音", example: "hair" },
  { symbol: "ʊə", kind: "双元音", example: "tour" },
  { symbol: "p", kind: "辅音", example: "pen" },
  { symbol: "b", kind: "辅音", example: "book" },
  { symbol: "t", kind: "辅音", example: "tea" },
  { symbol: "d", kind: "辅音", example: "dog" },
  { symbol: "k", kind: "辅音", example: "cat" },
  { symbol: "ɡ", kind: "辅音", example: "go" },
  { symbol: "f", kind: "辅音", example: "fish" },
  { symbol: "v", kind: "辅音", example: "very" },
  { symbol: "θ", kind: "辅音", example: "think" },
  { symbol: "ð", kind: "辅音", example: "this" },
  { symbol: "s", kind: "辅音", example: "see" },
  { symbol: "z", kind: "辅音", example: "zoo" },
  { symbol: "ʃ", kind: "辅音", example: "sheep" },
  { symbol: "ʒ", kind: "辅音", example: "measure" },
  { symbol: "h", kind: "辅音", example: "hat" },
  { symbol: "tʃ", kind: "辅音", example: "chair" },
  { symbol: "dʒ", kind: "辅音", example: "jump" },
  { symbol: "tr", kind: "辅音", example: "tree" },
  { symbol: "dr", kind: "辅音", example: "dream" },
  { symbol: "ts", kind: "辅音", example: "cats" },
  { symbol: "dz", kind: "辅音", example: "beds" },
  { symbol: "m", kind: "辅音", example: "man" },
  { symbol: "n", kind: "辅音", example: "no" },
  { symbol: "ŋ", kind: "辅音", example: "sing" },
  { symbol: "l", kind: "辅音", example: "like" },
  { symbol: "r", kind: "辅音", example: "red" },
  { symbol: "w", kind: "辅音", example: "we" },
  { symbol: "j", kind: "辅音", example: "yes" },
];

export const LONG_SENTENCES = [
  {
    text: "The old stone bridge that my grandfather helped to build when he was a young man still carries the villagers who cross the river every morning to sell vegetables in the town market.",
    translation: "爷爷年轻时帮忙修的那座老石桥，如今每天早上还承载着村民过河去镇上卖菜。",
    grammar: "主干：bridge carries the villagers；that 从句修饰 bridge，who 从句修饰 villagers。",
  },
  {
    text: "Uncertainty, which often grows when official information arrives late and rumours spread faster than facts, forces leaders to make decisions before they know the full picture.",
    translation: "官方信息来得晚、谣言比事实传得快时，不确定性常常增长，迫使领导者在没有掌握全貌时就做决定。",
    grammar: "主干：Uncertainty forces leaders to make decisions；which 从句修饰 Uncertainty，when 从句表时间。",
  },
  {
    text: "Although uncertainty can paralyse a community that waits for perfect answers, it can also push people to prepare, to share what they know, and to build systems that work even when the next shock is unknown.",
    translation: "不确定性虽然会让等待完美答案的社群陷入瘫痪，但也能推动人们做准备、分享所知、建立即使下一次冲击未知也能运转的系统。",
    grammar: "Although 让步从句；主干：it can push people to prepare / to share / to build。",
  },
];

export const FRAMEWORK_LAYERS = [
  { level: "L0 地基", title: "声音", desc: "48 个国际音标，先听准、再读准。" },
  { level: "L1", title: "词汇认人", desc: "记单词像认人：词形、发音、词根词缀、词性变化、常见搭配、易混词。" },
  { level: "L2", title: "一词一谓主干", desc: "一句话先找一词一谓，再挂修饰。" },
  { level: "L3", title: "时态与句式", desc: "同一组词换时态、换句式，难度递进。" },
  { level: "L4", title: "阅读与写作", desc: "分级阅读、每日三篇、写作打卡，输出倒逼输入。" },
  { level: "L5 标尺与远方", title: "CEFR 与听说", desc: "A1 到 C2 的标尺，听力理解与跟读评估。" },
];
