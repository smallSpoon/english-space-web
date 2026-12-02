"use client";

// 单词关联图 · 复习小游戏（复杂玩法，2026-12-02 用户要求，不紧急）：
// 打开就是一团词霸占屏幕：页首没有标题、没有说明文字，词团是页面的
// 绝对主体，尽可能大、聚在屏幕中间。上面所有选择集中到最上面、2 排
// 字显示：第 1 排等级筛选（全部 / A1–C2）+ 记分 + 换一批，第 2 排
// 词库来源（六档）。词团静止不动，不转；每个词带一个固定的随机倾斜
// 角（向左歪、向右歪、向上、向下，360° 都有可能），定在那个角度上
// 不动；旋转和换一批保留。
//
// 两段玩法：点前是一堆叠着的词——叠加聚拢、乱七八糟、有疏有密，点
// 一下词团，整团向四周放射散开；散开后点一个词先自己想意思，想起来
// 再揭晓；卡片上点“认识”这个词就从团里飞走消失，点“不认识”它留
// 下来、并进艾宾浩斯复习。换一批 / 换等级 / 换来源 = 新的一堆。
//
// 选等级出一批随机词：所选等级占六成、其他等级随机混入四成，全部等
// 级都可能出现——云是五颜六色、大小不一、深浅不一（每级一个颜色，
// 等级越高字越大）。
//
// 一打开，上面两排可选项 + 词团 + 下面说明作为一个整块落在屏幕
// 正中间（2026-12-02 用户要求：最上面的可选项和最下面的说明也要
// 在屏幕中心；除了发音篇，其他页面都是中间的，关联篇同理，与分级
// 阅读 / 兴趣阅读 / 单词篇 / 长难句 / 语法篇同款，共用
// lib/use-center-on-open.ts）。词团尺寸按“整块居中”反推（视口扣
// 掉导航、顶部两排控制、下方说明、页脚，再留 64px 给整块上下居中
// 的留白），而不是先占满再把上面两排顶在导航下面、下面说明贴在页
// 脚上。换一批、换等级只换词不换尺寸，整块一直在中间。桌面端页面
// 基本一屏放得下，居中靠布局本身；手机端页面略长，再由
// useCenterOnOpen 在打开时滚一下，把整块送到屏幕正中间。
//
// 词库来源（六档，来源选择器里都列出来，默认“本网站出现的单词”）：
//  - 本网站出现的单词：站内已有数据（lib/content.ts WORD_LEVEL，
//    等级来自每日三篇/写作打卡/分级阅读/兴趣阅读已有的级别标注，
//    不编造；无等级数据的词不在这团里）。定位是针对性复习——复习
//    的就是本站学过、出现过的词。
//  - 初中 / 高中 / 四级 / 六级 / 雅思：外部词表，ECDICT 开源英汉
//    词典（MIT）按考试标签筛选，见 lib/wordlists.ts 与
//    lib/content/wordlists/NOTICE.md；等级按词频对照估计，仅用于
//    筛选，页面上写明是估计。ECDICT 标签是“考纲相关词”，不是官方
//    考试大纲原文，页面上如实标注。
// 点“完整单词卡”走站内现成的 useWordTap：高于用户等级出完整卡，
// 等于/低于只给极简提示。等级筛选默认按用户在导航栏选的单词等级。
// 认识/不认识的记录接进站内已有系统，不改复习系统本身：
//  - 认识：word_progress familiarity=已掌握（登录走 Supabase，
//    未登录走本机 localStorage，和单词篇 mark() 同一套键）。
//  - 不认识：addWordCard() 进 review_items（艾宾浩斯 step 0，
//    当天到期），和单词卡“加入单词卡”同一个入口。

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { WORD_LEVEL } from "../../../lib/content";
import { WORD_LEVELS, readStoredLevel, type WordLevel } from "../../../lib/word-level";
import { useCenterOnOpen } from "../../../lib/use-center-on-open";
import { EXTERNAL_TIERS, frqToLevel, loadTier, type ExternalTierId } from "../../../lib/wordlists";
import { addWordCard } from "../../../lib/word-cards";
import { resolveWord, useWordTap, WordCardSheet, MinimalWordTip, type ResolvedWord } from "../../../components/reader";
import SpeakButton from "../../../components/SpeakButton";
import { speakText } from "../../../lib/speak";
import { supabase } from "../../../lib/supabase";
import { useAuth } from "../../../lib/auth";

const BATCH_SIZE = 60;
const LOCAL_PROGRESS_KEY = "word_progress_local";

type SourceId = "site" | ExternalTierId;
const SOURCE_LABEL: Record<SourceId, string> = {
  site: "本网站出现的单词",
  zk: "初中",
  gk: "高中",
  cet4: "四级",
  cet6: "六级",
  ielts: "雅思",
};

// 等级越高字越大（px，另加随机抖动，要有明显的大小差别）。
const LEVEL_SIZE: Record<string, number> = { A1: 14, A2: 18, B1: 22, B2: 27, C1: 33, C2: 39 };
// 等级颜色：每级一个颜色，五颜六色（2026-12-02 用户要求：选等级出
// 随机混级的一批，全部等级都可能出现，云是五颜六色、大小不一、
// 深浅不一）。字号仍按等级：等级越高字越大。
const LEVEL_COLOR: Record<string, string> = {
  A1: "#6B8F57", // 绿
  A2: "#4E8CA8", // 蓝
  B1: "#C9A227", // 金
  B2: "#D97B29", // 橙
  C1: "#C8432B", // 红
  C2: "#7C3A9E", // 紫
};

type PoolWord = { word: string; level: string; source: string; zh?: string; ph?: string };
type CloudWord = PoolWord & {
  x: number; // px，相对容器左上角
  y: number; // px，相对容器左上角
  size: number; // px 字号
  tilt: number; // 弧度，固定的随机倾斜角：向左歪、向右歪、向上、向下，360° 都有可能；静止不动，不转
};

// 确定性伪随机（同一批号撒出来的位置可复现，不闪烁）。
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 一批多少词随词团大小走：歪着的词占地方（一个斜 45° 的长词，
// 包围盒面积是词本身的近 4 倍），60 个词在小词团里按随机撒点排不开
// （填充率 80% 以上）；按尺寸分档：手机 16 个、400 档 35 个、492 档
// 40 个、600 档 50 个、772 档 55 个、1000 档 60 个。这是上限，
// 真正取多少还看下面 scatter 里的墨水面积预算——等级越高字越大、
// 词越长，同一档里 B1 刚好、C2 能把团撑爆。
function countForSize(size: number): number {
  return size < 340 ? 16 : size < 420 ? 35 : size < 560 ? 40 : size < 700 ? 50 : size < 900 ? 55 : BATCH_SIZE;
}

// 量真实渲染宽：画布按按钮实际字体（粗体 + 页面字体）量词宽，比按字元
// 估算准得多——w、m 这类宽字母的词，估算会短 15–25%，排出来就撞上。
// 只在浏览器里跑（scatter 只在 effect 里调），量不到就退回估算。
let measureCtx: CanvasRenderingContext2D | null | undefined;
const measureWidth = (word: string, fs: number): number => {
  const fallback = fs * 0.60 * word.length + 10;
  try {
    if (measureCtx === undefined) {
      measureCtx = document.createElement("canvas").getContext("2d");
    }
    if (!measureCtx) return fallback;
    measureCtx.font = `700 ${fs}px ${getComputedStyle(document.body).fontFamily}`;
    return Math.ceil(measureCtx.measureText(word).width * 1.03) + 16; // px-1.5 内边距 12px + 4px 余量
  } catch {
    return fallback;
  }
};

// 选词 + 定字号 / 倾斜角（不排位置）：一批词固定下来，聚拢 / 放射两
// 种排法共用同一批词、同一字号、同一倾斜角，只换位置。
function pickItems(pool: PoolWord[], seed: number, size: number, countOverride?: number): CloudWord[] {
  const rand = mulberry32(seed);
  const arr = [...pool];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  // 一批取多少词：先按词团大小取上限（countForSize），再按墨水面积
  // 预算收。词有大有小，等级越高字越大、词越长：40 个 B1 在 466px
  // 里刚好（墨水约 31%），40 个 C2 能把团撑爆——浏览器实测 1280 档
  // C2 单等级一批 22 对重叠、C1 5–12 对、B2 0–4 对；早先离线仿真
  // 说的“最坏 0–1 个词兜底”不作数，它没洗牌、只测了固定一批。
  // 预算 = 词团面积的 35%：B1 默认批基本全留，高等级批自动少取
  // 几个，字大但不叠；至少留 8 个，团不至于太空。countOverride
  // （尺寸变化重排）不走预算，原样重排当前这批词。
  const cap = countOverride ?? countForSize(size);
  const scale = Math.max(0.55, Math.min(2, size / 680));
  const sized = (w: PoolWord): CloudWord => {
    // 字号按词团实际尺寸缩放（大屏词团大、字跟着放大，小屏等比缩小），
    // 等级越高字越大，另加小幅随机抖动（±12%）：保留“有大有小”的云感，
    // 但等级的字号顺序不被打乱（原来 ±35%，B1 的大词会比 B2 的小词还大）。
    let s = (LEVEL_SIZE[w.level] ?? 22) * scale * (0.88 + rand() * 0.24);
    if (w.word.length > 8) s *= 0.9; // 长词略收一点，少撞在一起
    return { ...w, x: 0, y: 0, size: Math.round(Math.max(11, Math.min(76, s))), tilt: rand() * Math.PI * 2 };
  };
  const items: CloudWord[] = [];
  if (countOverride !== undefined) {
    for (const w of arr.slice(0, cap)) items.push(sized(w));
  } else {
    const budget = size * size * 0.35;
    let area = 0;
    for (const w of arr) {
      if (items.length >= cap) break;
      const it = sized(w);
      const a = measureWidth(w.word, it.size) * (it.size * 1.4 + 4);
      if (items.length >= 8 && area + a > budget) break;
      items.push(it);
      area += a;
    }
  }
  return items;
}

// 聚拢排法（点前状态）：词叠着堆在中心附近，有疏有密、乱七八糟——
// 位置纯随机，允许重叠。六成词挤在中心小圈里（密），四成散到外圈
// （疏）；字太大塞不下就先收小一档，词要完整留在团里。
function placePile(items: CloudWord[], seed: number, size: number): CloudWord[] {
  const rand = mulberry32(seed ^ 0x51f7);
  const out = items.map((w) => ({ ...w }));
  const cx = size / 2, cy = size / 2;
  for (const it of out) {
    const core = rand() < 0.6;
    const R = (core ? 0.16 : 0.36) * size;
    const r = R * Math.pow(rand(), 0.7);
    const ang = rand() * Math.PI * 2;
    let w = measureWidth(it.word, it.size);
    let h = it.size * 1.4 + 4;
    while (it.size > 11 && (w > size - 8 || h > size - 8)) {
      it.size = Math.max(11, Math.round(it.size * 0.85));
      w = measureWidth(it.word, it.size);
      h = it.size * 1.4 + 4;
    }
    const cos = Math.cos(it.tilt), sin = Math.sin(it.tilt);
    const aw = (w / 2 * Math.abs(cos) + h / 2 * Math.abs(sin)) * 2;
    const ah = (w / 2 * Math.abs(sin) + h / 2 * Math.abs(cos)) * 2;
    const x0 = cx + r * Math.cos(ang);
    const y0 = cy + r * Math.sin(ang);
    const loX = aw / 2 + 4, hiX = size - aw / 2 - 4;
    const loY = ah / 2 + 4, hiY = size - ah / 2 - 4;
    it.x = Math.min(Math.max(x0, loX), Math.max(loX, hiX));
    it.y = Math.min(Math.max(y0, loY), Math.max(loY, hiY));
  }
  return out;
}

// 放射排法（点后状态）：词与词不叠，从中心一圈圈向外找位——点一下
// 整团向四周放射散开，排好就能一个一个点着复习。入参是已定好词、
// 字号、倾斜角的一批，只重排位置，不换词、不改字号（兜底收小除外）。
function placeRadial(items: CloudWord[], seed: number, size: number): CloudWord[] {
  const rand = mulberry32(seed ^ 0x2ad1);
  const out = items.map((w) => ({ ...w }));
  // 大词先放：按实测词宽从宽到窄排，逐个在容器里找不撞的位置（拒绝采样，
  // 按字号估算词的宽高盒）；找不到就把字号缩小一档重试，最小不小于
  // 11px，不丢词、不叠词。排布走阿基米德螺旋：从中心一圈圈向外找第一
  // 个不撞的位置（经典词云做法，比随机撒点密得多）；每轮换起始角、
  // 换方向（顺/逆时针），卡住的词重摇倾斜角再试——倾斜角本来就是随机
  // 的，换个角度常常就塞得下。
  // 按“宽”而不是按“字号”排：难放的不是字号大的词，是特别长的词——
  // darting-rabbit 这类 14 字母的词，字号再小也有 100px 宽，等团
  // 快满了再放它，100px 的直槽根本找不到，只能叠在别人身上；先放它，
  // 小词再围着填空。
  const cx = size / 2, cy = size / 2, maxR = size * 0.47;
  // 每个词是一个旋转矩形（中心 x/y、半宽 hw、半高 hh、倾斜角 tilt）。
  // 判碰不能用包围盒：词歪着时包围盒虚大两个字，按包围盒排根本排不下；
  // 用 SAT（分离轴定理）判两个旋转矩形本身是否相交，字形才不真撞。
  type RRect = { x: number; y: number; hw: number; hh: number; cos: number; sin: number };
  const toRect = (x: number, y: number, w: number, h: number, tilt: number): RRect => ({
    x, y, hw: w / 2, hh: h / 2, cos: Math.cos(tilt), sin: Math.sin(tilt),
  });
  // 旋转矩形的包围盒尺寸（只用来判别是否出界，保证词完整显示在团里）。
  const aabbOf = (r: RRect) => ({
    aw: (r.hw * Math.abs(r.cos) + r.hh * Math.abs(r.sin)) * 2,
    ah: (r.hw * Math.abs(r.sin) + r.hh * Math.abs(r.cos)) * 2,
  });
  const rectsHit = (a: RRect, b: RRect) => {
    const axes: [number, number][] = [
      [a.cos, a.sin], [-a.sin, a.cos],
      [b.cos, b.sin], [-b.sin, b.cos],
    ];
    const dx = b.x - a.x, dy = b.y - a.y;
    for (const [ax, ay] of axes) {
      const pa = a.hw * Math.abs(ax * a.cos + ay * a.sin) + a.hh * Math.abs(ax * -a.sin + ay * a.cos);
      const pb = b.hw * Math.abs(ax * b.cos + ay * b.sin) + b.hh * Math.abs(ax * -b.sin + ay * b.cos);
      if (Math.abs(dx * ax + dy * ay) > pa + pb + 6) return false; // 这条轴上分开了
    }
    return true;
  };
  const placed: RRect[] = [];
  const fits = (r: RRect) => {
    const { aw, ah } = aabbOf(r);
    if (r.x - aw / 2 < 4 || r.x + aw / 2 > size - 4 || r.y - ah / 2 < 4 || r.y + ah / 2 > size - 4) return false;
    return !placed.some((p) => rectsHit(r, p));
  };
  const maxStep = Math.ceil((size * 0.75) / 0.3); // 螺旋步数：臂距约 7.5px，盖满整个容器
  for (const it of [...out].sort((a, b) => measureWidth(b.word, b.size) - measureWidth(a.word, a.size))) {
    let placedOk = false;
    for (let attempt = 0; attempt < 5 && !placedOk; attempt++) {
      const scaleDown = Math.pow(0.85, attempt);
      const fs = Math.max(11, Math.round(it.size * scaleDown));
      const w = measureWidth(it.word, fs); // 画布实测宽，见 measureWidth
      const h = fs * 1.4 + 4; // 实测按钮高约 1.4 倍字号，多留 4px 余量
      const off = attempt * 1.7; // 每轮换一个螺旋起始角，探不同的空位
      const dir = attempt % 2 === 0 ? 1 : -1; // 顺/逆时针换着来
      for (let s = 0; s < maxStep && !placedOk; s++) {
        const ang = off + dir * s * 0.25;
        const r = s * 0.3;
        const rect = toRect(cx + r * Math.cos(ang), cy + r * Math.sin(ang), w, h, it.tilt);
        if (fits(rect)) {
          placed.push(rect);
          it.x = rect.x; it.y = rect.y; it.size = fs;
          placedOk = true;
        }
      }
    }
    if (!placedOk) {
      // 卡住的词重摇倾斜角再试：原尺寸与 0.85 倍各走一轮螺旋。
      for (let rt = 0; rt < 6 && !placedOk; rt++) {
        const tilt2 = rand() * Math.PI * 2;
        for (let attempt = 0; attempt < 2 && !placedOk; attempt++) {
          const fs = Math.max(11, Math.round(it.size * Math.pow(0.85, attempt)));
          const w = measureWidth(it.word, fs);
          const h = fs * 1.4 + 4;
          for (let s = 0; s < maxStep && !placedOk; s++) {
            const ang = rt * 1.3 + s * 0.25;
            const r = s * 0.3;
            const rect = toRect(cx + r * Math.cos(ang), cy + r * Math.sin(ang), w, h, tilt2);
            if (fits(rect)) {
              placed.push(rect);
              it.x = rect.x; it.y = rect.y; it.size = fs; it.tilt = tilt2;
              placedOk = true;
            }
          }
        }
      }
    }
    if (!placedOk) {
      // 实在找不到干净位置也不叠在正中间：字号一档档往下收（0.6 →
      // 0.5 → 0.4 → 0.32，最小 11px），每档换几个倾斜角、多试些随机
      // 点，先找干净位置；实在没有才挑撞上最少、包围盒重叠最小的那个
      // 放下，不丢词。长词（darting-rabbit 这类 14 字母的）在满团里
      // 原尺寸根本塞不下，收小一档常常就找到干净空位——以前兜底只用
      // 0.6 档，比螺旋最后一档（0.52）还大，干净点找得到才怪。
      type BestSpot = { x: number; y: number; score: number; rect: RRect; tilt: number; size: number } | null;
      const bestBox: { current: BestSpot } = { current: null };
      for (const f of [0.6, 0.5, 0.4, 0.32]) {
        const fs = Math.max(11, Math.round(it.size * f));
        const w = measureWidth(it.word, fs);
        const h = fs * 1.4 + 4;
        const tryTilt = (tilt: number): boolean => {
          for (let t = 0; t < 500; t++) {
            const ang = rand() * Math.PI * 2;
            const r = maxR * Math.pow(rand(), 0.6);
            const x = cx + r * Math.cos(ang);
            const y = cy + r * Math.sin(ang);
            const rect = toRect(x, y, w, h, tilt);
            const { aw, ah } = aabbOf(rect);
            if (x - aw / 2 < 4 || x + aw / 2 > size - 4 || y - ah / 2 < 4 || y + ah / 2 > size - 4) continue;
            const hits = placed.filter((p) => rectsHit(rect, p)).length;
            let area = 0;
            for (const p of placed) {
              const pa = aabbOf(p);
              const ox = Math.min(p.x + pa.aw / 2, x + aw / 2) - Math.max(p.x - pa.aw / 2, x - aw / 2);
              const oy = Math.min(p.y + pa.ah / 2, y + ah / 2) - Math.max(p.y - pa.ah / 2, y - ah / 2);
              if (ox > 0 && oy > 0) area += ox * oy;
            }
            const score = hits * 100000 + area;
            const cur = bestBox.current;
            if (!cur || score < cur.score) bestBox.current = { x, y, score, rect, tilt, size: fs };
            if (score === 0) return true; // 找到干净位置，不用再试
          }
          return false;
        };
        // 原倾斜角先试，找不到干净点再换 3 个随机倾斜角各试一轮。
        if (tryTilt(it.tilt)) break;
        for (let rt = 0; rt < 3; rt++) {
          const cur = bestBox.current;
          if (cur && cur.score === 0) break;
          if (tryTilt(rand() * Math.PI * 2)) break;
        }
        const cur = bestBox.current;
        if (cur && cur.score === 0) break; // 这档找到干净位置了，不用再收
      }
      const best = bestBox.current;
      if (best) {
        placed.push(best.rect);
        it.x = best.x; it.y = best.y; it.size = best.size; it.tilt = best.tilt;
      } else { it.x = cx; it.y = cy; }
    }
  }
  return out;
}

export default function WordGraphPage() {
  const { user } = useAuth();
  const { activeWord, minimalTip, anchor, handleSelect } = useWordTap([]);
  const [source, setSource] = useState<SourceId>("site");
  const [tierPool, setTierPool] = useState<PoolWord[] | null>(null); // 外部词表加载后才有值
  const [tierLoading, setTierLoading] = useState(false);
  const [levelFilter, setLevelFilter] = useState<"全部" | WordLevel>("全部");
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1e9));
  const [batch, setBatch] = useState<CloudWord[]>([]);
  const [batchTotal, setBatchTotal] = useState(0);
  const [known, setKnown] = useState<Set<string>>(new Set());
  const [unknown, setUnknown] = useState<Set<string>>(new Set());
  // 记分的最新值（排布 effect 里用 ref 读，不进依赖——不然点一下词就重排）。
  const knownRef = useRef(known);
  const unknownRef = useRef(unknown);
  knownRef.current = known;
  unknownRef.current = unknown;
  const [gone, setGone] = useState<Set<string>>(new Set()); // 正在飞走淡出的词
  const [selected, setSelected] = useState<{ w: CloudWord; resolved: ResolvedWord } | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [msg, setMsg] = useState("");
  const goneTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const levelInit = useRef(false);
  const areaRef = useRef<HTMLDivElement | null>(null); // 词团区：只放词团
  const topRef = useRef<HTMLDivElement | null>(null); // 顶部两排控制：等级 + 记分换一批 / 词库来源
  const belowRef = useRef<HTMLDivElement | null>(null); // 词团下方的“复习完了”、词库说明
  const cloudRef = useRef<HTMLDivElement | null>(null); // 词团本身
  const contentRef = useRef<HTMLDivElement | null>(null); // 整块内容：上面两排 + 词团 + 下面说明，打开时整块落到屏幕正中间
  // 一打开，整块就落在屏幕正中间（与其他五处同款，见页首注释）。
  useCenterOnOpen(contentRef);
  const [cloudSize, setCloudSize] = useState(680); // 词团实际边长，实测后按它排词
  const [pageMinH, setPageMinH] = useState(600); // 页根最小高，实测后按视口算

  // 等级筛选默认按用户在导航栏选的单词等级（只在首次挂载时跟一次）。
  useEffect(() => {
    if (!levelInit.current) { levelInit.current = true; setLevelFilter(readStoredLevel()); }
  }, []);

  // 站内词池（同步就有）：带等级数据的词。
  const sitePool: PoolWord[] = useMemo(
    () =>
      Object.entries(WORD_LEVEL)
        .map(([word, info]: [string, any]) => ({ word, level: info.level as string, source: info.source as string }))
        .sort((a, b) => a.word.localeCompare(b.word)),
    []
  );

  // 切到外部档位时按需加载词表 JSON（首屏不打包）。
  useEffect(() => {
    if (source === "site") { setTierPool(null); return; }
    let cancelled = false;
    setTierLoading(true);
    setTierPool(null);
    loadTier(source)
      .then((entries) => {
        if (cancelled) return;
        setTierPool(entries.map((e) => ({
          word: e.w,
          level: frqToLevel(e.frq),
          source: `${SOURCE_LABEL[source]}词表`,
          zh: e.zh || undefined,
          ph: e.ph || undefined,
        })));
      })
      .catch(() => { if (!cancelled) setTierPool([]); })
      .finally(() => { if (!cancelled) setTierLoading(false); });
    return () => { cancelled = true; };
  }, [source]);

  const pool: PoolWord[] = source === "site" ? sitePool : (tierPool ?? []);
  // 选等级出一批随机词：所选等级占六成、其他等级随机混入四成，全部
  // 等级都可能出现——云是五颜六色、大小不一、深浅不一（2026-12-02
  // 用户要求）。“全部”就是全池随机。顺序在 pickItems 里还会再洗
  // 一次，这里只定组成比例。
  const filtered = useMemo(() => {
    if (levelFilter === "全部") return pool;
    const rand = mulberry32(seed * 31 + 7);
    const picked = [...pool.filter((w) => w.level === levelFilter)];
    const others = [...pool.filter((w) => w.level !== levelFilter)];
    for (let i = picked.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [picked[i], picked[j]] = [picked[j], picked[i]]; }
    for (let i = others.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [others[i], others[j]] = [others[j], others[i]]; }
    const otherCount = Math.round((picked.length * 2) / 3);
    return [...picked, ...others.slice(0, otherCount)];
  }, [pool, levelFilter, seed]);

  // 实测词团尺寸：宽取词团区宽度，高按“整块居中”反推——
  // 视口高 − 导航 − 主区上下边距 − 顶部两排控制 − 词团下方说明区
  // − 两处 12px 间距 − 页脚 − 64px 整块居中留白，剩下的才是词团
  // 的高度；整块上下留白相当，上面两排不再贴导航、下面说明不再贴
  // 页脚，词团自然落在屏幕正中间。不能拿词团区自己的高度来算——
  // 那是循环的：词团多大、区就多高，永远缩不下来。
  // 挂载后 500ms 再量一次：首屏字体/异步小块落位、或 innerHeight
  // 在切换视口时短暂读到旧值（手机模拟里复现过：首跑词团 253px、
  // 页高 845，再跑变 290px / 约 1660，就是首量读大了），量晚
  // 一次就纠回来；值没变时 setCloudSize 不动，不重排。
  useEffect(() => {
    const el = areaRef.current;
    if (!el) return;
    const update = () => {
      const availW = el.clientWidth;
      const navH = document.querySelector("nav")?.getBoundingClientRect().height ?? 84;
      const footerH = document.querySelector("footer")?.getBoundingClientRect().height ?? 64;
      const topH = topRef.current?.offsetHeight ?? 96;
      const belowH = belowRef.current?.offsetHeight ?? 24;
      const availH = window.innerHeight - navH - 48 - topH - 12 - belowH - 12 - footerH - 64;
      const next = Math.max(240, Math.min(availW, availH, 1000));
      setCloudSize((prev) => (Math.abs(prev - next) < 2 ? prev : next));
      setPageMinH(Math.max(320, window.innerHeight - navH - footerH - 48));
    };
    update();
    const t = window.setTimeout(update, 500);
    const ro = new ResizeObserver(update);
    ro.observe(el);
    if (topRef.current) ro.observe(topRef.current);
    if (belowRef.current) ro.observe(belowRef.current);
    window.addEventListener("resize", update);
    return () => { window.clearTimeout(t); ro.disconnect(); window.removeEventListener("resize", update); };
  }, []);

  // 换一批 / 换来源 / 换等级筛选 = 重新撒一团，分数清零。只是尺寸变了
  // （窗口大小、下方提示或“复习完了”横幅出现，让词团区变矮）= 按当前
  // 这批词重排位置，分数、飞走状态、已选的词都保留——不然点一下“不认
  // 识”，提示一出、词团一缩，整团重撒、记分归零。批数档位跟着尺寸走：
  // 变大了补几个新词，变小了只裁没碰过的词，已复习的一个不裁。
  const batchKey = `${seed}|${source}|${levelFilter}|${source === "site" ? "site" : tierPool ? "ready" : "loading"}`;
  const batchKeyRef = useRef("");
  // 聚拢 / 放射两种状态（2026-12-02 用户要求，复杂玩法）：新一批先是
  // 聚拢的一堆（点前，叠着、乱七八糟），点一下词团才放射散开（点后）；
  // 换一批 / 换等级 / 换来源 = 新的一堆。尺寸变化重排时保持当前状态，
  // 不回聚拢、不清分。burstRef 是给 effect 里读的，burst 是给界面读的。
  const [burst, setBurst] = useState(false);
  const burstRef = useRef(false);
  useEffect(() => {
    if (source !== "site" && tierPool === null) return; // 外部词表还在加载，等它
    const keyChanged = batchKeyRef.current !== batchKey;
    batchKeyRef.current = batchKey;
    if (keyChanged) {
      setBurst(false);
      burstRef.current = false;
      const next = placePile(pickItems(filtered, seed, cloudSize), seed, cloudSize);
      setBatch(next);
      setBatchTotal(next.length);
      setKnown(new Set());
      setUnknown(new Set());
      setGone(new Set());
      setSelected(null);
      setMsg("");
    } else {
      setBatch((prev) => {
        if (prev.length === 0) return prev;
        const target = countForSize(cloudSize);
        let words: PoolWord[] = prev;
        if (prev.length > target) {
          const reviewed = new Set([...knownRef.current, ...unknownRef.current]);
          const keep = prev.filter((w) => reviewed.has(w.word));
          const rest = prev.filter((w) => !reviewed.has(w.word));
          words = [...keep, ...rest.slice(0, Math.max(0, target - keep.length))];
        } else if (prev.length < target) {
          const have = new Set(prev.map((w) => w.word));
          words = [...prev, ...filtered.filter((w) => !have.has(w.word)).slice(0, target - prev.length)];
        }
        const items = pickItems(words, seed, cloudSize, words.length);
        return burstRef.current ? placeRadial(items, seed, cloudSize) : placePile(items, seed, cloudSize);
      });
    }
  }, [filtered, seed, source, tierPool, cloudSize, batchKey]);

  useEffect(() => () => { goneTimers.current.forEach(clearTimeout); }, []);

  const reviewed = known.size + unknown.size;
  const done = batchTotal > 0 && batch.length === 0; // 团里一个不剩 = 全认识了

  const openWord = useCallback((w: CloudWord) => {
    setRevealed(false);
    setSelected({ w, resolved: resolveWord(w.word, []) });
    speakText(w.word, 0.9); // 先听发音、自己想意思，意思先盖住
  }, []);

  const closeOverlay = useCallback(() => {
    setSelected(null);
  }, []);

  // 点一下词团：聚拢的一堆向四周放射散开（只重排位置，不换词、不清分、
  // 不开卡）。聚拢时点词只散开；散开后点词才开复习卡。
  const burstCloud = useCallback(() => {
    if (burstRef.current) return;
    setBurst(true);
    burstRef.current = true;
    setBatch((prev) => placeRadial(prev, seed, cloudSize));
  }, [seed, cloudSize]);

  const handleWordClick = useCallback((w: CloudWord) => {
    if (!burstRef.current) { burstCloud(); return; }
    openWord(w);
  }, [burstCloud, openWord]);

  const markKnown = useCallback(async (word: string) => {
    setKnown((prev) => new Set(prev).add(word));
    setUnknown((prev) => { const n = new Set(prev); n.delete(word); return n; });
    // 认识：写进 word_progress（familiarity=已掌握），和单词篇 mark() 同一套。
    if (user && supabase) {
      const { error } = await supabase.from("word_progress").upsert(
        { user_id: user.id, word, familiarity: "mastered" },
        { onConflict: "user_id,word" }
      );
      setMsg(error ? `“${word}”已记为认识，但保存失败：${error.message}` : `“${word}”认识 ✓ 已记为已掌握。`);
    } else {
      try {
        const cur = JSON.parse(localStorage.getItem(LOCAL_PROGRESS_KEY) ?? "{}");
        cur[word] = "mastered";
        localStorage.setItem(LOCAL_PROGRESS_KEY, JSON.stringify(cur));
        setMsg(`“${word}”认识 ✓ 已记为已掌握（仅本机，未登录）。`);
      } catch { setMsg(`“${word}”认识 ✓（本机保存失败）。`); }
    }
    // 先飞走淡出，再从团里拿掉。
    setGone((prev) => new Set(prev).add(word));
    goneTimers.current.push(setTimeout(() => {
      setBatch((b) => b.filter((x) => x.word !== word));
    }, 450));
    closeOverlay();
  }, [user, closeOverlay]);

  const markUnknown = useCallback(async (word: string) => {
    setUnknown((prev) => new Set(prev).add(word));
    setKnown((prev) => { const n = new Set(prev); n.delete(word); return n; });
    // 不认识：进艾宾浩斯复习（review_items，step 0 当天到期），和“加入单词卡”同一个入口。
    const res = await addWordCard(word, user?.id ?? null);
    setMsg(res.savedTo === "account"
      ? `“${word}”不认识，已加入单词卡，下次复习 ${new Date(res.entry.dueAt).toLocaleDateString("zh-CN")}（艾宾浩斯）。它留在团里，下一批还会遇见。`
      : `“${word}”不认识，已加入单词卡（仅本机，未登录），下次复习 ${new Date(res.entry.dueAt).toLocaleDateString("zh-CN")}。它留在团里，下一批还会遇见。`);
    closeOverlay();
  }, [user, closeOverlay]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const w of pool) c[w.level] = (c[w.level] ?? 0) + 1;
    return c;
  }, [pool]);

  const sourceCounts: Record<SourceId, number> = {
    site: sitePool.length,
    zk: 1598,
    gk: 3671,
    cet4: 3846,
    cet6: 5406,
    ielts: 5038,
  };

  return (
    <div className="flex flex-col justify-center lg:ml-[calc(50%-50vw+24px)] lg:w-[calc(100vw-48px)]" style={{ minHeight: pageMinH }}>
      <style>{`
        .cloud-word { transition: left 0.65s cubic-bezier(.22,1,.36,1), top 0.65s cubic-bezier(.22,1,.36,1), opacity 0.45s ease; }
        .cloud-word.gone { opacity: 0; }
        @keyframes cloud-breathe { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.02); } }
        .cloud-pile { animation: cloud-breathe 2.6s ease-in-out infinite; }
      `}</style>

      {/* 整块内容（上面两排 + 词团 + 下面说明）：根容器 justify-center
          让整块在视口里垂直居中，词团区不再 flex-1 把上下两头撑到
          两边；手机端再由 useCenterOnOpen(contentRef) 滚到正中间。 */}
      <div ref={contentRef} className="flex flex-col">

      {/* 顶部两排控制（2026-12-02 用户要求：左边竖条、下面词库、上方记分
          全部集中到最上面，2 排字显示；旋转（词自带倾斜角）和换一批保留）。
          第 1 排：等级筛选 + 记分 + 换一批；第 2 排：词库来源。 */}
      <div ref={topRef}>
        <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
          {(["全部", ...WORD_LEVELS] as const).map((lv) => (
            <button
              key={lv}
              onClick={() => setLevelFilter(lv)}
              className={`rounded-full border px-3 py-1.5 text-xs ${levelFilter === lv ? "bg-black text-white" : "bg-white"}`}
            >
              {lv === "全部" ? `全部（${pool.length.toLocaleString()}）` : `${lv}（${counts[lv] ?? 0}）`}
            </button>
          ))}
          <span className="rounded-full bg-white border px-3 py-1">这批 {batchTotal} 个 · 已复习 {reviewed} · 认识 {known.size} · 不认识 {unknown.size}</span>
          <button onClick={() => setSeed(Math.floor(Math.random() * 1e9))} className="rounded-full bg-black text-white px-4 py-1.5 font-bold">换一批 ↻</button>
        </div>
        <div className="mt-2 flex flex-wrap justify-center gap-2 text-sm">
          {(["site", ...EXTERNAL_TIERS.map((t) => t.id)] as SourceId[]).map((id) => (
            <button
              key={id}
              onClick={() => setSource(id)}
              className={`rounded-full border px-3 py-1.5 ${source === id ? "bg-black text-white" : "bg-white"}`}
            >
              {SOURCE_LABEL[id]}（{sourceCounts[id].toLocaleString()}）
            </button>
          ))}
        </div>
      </div>

      {tierLoading ? (
        <p className="mt-6 text-sm text-gray-500">正在加载{SOURCE_LABEL[source]}词表…</p>
      ) : (
        <div ref={areaRef} className="mt-3 flex items-center justify-center">
          {/* 词团：点前是叠着的一堆（聚拢），点一下向四周放射散开；每个词
              自带固定的随机倾斜角（见按钮上的 rotate），旋转保留。聚拢时
              整团轻轻呼吸，提示可以点；整块（上面两排 + 词团 + 下面说明）
              由外层 contentRef 交给 useCenterOnOpen，打开时整块落在
              屏幕正中间。 */}
          <div
            ref={cloudRef}
            className={`relative shrink-0 select-none ${burst ? "" : "cloud-pile"}`}
            style={{ width: cloudSize, height: cloudSize }}
            role="group"
            aria-label={burst ? "单词云，点一个词开始复习" : "单词云，点一下散开"}
            onClick={() => { if (!burstRef.current) burstCloud(); }}
          >
            <div className="absolute inset-0">
              {batch.map((w) => {
                const isGone = gone.has(w.word);
                const isUnknown = unknown.has(w.word);
                return (
                  <div
                    key={w.word}
                    className={`cloud-word absolute ${isGone ? "gone" : ""}`}
                    style={{ left: `${w.x}px`, top: `${w.y}px`, transform: "translate(-50%, -50%)" }}
                  >
                    <button
                      onClick={() => handleWordClick(w)}
                      className="inline-block cursor-pointer rounded-full px-1.5 py-0.5 font-bold hover:bg-[#F5ECD2] hover:underline"
                      style={{ fontSize: `${w.size}px`, color: LEVEL_COLOR[w.level] ?? "#1f2937", lineHeight: 1.2, transform: `rotate(${(w.tilt * 180) / Math.PI}deg)` }}
                      aria-label={`${w.word}（等级 ${w.level}），点开复习`}
                    >
                      {w.word}
                      {isUnknown && <span className="ml-1 align-middle text-[10px] font-black text-[#C8432B]">·待复习</span>}
                    </button>
                  </div>
                );
              })}
            </div>
            {batch.length === 0 && !done && (
              <p className="absolute inset-0 flex items-center justify-center text-sm text-gray-500">这一等级没有词，换个等级试试。</p>
            )}
          </div>
        </div>
      )}

      <div ref={belowRef} className="mt-3 space-y-3">
        {done && (
          <div className="rounded border-2 border-[#9A7414] bg-[#F5ECD2] p-4 text-center">
            <p className="font-bold">这批复习完了 🎉 认识 {known.size}/{batchTotal} 个</p>
            <p className="mt-1 text-sm text-gray-600">不认识的已经进了艾宾浩斯复习，明天再见。想继续就换一批新的。</p>
            <button onClick={() => setSeed(Math.floor(Math.random() * 1e9))} className="mt-3 rounded-full bg-black text-white px-4 py-2 text-sm font-bold">换一批新的 ↻</button>
          </div>
        )}

        {/* 词库说明：原来在词库按钮下面的小字，按钮搬到顶部后说明留在这里 */}
        <p className="text-center text-xs text-gray-500">
          {source === "site"
            ? `本网站出现的单词：站内已核实等级的 ${sitePool.length} 个词，复习的就是本站学过、出现过的词，针对性复习。`
            : `${SOURCE_LABEL[source]}词表：ECDICT 开源英汉词典（MIT）按 ${source} 考试标签筛选，共 ${sourceCounts[source].toLocaleString()} 词；标签是“考纲相关词”，不是官方考试大纲原文。等级按词频对照估计，仅用于筛选。`}
        </p>
      </div>
      </div>{/* 整块内容 contentRef 到此结束；下面是 fixed 浮层，不进整块 */}

      {/* 提示行：浮在底部中央，不占布局（原来在上方占一行，会把顶部撑成三排） */}
      {msg && (
        <div className="pointer-events-none fixed bottom-4 left-1/2 z-30 max-w-[92vw] -translate-x-1/2 rounded-full bg-black/85 px-4 py-2 text-center text-sm text-white shadow-lg">
          {msg}
        </div>
      )}

      {/* 点词后的小游戏卡片：先想、再揭晓、再选认识/不认识 */}
      {selected && (
        <>
          <div className="fixed inset-0 z-40 bg-black/20" onClick={closeOverlay} aria-hidden="true" />
          <div className="fixed left-1/2 top-1/2 z-50 w-[min(92vw,420px)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border bg-white p-5 shadow-2xl" role="dialog" aria-label={`复习：${selected.w.word}`}>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black tracking-[0.14em] text-gray-500">先想想 · 再揭晓</span>
              <button onClick={closeOverlay} className="rounded-full border px-3 py-1 text-xs font-bold" aria-label="关闭">收起 ✕</button>
            </div>
            <div className="mt-2 flex items-center gap-2 flex-wrap">
              <span className="text-2xl font-bold">{selected.w.word}</span>
              <SpeakButton text={selected.w.word} label="🔊 读音" />
              <span className="rounded-full bg-[#F5ECD2] px-2 py-0.5 text-[11px] font-bold text-[#9A7414]">等级 {selected.w.level}（{selected.w.source}）</span>
              {(selected.w.ph ?? selected.resolved.phonetic) && <span className="text-gray-500">{selected.w.ph ?? selected.resolved.phonetic}</span>}
              {selected.resolved.pos && <span className="text-gray-500">{selected.resolved.pos}</span>}
            </div>
            {revealed ? (
              <div className="mt-3 text-sm space-y-1">
                {(selected.w.zh ?? selected.resolved.zh) ? (
                  <p className="text-base">{selected.w.zh ?? selected.resolved.zh}</p>
                ) : (
                  <p className="text-gray-500">暂无释义——这个词不在已提取的释义表里，没有现编意思。</p>
                )}
                {selected.resolved.f && <p className="text-gray-600">{selected.resolved.f}</p>}
                {selected.resolved.colloc && selected.resolved.colloc.length > 0 && <p className="text-gray-600">搭配：{selected.resolved.colloc.join("；")}</p>}
              </div>
            ) : (
              <p className="mt-3 text-sm text-gray-500">意思先盖住——自己想一想，想起来再点揭晓。</p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              {!revealed && (
                <button onClick={() => setRevealed(true)} className="rounded-full bg-black text-white px-4 py-2 text-sm font-bold">想起来了，看意思</button>
              )}
              {revealed && (
                <>
                  <button onClick={() => markKnown(selected.w.word)} className="rounded-full bg-[#2e7d32] text-white px-4 py-2 text-sm font-bold">认识 ✓（飞走）</button>
                  <button onClick={() => markUnknown(selected.w.word)} className="rounded-full bg-[#C8432B] text-white px-4 py-2 text-sm font-bold">不认识（留下复习）</button>
                </>
              )}
              <button
                onClick={(e) => { const el = e.currentTarget; closeOverlay(); setTimeout(() => handleSelect(selected.w.word, el), 0); }}
                className="rounded-full border px-4 py-2 text-sm font-bold bg-white"
              >
                看完整单词卡 →
              </button>
            </div>
            <p className="mt-2 text-xs text-gray-500">完整单词卡走站内现成的卡片：高于你等级出整卡（含词根、场景例句、加入单词卡），等于/低于只给极简提示。</p>
          </div>
        </>
      )}

      {/* 站内现成的单词卡（完整卡 / 极简提示，按等级分流），由“看完整单词卡”打开 */}
      <WordCardSheet active={activeWord} anchor={anchor} onClose={() => handleSelect(null)} />
      <MinimalWordTip tip={minimalTip} anchor={anchor} onClose={() => handleSelect(null)} />
    </div>
  );
}
