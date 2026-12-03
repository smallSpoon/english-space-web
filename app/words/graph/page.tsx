"use client";

// 单词关联图 · 复习小游戏（2026-12-02 用户要求）：
// 打开就只有单词在屏幕中心，又大又满、很有冲击力：页首没有标题、
// 没有说明文字，词团是页面的绝对主体，尽可能大、铺满屏幕。每个词
// 带一个固定的随机倾斜角（向左歪、向右歪、向上、向下，360° 都
// 有可能），定在那个角度上不动；整团静止不转。
//
// 可选项平时藏起来（悬浮功能）：鼠标移到顶部才浮现上面两排——
// 第 1 排等级筛选（全部 / A1–C2）+“有关联单词”开关 + 记分 +
// 换一批，第 2 排词库来源（六档）；鼠标移开就收回去，重点还给
// 单词。触屏点一下顶部区域也可以开关。底部小字说明（词库来源）
// 同样悬浮隐藏：平时藏起，鼠标移到最底部才浮现，移开收回去——
// 和上面两排可选项一样。
//
// 两段玩法：点前是一堆叠着的词——叠加聚拢、乱七八糟、有疏有密，
// 点一下词团，整团向四周无规则放射散开（不是规矩的圆，边缘参差
// 不齐、像炸开的一样）；再点一下又聚回来，每次散开和回归的位置都
// 重新随机排、不重复。散开后（2026-12-03 重设计，单击与长按分开）：
//  - 单击一个词 = 不认识：意思直接在词旁边的卡片里弹出来，点
//    “不认识，加入单词卡”进艾宾浩斯复习，词留在团里；单击只出卡片，
//    不出网（以前是卡片+连线一起出，功能没做出区别）；
//  - 双击一个词 = 认识：消失有三种方式，每次双击随机一种，记分认识 +1：
//    ① 无头飞机——整词不拆开，任意方向直线横冲、撞 4 下（每撞一震、弹回、咚一声），唰的风声；
//    ② 爆炸——boom！！！瞬间的，词一胀就炸成字母，字母四处散开、越飞越大、存在感越来越强、冲到脸上，boom 一声；
//    ③ 苍蝇——字母绕圈飞走，多绕一圈，嗡嗡嗡在耳边、更惹人讨厌。
//  - 长按一个词（按住 500ms 不动）= 看有没有关联：出网——这批里
//    有关系的词连线织网（同义词红线/同词根绿线/同前缀蓝虚线），
//    线上标关系；没关系就不出网、给一句提示。长按就是用来看单词
//    有没有彼此联系的；
//  - 长按后拖着走 = 拽网：词能拖到屏幕任意角落（不再只夹在词团里），
//    有关联的词被线拽着跟 35%（橡皮筋的拉力，靠 0.6s 过渡慢慢跟，
//    像抹布一样有拉扯感）；松手弹回原位，网还留着，点空白才收网。
//    按住就移动（不等长按）也直接拖，拖起来就出网（有关系的话）。
// 换一批 / 换等级 / 换来源 = 新的一堆。
//
// 选等级出一批随机词：所选等级占六成、其他等级随机混入四成，全部等
// 级都可能出现——云是五颜六色、大小不一、深浅不一（每级一个颜色，
// 等级越高字越大）。
//
// 词团尺寸按视口反推（视口扣掉导航、页脚、主区边距、底部小字、
// 呼吸留白）；可选项是悬浮层、不占布局。换一批、换等级只换词不
// 换尺寸。桌面端页面基本一屏放得下，居中靠布局本身；手机端页面
// 略长时由 useCenterOnOpen 把词团滚到屏幕正中间。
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

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { WORD_LEVEL } from "../../../lib/content";
import { WORD_LEVELS, readStoredLevel, type WordLevel } from "../../../lib/word-level";
import { useCenterOnOpen } from "../../../lib/use-center-on-open";
import { EXTERNAL_TIERS, frqToLevel, loadTier, type ExternalTierId } from "../../../lib/wordlists";
import { addWordCard } from "../../../lib/word-cards";
import { resolveWord, useWordTap, WordCardSheet, MinimalWordTip, useCardDrag, slashPhonetic, stripOuterParens, parseTierZh, type ResolvedWord, type WordAnchor } from "../../../components/reader";
import SpeakButton from "../../../components/SpeakButton";
import { speakWord } from "../../../lib/speak";
import { playFlyAway, unlockAudio } from "../../../lib/sfx";
import { findRelations, wordsWithRelations, type RelationEdge } from "../../../lib/word-relations";
import { supabase } from "../../../lib/supabase";
import { useAuth } from "../../../lib/auth";

const BATCH_SIZE = 72;
const LOCAL_PROGRESS_KEY = "word_progress_local";

type SourceId = "site" | "all" | ExternalTierId;
const SOURCE_LABEL: Record<SourceId, string> = {
  site: "本网站出现的单词",
  all: "全部来源",
  zk: "初中",
  gk: "高中",
  cet4: "四级",
  cet6: "六级",
  ielts: "雅思",
  trade: "外贸电商",
};

// 等级越高字越大（px，另加随机抖动，要有明显的大小差别；单词是
// 重点，字要够大、铺得够满，2026-12-02 用户要求再放大、多放词）。
const LEVEL_SIZE: Record<string, number> = { A1: 16, A2: 21, B1: 26, B2: 31, C1: 38, C2: 46 };
// 自然大小分布（2026-12-03 用户要求）：玩一玩的大小不按等级，纯随
// 机。一轮里有大有小、过渡自然，不是全大也不是全小。三个均匀随机
// 数相加得近似正态（钟形），大多在中间、少数大、少数小；等级只用
// 颜色表示，不影响大小。每次点散开/聚拢都重抽一次，所以每点一次
// 大小都重新随机（用户 16:53 要求：每轮聚散时大小随机变化）。
function drawCloudSize(wordLen: number, scale: number, isDesktop: boolean, fontCap: number, rand: () => number): number {
  const bell = (rand() + rand() + rand()) / 3; // 0..1，钟形，中心 0.5
  // 手机端冲击力（2026-12-03 用户要求：手机端玩一玩冲击力再强
  // 一些，改字体大小和聚散幅度）：手机字号范围 18–48（原来 12–32），
  // 比原来大一档，词更大更醒目；桌面端 20–56 不动。
  // 小词下限（2026-12-03 用户报：点到最后剩下的全是小的、看不清；
  // 多几轮聚散后单词越来越小）：钟形的小头再抬高——桌面 24→28、
  // 手机 22→26，再加最小 20px 的兜底，词不会越收越小、收到看不清。
  const lo = isDesktop ? 28 : 26, hi = isDesktop ? 56 : 48;
  let s = (lo + (hi - lo) * bell) * scale;
  if (wordLen > 8) s *= 0.92; // 长词略收一点，少撞在一起
  return Math.round(Math.max(20, Math.min(fontCap, s)));
}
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

// 消失方式（2026-12-02 用户要求）：三种，每次双击随机一种。
//   plane：无头飞机——整词不拆开，任意方向直线横冲、撞 4 下；
//   boom：爆炸——词炸成字母、越飞越大、放射状冲向屏幕；
//   fly：苍蝇——字母绕圈飞走，多绕一圈、更惹人讨厌。
// dur 是全程秒数，seed 是本次飞走的随机种子（字母各自的方向、距离、
// 打转由 seed 在渲染时现算，保证同一词每次渲染一致、不闪烁）。
// 动画见下面 <style> 里的 fly-plane / fly-swell / fly-letter /
// fly-swell-fly / fly-spiral / boom-ring。
type FlyMode = "plane" | "boom" | "fly";
type FlyParams = { dur: number; seed: number; mode: FlyMode };

// 短字符串哈希（给 letterBurst 当种子的一部分）。
function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

// 爆炸成字母：一词飞走时拆成单个字母，每片各飞各的随机方向、
// 各打各的转；中途再左右乱晃一下（jx/jy），像无头苍蝇一样没头
// 没脑地乱撞，不走平滑弧线。方向、距离由 seed 定，渲染稳定。
function letterBurst(word: string, seed: number) {
  const rand = mulberry32((seed ^ hashStr(word)) >>> 0);
  return word.split("").map((ch) => {
    const ang = rand() * Math.PI * 2;
    const dist = 600 + rand() * 1000; // 飞得更远、更夸张：600–1600px
    return {
      ch,
      lx: Math.round(Math.cos(ang) * dist),
      ly: Math.round(Math.sin(ang) * dist),
      jx: Math.round((rand() - 0.5) * 100), // 晃得轻一点：字母要能看清
      jy: Math.round((rand() - 0.5) * 100),
      lrot: Math.round((rand() < 0.5 ? -1 : 1) * (60 + rand() * 120)), // 只轻轻打转 60–180 度：转多了字就糊了，看不清是哪几个字母
    };
  });
}

// 苍蝇（fly）绕圈：每片绕着词心转圈飞走，转 2.5–3.5 圈、半径越转
// 越大；字母本身只轻轻转（能看清），字越飞越大（动画里 1 → 2 倍）。
// 途中的四个点在 JS 里现算（CSS 里算三角函数不靠谱），动画按点走。
function letterSpiral(word: string, seed: number) {
  const rand = mulberry32((seed ^ hashStr(word) ^ 0x9e37) >>> 0);
  return word.split("").map((ch) => {
    const a0 = rand() * Math.PI * 2;
    const dir = rand() < 0.5 ? -1 : 1;
    const loops = 2.5 + rand(); // 2.5–3.5 圈
    const dist = 260 + rand() * 420; // 最终半径 260–680px
    const pt = (t: number) => {
      const a = a0 + dir * loops * Math.PI * 2 * t;
      const r = dist * Math.pow(t, 1.3);
      return { x: Math.round(Math.cos(a) * r), y: Math.round(Math.sin(a) * r) };
    };
    const p25 = pt(0.25), p50 = pt(0.5), p75 = pt(0.75), p100 = pt(1);
    return {
      ch,
      x25: p25.x, y25: p25.y, x50: p50.x, y50: p50.y,
      x75: p75.x, y75: p75.y, x100: p100.x, y100: p100.y,
      rot: Math.round((rand() < 0.5 ? -1 : 1) * (20 + rand() * 40)), // 字母自转 20–60 度
    };
  });
}

// 无头飞机（plane）的直线横冲路径：先朝随机方向直冲，撞 4 下
// （2026-12-02 用户要求：飞机消失撞 4 下）——每次撞上东西就猛
// 地一震、往回弹一下、咚一声，再朝另一个随机方向横冲；撞完第 4
// 下直冲出屏。五段都是直线，不带弯。
function planePath(seed: number) {
  const rand = mulberry32((seed ^ 0x1a2b) >>> 0);
  const deg = (a: number) => Math.round((a * 180) / Math.PI);
  const dirs: number[] = [];
  let ang = rand() * Math.PI * 2;
  dirs.push(ang);
  for (let i = 0; i < 4; i++) {
    ang += (rand() < 0.5 ? -1 : 1) * (1.1 + rand() * 1.4); // 撞完猛拐 63–143 度
    dirs.push(ang);
  }
  const dists = [350 + rand() * 300, 220 + rand() * 280, 220 + rand() * 280, 220 + rand() * 280, 400 + rand() * 400];
  const pts: { x: number; y: number }[] = [];
  let x = 0, y = 0;
  for (let i = 0; i < 4; i++) {
    x += Math.cos(dirs[i]) * dists[i];
    y += Math.sin(dirs[i]) * dists[i];
    pts.push({ x: Math.round(x), y: Math.round(y) });
  }
  const fx = Math.round(x + Math.cos(dirs[4]) * dists[4]);
  const fy = Math.round(y + Math.sin(dirs[4]) * dists[4]);
  // 回弹点：撞点往来向退 16px（撞上东西弹回来那一下）
  const recoils = pts.map((p, i) => ({
    x: Math.round(p.x - Math.cos(dirs[i]) * 16),
    y: Math.round(p.y - Math.sin(dirs[i]) * 16),
  }));
  // 机身朝向：按每段飞行方向摆，撞的那一下歪 15 度
  const tilt = () => (rand() < 0.5 ? -15 : 15);
  return {
    p1x: pts[0].x, p1y: pts[0].y,
    p2x: pts[1].x, p2y: pts[1].y,
    p3x: pts[2].x, p3y: pts[2].y,
    p4x: pts[3].x, p4y: pts[3].y,
    fx, fy,
    r1x: recoils[0].x, r1y: recoils[0].y,
    r2x: recoils[1].x, r2y: recoils[1].y,
    r3x: recoils[2].x, r3y: recoils[2].y,
    r4x: recoils[3].x, r4y: recoils[3].y,
    rot0: deg(dirs[0]),
    rot1: deg(dirs[1]) + tilt(),
    rot2: deg(dirs[2]) + tilt(),
    rot3: deg(dirs[3]) + tilt(),
    rot4: deg(dirs[4]) + tilt(),
    rot5: deg(dirs[4]),
  };
}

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
// （填充率 80% 以上）；按尺寸分档：手机 20 个、400 档 40 个、492 档
// 48 个、600 档 58 个、772 档 64 个、1000 档 72 个。这是上限，
// 真正取多少还看下面 scatter 里的墨水面积预算——等级越高字越大、
// 词越长，同一档里 B1 刚好、C2 能把团撑爆。
function countForSize(size: number): number {
  // 批数上限按“等效边长”（长方形取宽高的几何平均）分档。浏览器端
  // 大版面（≥900）放 120 个词，像漫画集中线一样布满整框才有冲击力；
  // 手机端档位不动（2026-12-03 用户要求：玩一玩整个版面多放词、
  // 放射+无规则铺满）。
  return size < 340 ? 20 : size < 420 ? 40 : size < 560 ? 48 : size < 700 ? 58 : size < 900 ? 72 : 120;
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
// “有关联单词”模式的取词：成簇取——先取一个词，再把它的相关词
// （同批里能连上网的）一起带进来，保证这批里每个词都有相关词
// 在同批，点哪个词都出网。簇与簇之间洗牌，同一簇里的词相邻，
// 预算从尾巴切也只切整簇（或簇里至少留 2 个）；切剩的落单词由
// pickItems 末尾的剪枝去掉。只在取新一批时走，尺寸变化重排不走。
function clusterOrder(pool: PoolWord[], seed: number, cap: number): PoolWord[] {
  const normKey = (w: string) => w.toLowerCase().trim();
  const rand = mulberry32(seed);
  const arr = [...pool];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  const poolWords = pool.map((w) => w.word);
  const byWord = new Map(pool.map((w) => [normKey(w.word), w]));
  const relCache = new Map<string, RelationEdge[]>();
  const relationsOf = (w: string): RelationEdge[] => {
    const k = normKey(w);
    let e = relCache.get(k);
    if (!e) { e = findRelations(w, poolWords); relCache.set(k, e); }
    return e;
  };
  const used = new Set<string>();
  const ordered: PoolWord[] = [];
  for (const w of arr) {
    if (ordered.length >= cap) break;
    const k = normKey(w.word);
    if (used.has(k)) continue;
    const edges = relationsOf(w.word);
    if (edges.length === 0) continue; // 池子里就没关系，不单放（会落单）
    const partners = edges.filter((e) => !used.has(normKey(e.to)));
    ordered.push(w);
    used.add(k);
    // 同簇最多再带 2 个相关词，簇小一点、一批里簇多一点。
    for (const e of partners.slice(0, 2)) {
      if (ordered.length >= cap) break;
      const pw = byWord.get(normKey(e.to));
      if (pw && !used.has(normKey(e.to))) { ordered.push(pw); used.add(normKey(e.to)); }
    }
  }
  return ordered;
}

function pickItems(pool: PoolWord[], seed: number, w: number, h: number, countOverride?: number, clustered?: boolean): CloudWord[] {
  const rand = mulberry32(seed);
  // 长方形词团：批数上限按等效边长（宽高几何平均）取，字号按高取
  // （高是字号的约束边），墨水预算按真实面积 w*h 算。
  const effSize = Math.sqrt(w * h);
  const arr = clustered && countOverride === undefined
    ? clusterOrder(pool, seed, countOverride ?? countForSize(effSize))
    : (() => {
        const a = [...pool];
        for (let i = a.length - 1; i > 0; i--) {
          const j = Math.floor(rand() * (i + 1));
          [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
      })();
  // 一批取多少词：先按词团大小取上限（countForSize），再按墨水面积
  // 预算收。词有大有小，等级越高字越大、词越长。预算 = 词团面积的
  // 35%（保守值：词是斜着放的，旋转包围盒比词本身大 ~2.7 倍，预算
  // 按未旋转面积算就得收紧，不然装不下只能叠）：B1 默认批基本全留，
  // 高等级批自动少取几个，字大但不叠；至少留 8 个，团不至于太空。
  // countOverride（尺寸变化重排）不走预算，原样重排当前这批词。
  const cap = countOverride ?? countForSize(effSize);
  // 浏览器端（宽版面，w ≥ 700）：字放大一档（2026-12-03 用户要求：
  // 玩一玩铺开的单词多一些、同时放大字体），上限 76→96；墨水预算
  // 放宽到 0.5，预算全给词数。大小用钟形自然分布（drawCloudSize），
  // 一轮里有大有小、过渡自然。手机端冲击力（2026-12-03 用户要求）：
  // 字号系数 1→1.2、上限 76→96，词更大；注意：放大的只是词团里
  // 的单词，单词卡（弹窗）字号不动。
  const isDesktop = w >= 700;
  const scale = Math.max(0.55, Math.min(2, h / 680)) * (isDesktop ? 1.3 : 1.2);
  const fontCap = isDesktop ? 96 : 96;
  const sized = (w2: PoolWord): CloudWord => {
    const s = drawCloudSize(w2.word.length, scale, isDesktop, fontCap, rand);
    return { ...w2, x: 0, y: 0, size: s, tilt: rand() * Math.PI * 2 };
  };
  const items: CloudWord[] = [];
  if (countOverride !== undefined) {
    for (const w2 of arr.slice(0, cap)) items.push(sized(w2));
  } else {
    const budget = w * h * (isDesktop ? 0.5 : 0.35);
    let area = 0;
    for (const w2 of arr) {
      if (items.length >= cap) break;
      const it = sized(w2);
      const a = measureWidth(w2.word, it.size) * (it.size * 1.4 + 4);
      if (items.length >= 8 && area + a > budget) break;
      items.push(it);
      area += a;
    }
    if (clustered) {
      // 去掉落单的词：预算从簇尾巴切可能留下一个没伙伴的词，剪掉，
      // 保证这批里每个词都有相关词在同批、点谁都出网。迭代剪枝
      // （去掉一个可能让另一个也落单，最多 4 轮；成簇取词时只会
      // 切到最后一簇的尾巴，实际只剪 0–2 个）。
      let pruned = items;
      for (let round = 0; round < 4; round++) {
        const words = pruned.map((x) => x.word);
        const next = pruned.filter((x) => findRelations(x.word, words).length > 0);
        if (next.length === pruned.length || next.length === 0) break;
        pruned = next;
      }
      return pruned;
    }
  }
  return items;
}

// 聚拢排法（点前状态）：词叠着堆在中心附近，有疏有密、乱七八糟——
// 位置纯随机，允许重叠。堆也是放射状的一团（2026-12-03 用户澄清：
// “隐形的圆”说的是放射的感觉、不是真的圆形，提它只是怕改成方
// 的长方形铺满），半径取宽高里小的那一半，词可以铺到圆边，不只
// 挤在中间一个小点里。
function placePile(items: CloudWord[], seed: number, cw: number, ch: number): CloudWord[] {
  const rand = mulberry32(seed ^ 0x51f7);
  const out = items.map((w) => ({ ...w }));
  const cx = cw / 2, cy = ch / 2;
  // 浏览器端（宽版面，cw ≥ 700）聚拢也铺得开：核心圈 0.38*小边、
  // 外圈 0.55*小边。手机端冲击力（2026-12-03 用户要求：聚散幅度
  // 拉大）：手机聚拢收得更紧（核心圈 0.12、外圈 0.30，原来 0.18/
  // 0.42），词团缩成一颗密实的球，点一下再炸开铺满整屏，聚和散
  // 的反差越大、冲击力越强。摊开一点，聚合时大小层次才看得见——
  // 堆得太死，小词全被大词盖住，看着就全是大的、没层次
  // （2026-12-03 用户问：聚合的没有层次、都是很大的）。
  const isDesktop = cw >= 700;
  const coreF = isDesktop ? 0.38 : 0.12, outerF = isDesktop ? 0.55 : 0.30;
  for (const it of out) {
    const core = rand() < 0.6;
    const frac = core ? coreF : outerF;
    const Rp = frac * Math.min(cw, ch);
    const u = Math.pow(rand(), 0.7); // 0..1，近处密、远处疏
    const ang = rand() * Math.PI * 2;
    let w = measureWidth(it.word, it.size);
    let h = it.size * 1.4 + 4;
    while (it.size > 20 && (w > cw - 8 || h > ch - 8)) {
      it.size = Math.max(20, Math.round(it.size * 0.85));
      w = measureWidth(it.word, it.size);
      h = it.size * 1.4 + 4;
    }
    const cos = Math.cos(it.tilt), sin = Math.sin(it.tilt);
    const aw = (w / 2 * Math.abs(cos) + h / 2 * Math.abs(sin)) * 2;
    const ah = (w / 2 * Math.abs(sin) + h / 2 * Math.abs(cos)) * 2;
    const x0 = cx + u * Rp * Math.cos(ang);
    const y0 = cy + u * Rp * Math.sin(ang);
    const loX = aw / 2 + 4, hiX = cw - aw / 2 - 4;
    const loY = ah / 2 + 4, hiY = ch - ah / 2 - 4;
    it.x = Math.min(Math.max(x0, loX), Math.max(loX, hiX));
    it.y = Math.min(Math.max(y0, loY), Math.max(loY, hiY));
  }
  return out;
}

// 放射排法（点后状态）：词与词不叠，从中心向四面八方无规则放射
// 散开——点一下整团像炸开一样散出去，排好就能一个一个点着复习。
// 入参是已定好词、字号、倾斜角的一批，只重排位置，不换词、不改
// 字号（兜底收小除外）。是放射状、呈现一种隐形的圆（2026-12-03
// 用户澄清 + 漫画集中线参考图）：词沿射线从中心向外炸，里面密、
// 外面疏，越到外层越疏；“圆”说的是放射的感觉、不是真的圆形，提
// 它只是怕改成方的（长方形铺满）。不要规矩的圆圈排布（2026-12-02
// 用户要求）：位置是随机撒点、不是螺旋一圈圈填——每个方向扇区一
// 个随机的最远半径（有的方向喷得远、有的近），距离分布不均匀
// （近处密、远处疏），边缘自然参差不齐、有疏有密，像炸开的一样。
function placeRadial(items: CloudWord[], seed: number, cw: number, ch: number): CloudWord[] {
  const rand = mulberry32(seed ^ 0x2ad1);
  const out = items.map((w) => ({ ...w }));
  // 大词先放：按实测词宽从宽到窄排，逐个在容器里找不撞的位置（拒绝采样，
  // 按字号估算词的宽高盒）；找不到就把字号缩小一档重试，最小不小于
  // 11px，不丢词、不叠词。卡住的词重摇倾斜角再试——倾斜角本来就是
  // 随机的，换个角度常常就塞得下。
  // 按“宽”而不是按“字号”排：难放的不是字号大的词，是特别长的词——
  // darting-rabbit 这类 14 字母的词，字号再小也有 100px 宽，等团
  // 快满了再放它，100px 的直槽根本找不到，只能叠在别人身上；先放它，
  // 小词再围着填空。
  const cx = cw / 2, cy = ch / 2;
  // 放射状的爆发团（2026-12-03 用户纠正：“圆形我并不需要真的
  // 圆形”——圆形说的是放射的感觉：从中心向四面八方炸、里面密
  // 外面疏，不是一个几何圆）。所以不把爆发团收进一个以短边为准
  // 的小圆里，而是让它铺满整个版面：横半轴 Rx = 宽的一半、纵半
  // 轴 Ry = 高的一半（各留 4px 边距），手机上竖着铺满整屏、电脑
  // 上横着铺满整屏，冲击力才够。放射的感觉靠射线和密度梯度（里面
  // 密、外面疏），不是靠圆边界。
  const Rx = cw / 2 - 4, Ry = ch / 2 - 4;
  // 某方向到椭圆边的距离：极坐标下的椭圆半径
  // R(θ) = Rx·Ry / sqrt((Ry·cosθ)² + (Rx·sinθ)²)。
  const edgeDist = (ang: number) => {
    const cos = Math.cos(ang), sin = Math.sin(ang);
    return (Rx * Ry) / Math.sqrt((Ry * cos) ** 2 + (Rx * sin) ** 2);
  };
  const rays = Array.from({ length: 8 + Math.floor(rand() * 6) }, () => {
    const ang = rand() * Math.PI * 2;
    return {
      ang,
      // 夸张的放射状（2026-12-03 用户要求：不是真的圆、不需要规矩，
      // 要夸张的放射状）：射线长短拉得更开——有的线只喷到 25% 就
      // 停、有的线直冲到边（0.25–1.0，原来 0.45–1.0），长短反差大；
      // 线的权重也拉得更开（0.15–1.6，原来 0.3–1.0），有的线词很
      // 多、有的线几乎没词，爆开的感觉更野、更不规矩。
      maxR: edgeDist(ang) * (0.25 + rand() * 0.75),
      w: 0.15 + rand() * 1.45, // 线的权重：有的线词多、有的线词少
    };
  }).sort((a, b) => a.ang - b.ang);
  const totalW = rays.reduce((s, r) => s + r.w, 0);
  const pickRay = () => {
    let u = rand() * totalW;
    for (const r of rays) { u -= r.w; if (u <= 0) return r; }
    return rays[rays.length - 1];
  };
  // 沿一条射线喷一个点：里面密、外面疏（2026-12-03 用户要求：
  // 放射状越到外层越疏、里面越密）。夸张的放射状：65% 的词落在
  // 中心 0–30%（更密集的核），25% 落在 30–65%（中层），只有 10%
  // 喷到 65–100% 的线头（更稀疏的外层长线）——核更密、边更疏，
  // 反差更大。线上位置左右抖——线是毛的、不是直杠杠；角度抖也
  // 放大一点（0.12→0.2 弧度），射线更散、更不规矩。
  const sprayPoint = (ray: { ang: number; maxR: number }, farOnly: boolean) => {
    const u = rand();
    const frac = farOnly ? 0.65 + rand() * 0.35
      : u < 0.65 ? rand() * 0.3
      : u < 0.9 ? 0.3 + rand() * 0.35
      : 0.65 + rand() * 0.35;
    const rr = ray.maxR * frac;
    const ang = ray.ang + (rand() - 0.5) * 0.2;
    const perp = (rand() - 0.5) * Math.min(120, 30 + rr * 0.4);
    return {
      x: cx + rr * Math.cos(ang) - perp * Math.sin(ang),
      y: cy + rr * Math.sin(ang) + perp * Math.cos(ang),
    };
  };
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
  // 椭圆约束：词的旋转矩形包围盒整个收进椭圆里（归一化中心距
  // 离加归一化包围盒半对角线不超过 1），角不伸出椭圆外，散开的
  // 团自然成放射状爆发团。放射的感觉靠射线和密度梯度（里面密、
  // 外面疏），边界是椭圆不是圆——用户 2026-12-03 澄清：圆形不
  // 需要真的圆形，提“隐形的圆”只是怕改成方的（长方形铺满）。
  const inEllipse = (r: RRect) => {
    const { aw, ah } = aabbOf(r);
    const dx = (r.x - cx) / Rx, dy = (r.y - cy) / Ry;
    const halfDiag = Math.hypot((aw / 2) / Rx, (ah / 2) / Ry);
    return Math.hypot(dx, dy) + halfDiag <= 1;
  };
  const placed: RRect[] = [];
  const fits = (r: RRect) => {
    if (!inEllipse(r)) return false;
    return !placed.some((p) => rectsHit(r, p));
  };
  for (const it of [...out].sort((a, b) => measureWidth(b.word, b.size) - measureWidth(a.word, a.size))) {
    let placedOk = false;
    for (let attempt = 0; attempt < 3 && !placedOk; attempt++) {
      const scaleDown = Math.pow(0.85, attempt);
      const fs = Math.max(20, Math.round(it.size * scaleDown));
      const w = measureWidth(it.word, fs); // 画布实测宽，见 measureWidth
      const h = fs * 1.4 + 4; // 实测按钮高约 1.4 倍字号，多留 4px 余量
      // 沿射线喷：先在整条线上随机撒，撞上了就往线头滑——爆开的力
      // 是往外的，不往空里填。
      for (let t = 0; t < 90 && !placedOk; t++) {
        const p = sprayPoint(pickRay(), false);
        const rect = toRect(p.x, p.y, w, h, it.tilt);
        if (fits(rect)) {
          placed.push(rect);
          it.x = rect.x; it.y = rect.y; it.size = fs;
          placedOk = true;
        }
      }
      for (let t = 0; t < 30 && !placedOk; t++) {
        const p = sprayPoint(pickRay(), true); // 撞上了，往线头滑
        const rect = toRect(p.x, p.y, w, h, it.tilt);
        if (fits(rect)) {
          placed.push(rect);
          it.x = rect.x; it.y = rect.y; it.size = fs;
          placedOk = true;
        }
      }
    }
    if (!placedOk) {
      // 卡住的词重摇倾斜角再试：原尺寸与 0.85 倍各随机撒一轮点。
      for (let rt = 0; rt < 6 && !placedOk; rt++) {
        const tilt2 = rand() * Math.PI * 2;
        for (let attempt = 0; attempt < 2 && !placedOk; attempt++) {
          const fs = Math.max(20, Math.round(it.size * Math.pow(0.85, attempt)));
          const w = measureWidth(it.word, fs);
          const h = fs * 1.4 + 4;
          for (let t = 0; t < 120 && !placedOk; t++) {
            const ang = rand() * Math.PI * 2;
            const u = Math.sqrt(rand()); // 椭圆内面积均匀撒点
            const rect = toRect(cx + u * Rx * Math.cos(ang), cy + u * Ry * Math.sin(ang), w, h, tilt2);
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
      // 实在找不到干净位置也不叠在正中间：字号一档档往下收（0.7 →
      // 0.6 → 0.5，最小 20px），每档换几个倾斜角、多试些随机
      // 点，先找干净位置；实在没有才挑撞上最少、包围盒重叠最小的那个
      // 放下，不丢词。长词（darting-rabbit 这类 14 字母的）在满团里
      // 原尺寸根本塞不下，收小一档常常就找到干净空位——以前兜底只用
      // 0.6 档，比螺旋最后一档（0.52）还大，干净点找得到才怪。
      // 收得别太狠（2026-12-03 用户报：多几轮聚散后单词越来越小）：
      // 兜底不低于 0.5 倍、不低于 20px，词不会越收越小、收到看不清。
      // 兜底收紧（2026-12-03）：重叠只接受“少量叠”（撞 1 个且包围盒
      // 重叠不超自身两成）；撞得多的在最小字号上多换几个倾斜角再找
      // 一轮，实在没有才接受撞得最少的。圆心不再丢词。
      type BestSpot = { x: number; y: number; score: number; rect: RRect; tilt: number; size: number; hits: number; area: number } | null;
      const bestBox: { current: BestSpot } = { current: null };
      for (const f of [0.7, 0.6, 0.5]) {
        const fs = Math.max(20, Math.round(it.size * f));
        const w = measureWidth(it.word, fs);
        const h = fs * 1.4 + 4;
        const tryTilt = (tilt: number): boolean => {
          for (let t = 0; t < 500; t++) {
            const ang = rand() * Math.PI * 2;
            const u = Math.pow(rand(), 2.0); // 椭圆内点：指数越大越偏向中心（夸张的放射状，核更密）
            const x = cx + u * 0.94 * Rx * Math.cos(ang);
            const y = cy + u * 0.94 * Ry * Math.sin(ang);
            const rect = toRect(x, y, w, h, tilt);
            const { aw, ah } = aabbOf(rect);
            if (!inEllipse(rect)) continue;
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
            if (!cur || score < cur.score) bestBox.current = { x, y, score, rect, tilt, size: fs, hits, area };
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
      let best = bestBox.current;
      // 重叠只接受“少量叠”：撞上 1 个、且包围盒重叠不超自身面积两成。
      // 撞得多的，先在最小字号上多换几个倾斜角再找一轮，实在没有
      // 才接受撞得最少的那个，不丢词。
      if (best && best.hits > 0) {
        const bb = aabbOf(best.rect);
        const small = best.hits === 1 && best.area <= 0.2 * bb.aw * bb.ah;
        if (!small) {
          const fs = Math.max(20, Math.round(it.size * 0.5));
          const w = measureWidth(it.word, fs);
          const h = fs * 1.4 + 4;
          const tryTilt2 = (tilt: number): boolean => {
            for (let t = 0; t < 500; t++) {
              const ang = rand() * Math.PI * 2;
              const u = Math.pow(rand(), 2.0); // 椭圆内点：指数越大越偏向中心（夸张的放射状，核更密）
              const x = cx + u * 0.94 * Rx * Math.cos(ang);
              const y = cy + u * 0.94 * Ry * Math.sin(ang);
              const rect = toRect(x, y, w, h, tilt);
              if (!inEllipse(rect)) continue;
              const hits = placed.filter((p) => rectsHit(rect, p)).length;
              if (hits === 0) {
                bestBox.current = { x, y, score: 0, rect, tilt, size: fs, hits: 0, area: 0 };
                return true;
              }
              const { aw, ah } = aabbOf(rect);
              let area = 0;
              for (const p of placed) {
                const pa = aabbOf(p);
                const ox = Math.min(p.x + pa.aw / 2, x + aw / 2) - Math.max(p.x - pa.aw / 2, x - aw / 2);
                const oy = Math.min(p.y + pa.ah / 2, y + ah / 2) - Math.max(p.y - pa.ah / 2, y - ah / 2);
                if (ox > 0 && oy > 0) area += ox * oy;
              }
              const score = hits * 100000 + area;
              const cur = bestBox.current;
              if (!cur || score < cur.score) bestBox.current = { x, y, score, rect, tilt, size: fs, hits, area };
            }
            return false;
          };
          for (let rt = 0; rt < 4; rt++) { if (tryTilt2(rand() * Math.PI * 2)) break; }
          best = bestBox.current;
        }
      }
      if (best) {
        placed.push(best.rect);
        it.x = best.x; it.y = best.y; it.size = best.size; it.tilt = best.tilt;
      } else {
        // 一个椭圆内点都没采样到（极少见）：收小到最小字号后随机找
        // 一个椭圆内点放下，词留在团里，但不丢到中心。
        const fsMin = 11;
        const wMin = measureWidth(it.word, fsMin);
        const hMin = fsMin * 1.4 + 4;
        let done = false;
        for (let t = 0; t < 200 && !done; t++) {
          const ang = rand() * Math.PI * 2;
          const u = Math.sqrt(rand()); // 椭圆内面积均匀撒点
          const rect = toRect(cx + u * Rx * Math.cos(ang), cy + u * Ry * Math.sin(ang), wMin, hMin, it.tilt);
          if (inEllipse(rect)) {
            placed.push(rect);
            it.x = rect.x; it.y = rect.y; it.size = fsMin;
            done = true;
          }
        }
        if (!done) {
          const rect = toRect(cx + Rx * 0.3, cy, wMin, hMin, it.tilt);
          placed.push(rect);
          it.x = rect.x; it.y = rect.y; it.size = fsMin;
        }
      }
    }
  }
  return out;
}

export default function WordGraphPage() {
  const { user } = useAuth();
  const { activeWord, minimalTip, anchor, handleSelect } = useWordTap([]);
  // “全部来源”默认（2026-12-03 用户要求）：所有等级、所有符合等级
  // 的词都要，不只本站的 748 个词。默认就从全部 8,732 个不重词里
  // 出，等级筛出来的是全站该等级的词；想只练一档再点下面的词源。
  const [source, setSource] = useState<SourceId>("all");
  const [tierPool, setTierPool] = useState<PoolWord[] | null>(null); // 外部词表加载后才有值
  const [tierPoolSource, setTierPoolSource] = useState<SourceId | null>(null); // tierPool 是哪个词源的
  const [tierLoading, setTierLoading] = useState(false);
  const [levelFilter, setLevelFilter] = useState<WordLevel>("全部");
  // “有关联单词”开关（2026-12-03 用户要求）：只出有联系的词——
  // 想拉网、建立联系时打开它，这批里每个词都有相关词在同批，
  // 点哪个词都出网。默认关（正常复习不过滤）。
  const [onlyRelated, setOnlyRelated] = useState(false);
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1e9));
  const [batch, setBatch] = useState<CloudWord[]>([]);
  // 本批最大字号（2026-12-03 用户要求：最大的词消失时笔画由细变
  // 粗）。字号 ≥ 最大字号 75% 的词算“大词”，飞走时加 fly-big 类。
  const maxBatchSize = useMemo(() => (batch.length ? Math.max(...batch.map((b) => b.size)) : 0), [batch]);
  // batchRef 与 batch 同步：尺寸变化重排那支（else 分支）要用最新
  // 的批算新长度、顺手把 batchTotal 也对上——不然“这批 N 个”
  // 和实际词数对不上（2026-12-03 浏览器实测：这批 11 个只见
  // 8 个词、这批 8 个却列出 20 个词，都是重排改了批长、没改总数）。
  const batchRef = useRef<CloudWord[]>([]);
  useEffect(() => { batchRef.current = batch; }, [batch]);
  const [batchTotal, setBatchTotal] = useState(0);
  const [known, setKnown] = useState<Set<string>>(new Set());
  const [unknown, setUnknown] = useState<Set<string>>(new Set());
  // 记分的最新值（排布 effect 里用 ref 读，不进依赖——不然点一下词就重排）。
  const knownRef = useRef(known);
  const unknownRef = useRef(unknown);
  knownRef.current = known;
  unknownRef.current = unknown;
  // 正在乱飞走的词：词 → 本次乱飞的随机路径参数（见 markKnown）。
  // 飞完才从团里拿掉，飞的时候词还在 DOM 里跑动画。
  const [flying, setFlying] = useState<Record<string, FlyParams>>({});
  const flyingRef = useRef<Record<string, FlyParams>>({});
  const [selected, setSelected] = useState<{ w: CloudWord; resolved: ResolvedWord } | null>(null);
  // 卡片里这次发音的来源（2026-12-03）：有真人录音署名，没有写“合成语音 · 暂无真人录音”。
  const [cardSpeak, setCardSpeak] = useState<{ word: string; isRecording: boolean; entry?: { author: string; license: string; source: string } } | null>(null);
  // 单词网（2026-12-02 用户要求）：点词时，有逻辑关系（同义词 /
  // 同前缀 / 同词根）的词之间连线织网、线上标关系；拖住网里的词
  // 拉，跟它连着的词被线拽着跟着动、松手弹回。网出现时卡片照常
  // 贴词弹出，点网里的词换卡片，再点空白收网。
  const [netCenter, setNetCenter] = useState<string | null>(null);
  const [netEdges, setNetEdges] = useState<RelationEdge[]>([]);
  const [netPos, setNetPos] = useState<Record<string, { x: number; y: number }>>({});
  const [dragWord, setDragWord] = useState<string | null>(null);
  const dragRef = useRef<{ word: string; startX: number; startY: number; baseX: number; baseY: number; moved: boolean } | null>(null);
  const draggedRef = useRef(false); // 刚拖过，压住随后的一次 click（拖不算点）
  // 长按判别（2026-12-03 用户要求：单击只出卡片，长按才出网）：
  // 按住 500ms 不动 = 长按（出网）；按住移动 = 拖拽；松手快 = 单击/双击。
  const LONG_PRESS_MS = 500;
  const pressRef = useRef<{ word: string; startX: number; startY: number; moved: boolean } | null>(null);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressedRef = useRef(false); // 这次按是长按，压住随后的一次 click（长按不出卡）
  const [cardPos, setCardPos] = useState<{ left: number; top: number; x: string } | null>(null); // 单词卡贴着被点的词出现的位置；x 是横向偏移（放左边时 -100% 让右沿贴词）
  // 快卡也可拖拽（2026-12-03 用户要求：全站所有单词卡片都能拖到屏幕
  // 任何地方；之前只有完整版能拖）。和完整卡/简单提示同一套 useCardDrag：
  // 点卡片任意地方（按钮/链接除外）按住拖，换词时回到贴词的默认位置。
  const quickDrag = useCardDrag(selected?.w.word ?? null);
  const [wordAnchor, setWordAnchor] = useState<WordAnchor | null>(null); // 被点单词的点坐标锚点：完整卡贴着词弹出来（词在屏幕中间，卡也在屏幕中间）
  const [showChrome, setShowChrome] = useState(false); // 悬浮可选项：平时藏起，鼠标移到顶部才浮现
  const [showNote, setShowNote] = useState(false); // 底部小字说明：平时藏起，鼠标移到最底部才浮现（和上面两排一样悬浮隐藏）
  const [msg, setMsg] = useState("");
  // 黑条提示 4 秒后自动消失（2026-12-03 用户要求）：原来一直停在
  // 页面上，点也关不掉（pointer-events-none，点穿过去了）。现在
  // 4 秒自动清掉，点一下也能立刻关掉（见下方的 pointer-events-auto
  // + onClick）。msg 一换就重新计时，旧计时器清掉不串。
  useEffect(() => {
    if (!msg) return;
    const t = window.setTimeout(() => setMsg(""), 4000);
    return () => window.clearTimeout(t);
  }, [msg]);
  const flyTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  // 单击/双击的 500ms 判别窗：第一击先记下来，第二击落在同一词上
  // 就是双击（认识飞走），否则第一击按单击走。卡片只在计时器走完、
  // 确认不是双击之后才弹（双击不弹卡）。500ms 贴近系统默认双击间隔
  //（Windows 默认 500ms）。
  const clickPending = useRef<{ word: string; timer: ReturnType<typeof setTimeout> } | null>(null);
  const levelInit = useRef(false);
  const areaRef = useRef<HTMLDivElement | null>(null); // 词团区：只放词团
  const cloudRef = useRef<HTMLDivElement | null>(null); // 词团本身：打开时落到屏幕正中间
  // 一打开，词团就落在屏幕正中间（与其他五处同款，见页首注释）。
  useCenterOnOpen(cloudRef);
  // 词团容器是宽的（2026-12-03 用户要求：玩一玩整个版面，单词要
  // 布满绿框、可以出现在框内任意位置），但词的排布是放射状、就是
  // 隐形的圆形——词沿射线从中心向外炸，整体是个圆形的爆发团，
  // 圆的直径取宽高里小的那一边。宽 = 词团区实测宽，高 = 视口反推。
  const [cloudW, setCloudW] = useState(680);
  const [cloudH, setCloudH] = useState(680);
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

  // 切到外部档位时按需加载词表 JSON（首屏不打包）。“全部来源”时
  // 6 档全加载 + 站内词池，去重（站内词优先，保留站内等级与来源），
  // 共 8,732 个不重词（站内 748 + 6 档去重后 8,568，站内独有 164）。
  useEffect(() => {
    if (source === "site") { setTierPool(null); setTierPoolSource(null); return; }
    let cancelled = false;
    setTierLoading(true);
    setTierPool(null);
    setTierPoolSource(null);
    if (source === "all") {
      Promise.all(EXTERNAL_TIERS.map((t) => loadTier(t.id)))
        .then((lists) => {
          if (cancelled) return;
          const seen = new Map<string, PoolWord>();
          for (const w of sitePool) seen.set(w.word.toLowerCase(), w);
          lists.forEach((entries, i) => {
            const label = SOURCE_LABEL[EXTERNAL_TIERS[i].id];
            for (const e of entries) {
              const k = String(e.w).toLowerCase();
              if (seen.has(k)) continue;
              seen.set(k, {
                word: e.w,
                level: frqToLevel(e.frq),
                source: `${label}词表`,
                zh: e.zh || undefined,
                ph: e.ph || undefined,
              });
            }
          });
          setTierPool(Array.from(seen.values()));
          setTierPoolSource("all");
        })
        .catch(() => { if (!cancelled) { setTierPool([]); setTierPoolSource("all"); } })
        .finally(() => { if (!cancelled) setTierLoading(false); });
      return () => { cancelled = true; };
    }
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
        setTierPoolSource(source);
      })
      .catch(() => { if (!cancelled) { setTierPool([]); setTierPoolSource(source); } })
      .finally(() => { if (!cancelled) setTierLoading(false); });
    return () => { cancelled = true; };
  }, [source, sitePool]);

  // tierPool 只在它属于当前词源时才用：切源那一刻，旧词表还留在
  // tierPool 里（清它的 effect 还没跑），直接用会短暂混进上一个
  // 词源的词（2026-12-03 浏览器实测：切到初中再切回，词云一度
  // 混进上一个词源的词、与“这批”计数不符）。先判来源，不符就当
  // 加载中，词池为空、这批先清空，等新词表到了再撒。
  const tierReady = source === "site" || tierPoolSource === source;
  const pool: PoolWord[] = source === "site" ? sitePool : (tierReady ? (tierPool ?? []) : []);
  // “有关联单词”开着时，先把词池缩到有联系的词（在池子里至少和
  // 另一个词有同义词 / 同词根 / 同前缀关系），再按等级混搭；
  // 取批时再成簇取（见 clusterOrder），保证同批里有相关词。
  // relatedSet 平时也算一份（memo，只随词池变），按钮上显示个数。
  const relatedSet = useMemo(
    () => wordsWithRelations(pool.map((w) => w.word)),
    [pool]
  );
  const relatedPool = useMemo(
    () => (onlyRelated ? pool.filter((w) => relatedSet.has(w.word)) : pool),
    [pool, relatedSet, onlyRelated]
  );
  const relatedCount = relatedSet.size;
  // 选等级出一批随机词：所选等级占六成、其他等级随机混入四成，全部
  // 等级都可能出现——云是五颜六色、大小不一、深浅不一（2026-12-02
  // 用户要求）。“全部”就是全池随机。顺序在 pickItems 里还会再洗
  // 一次，这里只定组成比例。
  const filtered = useMemo(() => {
    const base = relatedPool;
    if (levelFilter === "全部") return base;
    const rand = mulberry32(seed * 31 + 7);
    const picked = [...base.filter((w) => w.level === levelFilter)];
    const others = [...base.filter((w) => w.level !== levelFilter)];
    for (let i = picked.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [picked[i], picked[j]] = [picked[j], picked[i]]; }
    for (let i = others.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [others[i], others[j]] = [others[j], others[i]]; }
    const otherCount = Math.round((picked.length * 2) / 3);
    return [...picked, ...others.slice(0, otherCount)];
  }, [relatedPool, levelFilter, seed]);

  // 实测词团容器尺寸：宽取词团区宽度，高按视口反推——
  // 视口高 − 导航 − 页脚 − 主区上下边距 − 24px 呼吸留白
  // − 28px（底部常驻小字说明占的地方），剩下的才是词团的高度。
  // 可选项是悬浮层、不占布局，不扣它。不能拿词团区自己的高度来
  // 算——那是循环的：词团多大、区就多高，永远缩不下来。
  // 宽不能量 areaRef.clientWidth：实测它只有 ~700px（云 div 在
  // 里头，区被云撑着、云又按区来排，互相锁死在初值 680 附近；
  // 浏览器 16:10 量到新布局也只有 703px 宽、48 个词，就是这个
  // 原因）。桌面端（≥1024px）外层就是 lg:w-[calc(100vw-48px)]，
  // 直接按 window.innerWidth − 48 算；手机端仍量区宽。
  // 挂载后 500ms 再量一次：首屏字体/异步小块落位、或 innerHeight
  // 在切换视口时短暂读到旧值（手机模拟里复现过：首跑词团 253px、
  // 页高 845，再跑变 290px / 约 1660，就是首量读大了），量晚
  // 一次就纠回来；值没变时 setCloudW/H 不动，不重排。
  // 依赖 tierLoading：词表还在加载时词团区不渲染（areaRef 为空），
  // 量不到；等词表加载完、区挂上来了再量一次，不然宽高一直是初值。
  useEffect(() => {
    const el = areaRef.current;
    if (!el) return;
    const update = () => {
      const availW = window.innerWidth >= 1024 ? window.innerWidth - 48 : el.clientWidth;
      const navH = document.querySelector("nav")?.getBoundingClientRect().height ?? 84;
      const footerH = document.querySelector("footer")?.getBoundingClientRect().height ?? 64;
      const availH = window.innerHeight - navH - footerH - 48 - 24 - 28;
      const nextW = Math.max(240, Math.min(availW, 1800));
      const nextH = Math.max(240, Math.min(availH, 1000));
      setCloudW((prev) => (Math.abs(prev - nextW) < 2 ? prev : nextW));
      setCloudH((prev) => (Math.abs(prev - nextH) < 2 ? prev : nextH));
      setPageMinH(Math.max(320, window.innerHeight - navH - 24)); // 词团占满一屏（2026-12-03 用户要求）：只扣导航栏和 main 的上内边距，不扣页脚——首页的来源模块、玩一玩的页脚都落到一屏之外，手机和网页打开都只看见一屏幕单词；按视口实测算，自适应主流屏幕
    };
    update();
    const t = window.setTimeout(update, 500);
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener("resize", update);
    return () => { window.clearTimeout(t); ro.disconnect(); window.removeEventListener("resize", update); };
  }, [tierLoading]);

  // 换一批 / 换来源 / 换等级筛选 = 重新撒一团，分数清零。只是尺寸变了
  // （窗口大小、下方提示或“复习完了”横幅出现，让词团区变矮）= 按当前
  // 这批词重排位置，分数、飞走状态、已选的词都保留——不然点一下“不认
  // 识”，提示一出、词团一缩，整团重撒、记分归零。批数档位跟着尺寸走：
  // 变大了补几个新词，变小了只裁没碰过的词，已复习的一个不裁。
  const batchKey = `${seed}|${source}|${levelFilter}|${onlyRelated}|${source === "site" ? "site" : tierReady ? "ready" : "loading"}`;
  const batchKeyRef = useRef("");
  // 聚拢 / 放射两种状态（2026-12-02 用户要求，复杂玩法）：新一批先是
  // 聚拢的一堆（点前，叠着、乱七八糟），点一下词团才放射散开（点后）；
  // 换一批 / 换等级 / 换来源 = 新的一堆。尺寸变化重排时保持当前状态，
  // 不回聚拢、不清分。burstRef 是给 effect 里读的，burst 是给界面读的。
  const [burst, setBurst] = useState(false);
  const burstRef = useRef(false);
  // 聚散切换的排布种子（2026-12-02 用户要求）：每次散开 / 回归都
  // 重新随机排一次位置，不重复。nonce 每次切换 +1，混进排布种子。
  const layoutNonceRef = useRef(0);
  const layoutSeed = () => (seed ^ ((layoutNonceRef.current + 1) * 2654435761)) >>> 0;
  useEffect(() => {
    if (source !== "site" && tierPool === null) return; // 外部词表还在加载，等它
    const keyChanged = batchKeyRef.current !== batchKey;
    batchKeyRef.current = batchKey;
    if (keyChanged) {
      layoutNonceRef.current = 0;
      setBurst(false);
      burstRef.current = false;
      const next = placePile(pickItems(filtered, seed, cloudW, cloudH, undefined, onlyRelated), seed, cloudW, cloudH);
      setBatch(next);
      setBatchTotal(next.length);
      setKnown(new Set());
      setUnknown(new Set());
      setFlying({});
      flyingRef.current = {};
      setSelected(null);
      setCardPos(null);
      setNetCenter(null); // 换一批，网也清掉
      setNetEdges([]);
      setNetPos({});
      setMsg("");
    } else {
      // 只是尺寸变了：按当前这批词重排，分数、飞走状态、已选的词
      // 都保留。批长跟着尺寸走（变大补几个新词、变小只裁没碰过的
      // 词），同时把 batchTotal 对到新批长，不然“这批 N 个”和
      // 实际词数对不上。飞走（认识）减词不走这里，batchTotal 不动，
      // “复习完了”（批长 0 但总数 >0）的判断不受影响。
      const prev = batchRef.current;
      if (prev.length > 0) {
        const target = countForSize(Math.sqrt(cloudW * cloudH));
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
        const items = pickItems(words, seed, cloudW, cloudH, words.length);
        const placed = burstRef.current ? placeRadial(items, layoutSeed(), cloudW, cloudH) : placePile(items, layoutSeed(), cloudW, cloudH);
        setBatch(placed);
        setBatchTotal(placed.length);
      }
    }
  }, [filtered, seed, source, tierPool, tierPoolSource, cloudW, cloudH, batchKey]);

  useEffect(() => () => {
    flyTimers.current.forEach(clearTimeout);
    if (clickPending.current) clearTimeout(clickPending.current.timer);
  }, []);

  const reviewed = known.size + unknown.size;
  const done = batchTotal > 0 && batch.length === 0; // 团里一个不剩 = 全认识了

  // 单击一个词 = 不认识：卡片就贴着这个词弹出来（2026-12-02 用户要求，
  // 不要出现在浏览区最左上角）。意思直接显示——单击就已经是“不认识”
  // 的表态，不用再“先想想”。卡片放词的右边，右边放不下放左边，上下
  // 都夹在视口里。
  // 开卡：只开卡片（意思），不出网。单击（正常按）走这里。
  // （2026-12-03 用户要求：单击只出卡片，长按才出网，两功能分开。
  // 以前 openWord 是卡片+网一起出，单击就卡片连线全出来了。）
  const openCard = useCallback((w: CloudWord, cx: number, cy: number) => {
    const vw = window.innerWidth, vh = window.innerHeight;
    const cardW = Math.min(420, vw * 0.92); // 最大宽，只用来判断左右放不放得下；实际宽度由内容决定
    const cardH = 340; // 估算卡高，只用来上下限位
    const top = Math.max(8, Math.min(cy - 140, vh - cardH - 8));
    // 卡片宽度由内容决定（用户 2026-12-03：绿色框那么宽才符合排版对称），
    // 所以放左边时不用卡宽算 left，改用 translateX(-100%) 让右沿贴着词；
    // 两边都放不下就居中在词上。
    let pos: { left: number; top: number; x: string };
    if (cx + 24 + cardW <= vw - 8) pos = { left: cx + 24, top, x: "0%" };
    else if (cx - 24 - cardW >= 8) pos = { left: cx - 24, top, x: "-100%" };
    else pos = { left: cx, top, x: "-50%" };
    setCardPos(pos);
    setWordAnchor({ top: cy, left: cx, right: cx, bottom: cy, width: 0, height: 0 }); // 完整卡的锚点就是被点的词本身（点坐标），不在“看完整单词卡”按钮上
    setSelected({ w, resolved: resolveWord(w.word, []) });
    // 读一遍发音，顺便听：有真人录音播录音，没有才用浏览器语音。
    // 录音文件若播失败（清单里有、桶里还没有），内部回落到浏览器语音，
    // onFallback 把卡片里的署名改成“合成语音 · 暂无真人录音”；只改当前这个词的卡片。
    const r = speakWord(w.word, undefined, 0.9, undefined, () => {
      setCardSpeak((prev) => (prev && prev.word === w.word ? { word: w.word, isRecording: false } : prev));
    });
    setCardSpeak(r.isRecording && r.entry ? { word: w.word, isRecording: true, entry: { author: r.entry.author, license: r.entry.license, source: r.entry.source } } : { word: w.word, isRecording: false });
  }, []);

  // 开网：只出网（连线+关系标签），不开卡。长按走这里。
  // 有关系才出网；没关系不出网、也不给提示（2026-12-03 用户：
  // 长按没关联词不用提示；按住就拖的场景也不提示，提示会干扰）。
  // 返回有没有出网。quiet 参数保留：quiet=false 时没关系给一句
  // 提示（目前两个调用方都传 quiet=true）。
  const openNet = useCallback((w: CloudWord, quiet = false) => {
    const edges = findRelations(w.word, batch.map((b) => b.word));
    if (edges.length === 0) {
      setNetCenter(null);
      setNetEdges([]);
      setNetPos({});
      if (!quiet) setMsg(`“${w.word}”在这批里没有关联词。`);
      return false;
    }
    setNetCenter(w.word);
    setNetEdges(edges);
    setNetPos({});
    return true;
  }, [batch]);

  const closeOverlay = useCallback(() => {
    setSelected(null);
    setCardPos(null);
    setWordAnchor(null);
    setNetCenter(null); // 卡片收了，网也一起收
    setNetEdges([]);
    setNetPos({});
  }, []);

  // 点一下词团：聚拢的一堆向四周放射散开（只重排位置，不换词、不清分、
  // 不开卡）。聚拢时点词只散开；散开后点词才开复习卡。
  // 每次点散开/聚拢都重抽大小（2026-12-03 用户要求：点击重新分布
  // 散开时大小随机；16:53 用户再确认：每轮聚散时大小要随机变化）。
  // 用布局种子另起一个随机流，按钟形自然分布重抽每个词的字号
  // （drawCloudSize），再重排位置。大小不按等级、纯随机。
  const rerollSizes = (items: CloudWord[], seedNum: number): CloudWord[] => {
    const r = mulberry32(seedNum ^ 0x51e7);
    const isD = cloudW >= 700;
    const sc = Math.max(0.55, Math.min(2, cloudH / 680)) * (isD ? 1.3 : 1.2);
    const cap = 96;
    return items.map((it) => ({ ...it, size: drawCloudSize(it.word.length, sc, isD, cap, r) }));
  };

  const burstCloud = useCallback(() => {
    if (burstRef.current) return;
    setBurst(true);
    burstRef.current = true;
    setNetCenter(null); // 聚拢态没有网，散开时先清
    setNetEdges([]);
    setNetPos({});
    layoutNonceRef.current += 1; // 每次散开都重新随机排一次位置
    // 大小每次聚散都重抽（用户 16:53 要求：每轮聚散时大小随机变化）。
    setBatch((prev) => placeRadial(rerollSizes(prev, layoutSeed()), layoutSeed(), cloudW, cloudH));
  }, [seed, cloudW, cloudH]);

  // 再点一下词团：散开的词又聚回一堆（2026-12-02 用户要求，聚散
  // 来回切）。每次回归都重新随机排一次位置，和上次堆的样子不一样；
  // 只重排位置，不换词、不清分，卡片也一起收掉。
  const gatherCloud = useCallback(() => {
    if (!burstRef.current) return;
    setBurst(false);
    burstRef.current = false;
    closeOverlay();
    if (clickPending.current) { clearTimeout(clickPending.current.timer); clickPending.current = null; }
    layoutNonceRef.current += 1; // 每次回归都重新随机堆一次
    // 大小每次聚散都重抽（同上：每轮聚散时大小随机变化）。
    setBatch((prev) => placePile(rerollSizes(prev, layoutSeed()), layoutSeed(), cloudW, cloudH));
  }, [seed, cloudW, cloudH, closeOverlay]);

  // 双击一个词 = 认识（2026-12-02 用户要求）：消失有三种方式，
  // 每次双击随机一种，记分认识 +1：
  //   ① 无头飞机：整词不拆开，任意方向直线横冲，撞 4 下——每撞
  //      一次猛地一震、往回弹一下、咚一声，再拐向另一个方向横冲，
  //      撞完第 4 下直冲出屏；唰的风声 + 俯冲哨音 + 4 声咚，
  //      0.75–0.95 秒；
  //   ② 爆炸：boom！！！瞬间的——词猛地一胀、炸出一圈淡淡的冲击环，
  //      字母立刻四处散开，每片各飞各的随机方向，字母放射状越飞越大
  //      （1 → 5 倍）、存在感越来越强、冲到屏幕前面的人脸上，boom 一声，
  //      0.55–0.75 秒；目的（用户要求）：字母在消失之前能看清是
  //      哪几个字母组成的，所以只轻轻打转、只轻轻晃，字不糊；
  //   ③ 苍蝇：字母绕圈飞走，转 2.5–3.5 圈、半径越转越大，嗡嗡嗡
  //      在耳边绕、更讨厌，1.1–1.5 秒（多留一会儿才讨厌）。
  // 动画跑完才从团里拿掉，飞的时候词还在 DOM 里。
  const markKnown = useCallback(async (word: string, level = "B1") => {
    if (flyingRef.current[word]) return; // 已经在飞了，别重复记
    setKnown((prev) => new Set(prev).add(word));
    setUnknown((prev) => { const n = new Set(prev); n.delete(word); return n; });
    // 先定好本次消失方式并放声音，再做网络保存：声音不要等保存
    // （await 会脱离点击手势，iOS 就不解锁音频了）。
    const MODES: FlyMode[] = ["plane", "boom", "fly"];
    const mode: FlyMode = MODES[Math.floor(Math.random() * MODES.length)];
    const params: FlyParams = {
      dur: mode === "fly" ? 1.1 + Math.random() * 0.4 : mode === "plane" ? 0.75 + Math.random() * 0.2 : 0.55 + Math.random() * 0.2, // 飞机撞 4 下要留够时间读出每一撞
      seed: Math.floor(Math.random() * 1e9),
      mode,
    };
    void playFlyAway(params.dur, level, mode); // 飞走音效：按方式各配一种声音，等级越高音越尖越亮
    // 认识：写进 word_progress（familiarity=已掌握），和单词篇 mark() 同一套。
    if (user && supabase) {
      const { error } = await supabase.from("word_progress").upsert(
        { user_id: user.id, word, familiarity: "mastered" },
        { onConflict: "user_id,word" }
      );
      // 小黑框只显示“单词”✓（2026-12-03 用户重说逻辑：认识显示“单词”
      // 打勾；保存失败才报一句错，成功不带“已记为已掌握。”）。
      setMsg(error ? `“${word}”已记为认识，但保存失败：${error.message}` : `“${word}” ✓`);
    } else {
      try {
        const cur = JSON.parse(localStorage.getItem(LOCAL_PROGRESS_KEY) ?? "{}");
        cur[word] = "mastered";
        localStorage.setItem(LOCAL_PROGRESS_KEY, JSON.stringify(cur));
        setMsg(`“${word}” ✓`);
      } catch { setMsg(`“${word}”认识 ✓（本机保存失败）。`); }
    }
    flyingRef.current = { ...flyingRef.current, [word]: params };
    setFlying(flyingRef.current);
    flyTimers.current.push(setTimeout(() => {
      setBatch((b) => b.filter((x) => x.word !== word));
      const next = { ...flyingRef.current };
      delete next[word];
      flyingRef.current = next;
      setFlying(next);
    }, params.dur * 1000 + 60));
    closeOverlay();
  }, [user, closeOverlay]);

  // 单击 / 双击分流（2026-12-02 用户要求）：单击 = 不认识（弹卡），
  // 双击 = 认识（乱飞走）。第一击先记下来，等 500ms：第二击落在
  // 同一词上就是双击；等不到就按单击走。聚拢态第一击先散开，同时也
  // 等 500ms 看是不是双击——双击同一词直接飞走，不开卡。
  const handleWordClick = useCallback((w: CloudWord, e: { clientX: number; clientY: number }) => {
    // 同步解锁音频（2026-12-03 修手机无声）：必须在点按手势里同步
    // 调，iOS 才肯把 AudioContext 从 suspended 放到 running。
    void unlockAudio();
    if (draggedRef.current) return; // 刚拖完，压住这次 click——拖不算点
    if (longPressedRef.current) { longPressedRef.current = false; return; } // 刚长按完，压住这次 click——长按不出卡（只出网）
    const cx = e.clientX, cy = e.clientY;
    const pending = clickPending.current;
    if (pending && pending.word === w.word) {
      clearTimeout(pending.timer);
      clickPending.current = null;
      markKnown(w.word, w.level);
      return;
    }
    if (pending) { clearTimeout(pending.timer); clickPending.current = null; }
    if (!burstRef.current) {
      burstCloud();
      clickPending.current = {
        word: w.word,
        timer: setTimeout(() => { clickPending.current = null; }, 500),
      };
      return;
    }
    clickPending.current = {
      word: w.word,
      timer: setTimeout(() => {
        clickPending.current = null;
        openCard(w, cx, cy); // 单击只出卡片，不出网（网只走长按）
      }, 500),
    };
  }, [burstCloud, markKnown, openCard]);

  // —— 单词网（2026-12-03 重设计）：长按出网，拖着走——
  //    网里的词 = 中心词 + 它在线上的相关词（同义词/同词根/同前缀）。
  //    点网里的词换卡片（单击只出卡片，网不动）；再点空白收网。
  const netWords = useMemo(() => (netCenter ? [netCenter, ...netEdges.map((ed) => ed.to)] : []), [netCenter, netEdges]);
  const inNet = (word: string) => netWords.includes(word);
  // 网里每个词的标签（2026-12-03 用户重复需求）：拖拽时长按出网，
  // 每个词都要显示对应的意思，单词是最主要的、意思不能盖住单词。
  // 格式——主词：词缀 +（关系）+ 词性意思，如 in- （同前缀） n.椅子
  // （词缀是后缀时写 -in；关系只在主词这儿说一遍）；其他词：
  // 词缀 + 词性意思，如 in- adj.好吃的（不重复关系名）。
  // 词性+意思：词池 zh 里自带词性（如 "n. 能力, 才干"），只要第一义；
  // 站内词用 resolveWord 的 pos + zh；词性归一化 a. -> adj.（用户
  // 写的 adj.）；没有词性的只写意思，没有意思的不写、不现编。
  const netLabels = useMemo(() => {
    if (!netCenter) return {} as Record<string, string>;
    const out: Record<string, string> = {};
    const byWord = new Map(batch.map((w) => [w.word, w] as const));
    const posMeaning = (word: string): { pos: string; meaning: string } => {
      const poolZh = (byWord.get(word) as any)?.zh as string | undefined;
      const rw = resolveWord(word, []);
      let zh = poolZh || rw.zh || "";
      let pos = rw.pos || "";
      const m = String(zh).match(/^([a-zA-Z]+\.)\s+(.*)$/);
      if (m) { pos = m[1]; zh = m[2]; }
      if (pos === "a.") pos = "adj.";
      if (pos && !pos.endsWith(".")) pos += ".";
      const meaning = String(zh).split(/[,，；;、]/)[0].trim();
      return { pos, meaning };
    };
    const edgeInfo = (ed: RelationEdge): { shared: string; relation: string } => {
      if (ed.kind === "prefix") return { shared: ed.label.replace(/（推算）$/, ""), relation: "同前缀" };
      if (ed.kind === "root") return { shared: ed.label.replace(/^同词根\s*/, ""), relation: "同词根" };
      return { shared: "", relation: "同义词" };
    };
    const infos = netEdges.map(edgeInfo);
    const sharedParts = Array.from(new Set(infos.map((i) => i.shared).filter(Boolean)));
    const relations = Array.from(new Set(infos.map((i) => i.relation)));
    const centerPM = posMeaning(netCenter);
    const centerParts = [
      sharedParts.join(" "),
      relations.map((r) => `（${r}）`).join(""),
      centerPM.pos ? `${centerPM.pos}${centerPM.meaning}` : centerPM.meaning,
    ].filter(Boolean);
    out[netCenter] = centerParts.join(" ");
    for (const ed of netEdges) {
      const info = edgeInfo(ed);
      const pm = posMeaning(ed.to);
      const parts = [info.shared, pm.pos ? `${pm.pos}${pm.meaning}` : pm.meaning].filter(Boolean);
      out[ed.to] = parts.join(" ");
    }
    return out;
  }, [netCenter, netEdges, batch]);
  // 网的信息只放在云外面的固定行里（2026-12-03 用户要求：单词是
  const posOf = (word: string) => {
    const p = netPos[word];
    if (p) return p;
    const b = batch.find((x) => x.word === word);
    return b ? { x: b.x, y: b.y } : null;
  };
  // —— 长按出网 + 拖拽拉扯（2026-12-03 用户要求，重设计）——
  //    单击（正常按）只出卡片，不出网；长按（按住 500ms 不动）出网，
  //    表示有关联的词出现——有关系才出线，没关系不出网、给一句提示；
  //    长按后拖着走，词能拖到屏幕任意角落（不再只夹在词团里），
  //    有关联的词被线拽着跟 35%（橡皮筋的拉力，靠 0.6s 过渡慢慢跟，
  //    像抹布一样有拉扯感）；松手弹回原位，网还留着，点空白才收网。
  //    按住就移动（不等长按）也直接拖：拖起来就出网（有关系的话），
  //    不用非等 500ms。——
  const clearLongPressTimer = () => {
    if (longPressTimerRef.current) { clearTimeout(longPressTimerRef.current); longPressTimerRef.current = null; }
  };
  const pressStart = (e: React.PointerEvent, w: CloudWord) => {
    if (flying[w.word]) return;
    e.stopPropagation();
    try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* 抓不住就当普通点 */ }
    longPressedRef.current = false;
    pressRef.current = { word: w.word, startX: e.clientX, startY: e.clientY, moved: false };
    clearLongPressTimer();
    // 按住 500ms 不动 = 长按：出网（有关系才出线），顺便进入可拖状态。
    longPressTimerRef.current = setTimeout(() => {
      longPressTimerRef.current = null;
      const p = pressRef.current;
      if (!p || p.word !== w.word || p.moved) return;
      longPressedRef.current = true;
      // 长按不出卡：把单击判别里挂起的 openCard 取消掉，不然卡片会
      // 在长按进行中弹出来（单击和长按就没分开）。双击不受影响——
      // 长按走完 handleWordClick 会被 longPressedRef 压住，不会飞走。
      if (clickPending.current) { clearTimeout(clickPending.current.timer); clickPending.current = null; }
      openNet(w, true); // 没关系也不出网、不给提示（2026-12-03 用户：长按没关联词不用提示）；有关系才出线
      dragRef.current = { word: w.word, startX: p.startX, startY: p.startY, baseX: w.x, baseY: w.y, moved: false };
      setDragWord(w.word);
    }, LONG_PRESS_MS);
  };
  const moveNetDrag = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.startX, dy = e.clientY - d.startY;
    if (Math.abs(dx) + Math.abs(dy) > 6) d.moved = true;
    if (!d.moved) return;
    // 拖到屏幕任意角落（2026-12-03 用户要求）：不再只夹在词团里
    // （以前是 24..词团边，那是以前“死活拽不动”的原因——一到团边就卡住），
    // 而是夹到整个屏幕（视口）边缘。词的位置是相对词团容器的坐标，
    // 用词团当前的 bounding rect 把屏幕坐标换算过来；连着的词也一起夹，
    // 别拖出屏。
    const rect = cloudRef.current?.getBoundingClientRect();
    const vw = window.innerWidth, vh = window.innerHeight;
    const left0 = rect ? rect.left : (vw - cloudW) / 2;
    const top0 = rect ? rect.top : (vh - cloudH) / 2;
    const M = 12; // 贴边留 12px，别完全出屏
    const clampX = (v: number) => Math.max(-left0 + M, Math.min(vw - left0 - M, v));
    const clampY = (v: number) => Math.max(-top0 + M, Math.min(vh - top0 - M, v));
    setNetPos(() => {
      const next: Record<string, { x: number; y: number }> = {};
      // 拖的词一定动（哪怕它没关系、没进网，也能单独拖着走——
      // 长按没关系的词也要能拖到处走，不能因为它不在 netWords 里就不动）。
      const dragged = batch.find((x) => x.word === d.word);
      if (dragged) next[d.word] = { x: clampX(d.baseX + dx), y: clampY(d.baseY + dy) };
      // 连着的词被线拽着跟 35%（橡皮筋的拉力）。
      for (const nw of netWords) {
        if (nw === d.word) continue;
        const b = batch.find((x) => x.word === nw);
        if (!b) continue;
        next[nw] = { x: clampX(b.x + dx * 0.35), y: clampY(b.y + dy * 0.35) };
      }
      return next;
    });
  };
  const pressMove = (e: React.PointerEvent) => {
    const p = pressRef.current;
    if (!p) return;
    const dx = e.clientX - p.startX, dy = e.clientY - p.startY;
    if (Math.abs(dx) + Math.abs(dy) <= 6) return;
    if (!p.moved) {
      p.moved = true;
      clearLongPressTimer(); // 动了就是拖，不等长按计时
      if (!dragRef.current) {
        // 按住就拖：拖起来就出网（有关系的话），不用非等 500ms。
        // 没关系也不给提示（拖不是在查关系），只拖这一个词走。
        const w = batch.find((x) => x.word === p.word);
        if (w) {
          if (!netCenter || netCenter !== w.word) openNet(w, true);
          dragRef.current = { word: w.word, startX: p.startX, startY: p.startY, baseX: w.x, baseY: w.y, moved: true };
          setDragWord(w.word);
        }
      }
    }
    moveNetDrag(e);
  };
  const pressEnd = () => {
    clearLongPressTimer();
    const d = dragRef.current;
    const p = pressRef.current;
    pressRef.current = null;
    if (d) {
      dragRef.current = null;
      setDragWord(null);
      if (d.moved) {
        draggedRef.current = true;
        setTimeout(() => { draggedRef.current = false; }, 60);
        setNetPos({}); // 松手弹回：清掉拖拽位置，过渡把词送回原位；网还留着
      }
    } else if (p && longPressedRef.current) {
      // 长按完松手：网留着（点空白才收），这次 click 由 handleWordClick 压住
    }
  };

  const markUnknown = useCallback(async (word: string) => {
    setUnknown((prev) => new Set(prev).add(word));
    setKnown((prev) => { const n = new Set(prev); n.delete(word); return n; });
    // 不认识：进艾宾浩斯复习（review_items，step 0 当天到期），和“加入单词卡”同一个入口。
    // 小黑框只显示“单词”✗（2026-12-03 用户重说逻辑：不认识显示“单词”
    // 打x；之前 61d55dd 删掉了这条提示，新逻辑把它改回极简版）。
    await addWordCard(word, user?.id ?? null);
    setMsg(`“${word}” ✗`);
    closeOverlay();
  }, [user, closeOverlay]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const w of pool) c[w.level] = (c[w.level] ?? 0) + 1;
    return c;
  }, [pool]);

  const sourceCounts: Record<SourceId, number> = {
    site: sitePool.length,
    all: 8732, // 站内 748 + 6 档去重后 8,568，站内独有 164（2026-12-03 实算）
    zk: 1598,
    gk: 3671,
    cet4: 3846,
    cet6: 5406,
    ielts: 5038,
    trade: 136,
  };

  return (
    <div className="relative flex flex-col justify-center lg:ml-[calc(50%-50vw+24px)] lg:w-[calc(100vw-48px)]" style={{ minHeight: pageMinH }}>
      <style>{`
        .cloud-word { transition: left 0.6s cubic-bezier(.34,1.56,.64,1), top 0.6s cubic-bezier(.34,1.56,.64,1), opacity 0.45s ease; } /* 散开像炸开一样：词冲过目标点再弹回来一点，有冲击感 */
        .cloud-word.net-dragging { transition: none; } /* 拖着的词跟手走，不许过渡拖后腿 */
        /* 认识飞走，三种方式（2026-12-02 用户要求），每次双击随机一种：
           ① 无头飞机（flying-plane）：整词不拆开，先猛胀一下蓄力，
              再朝随机方向直线横冲，撞 4 下——每撞猛地一震、往回弹
              一下、咚一声，再拐向另一个方向；撞完第 4 下直冲出屏；
              机身按飞行方向摆、撞时歪一下，越飞越小（飞远了），
              0.75–0.95 秒；
           ② 爆炸（flying）：boom！！！瞬间的——整词猛地一胀、同时
              炸出一圈淡淡的冲击环（没那么存在感），字母立刻四处散开；
              字母各飞各的随机方向，先慢后快、到极快消失，唰的一声、
              有冲击感——全程 0.55–0.75 秒。字母是放射状的：越往外飞
              越大，从里到外越来越大（1 → 5 倍），存在感越来越强，
              像冲到屏幕前面的人脸上一样，再大再夸张一点。目的：字母在消失之前能看清是哪几个
              字母组成的——所以只轻轻打转（60–180 度）、只轻轻晃，
              字不糊；夸张靠的是字越来越大、飞得越来越远，不靠转晕；
           ③ 苍蝇（flying-fly）：词轻轻胀一下，字母绕圈飞走——转
              2.5–3.5 圈、半径越转越大，字越飞越大（1 → 2 倍），
              1.1–1.5 秒，多留一会儿才讨厌。 */
        .cloud-word.flying { animation: fly-swell var(--fdur, 0.65s) ease-out forwards; pointer-events: none; }
        .cloud-word.flying::after { content: ""; position: absolute; left: 50%; top: 50%; width: 28px; height: 28px; margin: -14px 0 0 -14px; border: 2px solid var(--fc, #C8432B); border-radius: 9999px; animation: boom-ring 0.2s ease-out forwards; pointer-events: none; }
        @keyframes boom-ring { 0% { transform: scale(0.4); opacity: 0.5; } 100% { transform: scale(8); opacity: 0; } }
        @keyframes fly-swell {
          0% { transform: translate(-50%, -50%) scale(1) rotate(0deg); opacity: 1; }
          8% { transform: translate(-50%, -50%) scale(2.3) rotate(-6deg); opacity: 1; }
          20% { transform: translate(-50%, -50%) scale(1.7) rotate(3deg); opacity: 1; }
          85% { transform: translate(-50%, -50%) scale(1.6) rotate(0deg); opacity: 1; }
          100% { transform: translate(-50%, -50%) scale(1.6) rotate(0deg); opacity: 0; }
        }
        .fly-letter { display: inline-block; animation: fly-letter var(--fdur, 0.65s) forwards; }
        @keyframes fly-letter {
          0% { transform: translate(0, 0) rotate(0deg) scale(1); opacity: 1; animation-timing-function: ease-out; }
          25% { transform: translate(calc(var(--lx, 0px) * 0.12 + var(--jx, 0px)), calc(var(--ly, 0px) * 0.12 + var(--jy, 0px))) rotate(calc(var(--lrot, 360deg) * 0.15)) scale(2); opacity: 1; animation-timing-function: cubic-bezier(.7,0,.84,.42); }
          50% { transform: translate(calc(var(--lx, 0px) * 0.35 - var(--jx, 0px)), calc(var(--ly, 0px) * 0.35 - var(--jy, 0px))) rotate(calc(var(--lrot, 360deg) * 0.4)) scale(3); opacity: 1; }
          75% { transform: translate(calc(var(--lx, 0px) * 0.65 + var(--jx, 0px) * 0.5), calc(var(--ly, 0px) * 0.65 + var(--jy, 0px) * 0.5)) rotate(calc(var(--lrot, 360deg) * 0.7)) scale(4); opacity: 1; }
          85% { transform: translate(calc(var(--lx, 0px) * 0.85 + var(--jx, 0px) * 0.25), calc(var(--ly, 0px) * 0.85 + var(--jy, 0px) * 0.25)) rotate(calc(var(--lrot, 360deg) * 0.85)) scale(4.6); opacity: 1; }
          100% { transform: translate(var(--lx, 0px), var(--ly, 0px)) rotate(var(--lrot, 360deg)) scale(5); opacity: 0; }
        }
        .cloud-word.flying-plane { animation: fly-plane var(--fdur, 0.85s) cubic-bezier(.55,.06,.68,.19) forwards; pointer-events: none; }
        @keyframes fly-plane {
          /* 撞 4 下：20/38/56/74% 是撞点，撞完各弹回 3%（23/41/59/77%），
             每次撞都咚一声（声音见 lib/sfx.ts playFlyAway，同一时间点）。 */
          0% { transform: translate(-50%, -50%) scale(1) rotate(0deg); opacity: 1; animation-timing-function: ease-out; }
          8% { transform: translate(-50%, -50%) scale(1.25) rotate(var(--prot0, 0deg)); opacity: 1; animation-timing-function: cubic-bezier(.6,0,.9,.4); }
          20% { transform: translate(calc(-50% + var(--pdx1, 0px)), calc(-50% + var(--pdy1, 0px))) scale(1) rotate(var(--prot1, 15deg)); opacity: 1; animation-timing-function: cubic-bezier(.2,.7,.3,1); }
          23% { transform: translate(calc(-50% + var(--rdx1, 0px)), calc(-50% + var(--rdy1, 0px))) scale(0.92) rotate(var(--prot1, 15deg)); opacity: 1; animation-timing-function: cubic-bezier(.6,0,.9,.4); }
          38% { transform: translate(calc(-50% + var(--pdx2, 0px)), calc(-50% + var(--pdy2, 0px))) scale(1) rotate(var(--prot2, -15deg)); opacity: 1; animation-timing-function: cubic-bezier(.2,.7,.3,1); }
          41% { transform: translate(calc(-50% + var(--rdx2, 0px)), calc(-50% + var(--rdy2, 0px))) scale(0.92) rotate(var(--prot2, -15deg)); opacity: 1; animation-timing-function: cubic-bezier(.6,0,.9,.4); }
          56% { transform: translate(calc(-50% + var(--pdx3, 0px)), calc(-50% + var(--pdy3, 0px))) scale(1) rotate(var(--prot3, 15deg)); opacity: 1; animation-timing-function: cubic-bezier(.2,.7,.3,1); }
          59% { transform: translate(calc(-50% + var(--rdx3, 0px)), calc(-50% + var(--rdy3, 0px))) scale(0.92) rotate(var(--prot3, 15deg)); opacity: 1; animation-timing-function: cubic-bezier(.6,0,.9,.4); }
          74% { transform: translate(calc(-50% + var(--pdx4, 0px)), calc(-50% + var(--pdy4, 0px))) scale(1) rotate(var(--prot4, -15deg)); opacity: 1; animation-timing-function: cubic-bezier(.2,.7,.3,1); }
          77% { transform: translate(calc(-50% + var(--rdx4, 0px)), calc(-50% + var(--rdy4, 0px))) scale(0.92) rotate(var(--prot4, -15deg)); opacity: 1; animation-timing-function: cubic-bezier(.6,0,.9,.4); }
          100% { transform: translate(calc(-50% + var(--pdx5, 0px)), calc(-50% + var(--pdy5, 0px))) scale(0.55) rotate(var(--prot5, 0deg)); opacity: 0; }
        }
        .cloud-word.flying-fly { animation: fly-swell-fly var(--fdur, 1.2s) ease-out forwards; pointer-events: none; }
        /* 最大的词消失时笔画由细变粗（2026-12-03 用户要求：最大的
           字母，消失时的笔画粗细从小到粗消失）。只对本批里最大的词
           生效（fly-big 类，见渲染处：字号 ≥ 本批最大字号的 75%）。
           字重 300→900、描边 0→0.08em，描边颜色跟字同色。字重和
           描边都是可继承属性， boom/苍蝇模式下拆成字母 span（.fly-
           letter/.fly-spiral）也会跟着变粗。跟飞走动画并行（多动画
           逗号分隔），不覆盖飞走本身的位移/缩放/淡出。 */
        @keyframes fly-thicken {
          0% { font-weight: 300; -webkit-text-stroke-width: 0; }
          50% { font-weight: 700; -webkit-text-stroke-width: 0.04em; }
          100% { font-weight: 900; -webkit-text-stroke-width: 0.08em; }
        }
        .cloud-word.fly-big.flying { animation: fly-swell var(--fdur, 0.65s) ease-out forwards, fly-thicken var(--fdur, 0.65s) ease-out forwards; }
        .cloud-word.fly-big.flying-plane { animation: fly-plane var(--fdur, 0.85s) cubic-bezier(.55,.06,.68,.19) forwards, fly-thicken var(--fdur, 0.85s) ease-out forwards; }
        .cloud-word.fly-big.flying-fly { animation: fly-swell-fly var(--fdur, 1.2s) ease-out forwards, fly-thicken var(--fdur, 1.2s) ease-out forwards; }
        @keyframes fly-swell-fly {
          0% { transform: translate(-50%, -50%) scale(1) rotate(0deg); opacity: 1; }
          20% { transform: translate(-50%, -50%) scale(1.3) rotate(-2deg); opacity: 1; }
          85% { transform: translate(-50%, -50%) scale(1.3) rotate(0deg); opacity: 1; }
          100% { transform: translate(-50%, -50%) scale(1.3) rotate(0deg); opacity: 0; }
        }
        .fly-spiral { display: inline-block; animation: fly-spiral var(--fdur, 1.2s) linear forwards; }
        @keyframes fly-spiral {
          0% { transform: translate(0, 0) rotate(0deg) scale(1); opacity: 1; }
          25% { transform: translate(var(--x25, 0px), var(--y25, 0px)) rotate(calc(var(--srot, 30deg) * 0.25)) scale(1.2); opacity: 1; }
          50% { transform: translate(var(--x50, 0px), var(--y50, 0px)) rotate(calc(var(--srot, 30deg) * 0.5)) scale(1.45); opacity: 1; }
          75% { transform: translate(var(--x75, 0px), var(--y75, 0px)) rotate(calc(var(--srot, 30deg) * 0.75)) scale(1.65); opacity: 1; }
          85% { transform: translate(calc(var(--x75, 0px) * 0.7 + var(--x100, 0px) * 0.3), calc(var(--y75, 0px) * 0.7 + var(--y100, 0px) * 0.3)) rotate(calc(var(--srot, 30deg) * 0.85)) scale(1.85); opacity: 1; }
          100% { transform: translate(var(--x100, 0px), var(--y100, 0px)) rotate(var(--srot, 30deg)) scale(2); opacity: 0; }
        }
        @keyframes cloud-breathe { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.02); } }
        .cloud-pile { animation: cloud-breathe 2.6s ease-in-out infinite; }
        /* 提示条弹出一点（游戏感）：每次换一条新提示就弹一下。 */
        .toast-pop { animation: toast-pop 0.35s cubic-bezier(.34,1.56,.64,1) both; }
        @keyframes toast-pop { 0% { scale: 0.7; opacity: 0; } 60% { scale: 1.08; opacity: 1; } 100% { scale: 1; opacity: 1; } }
      `}</style>

      {/* 悬浮可选项（2026-12-02 用户要求）：平时藏起，鼠标移到顶部
          才浮现，移开收回去、重点还给单词。外层是 48px 高的命中区
          （上 24px 感应条 + 下 24px 空白带，移到顶部附近就浮现，
          免得只有贴着导航才触发；不挡词，最上排选项再往上贴近顶边），
          两排面板绝对定位在感应条下面、悬浮在词团上方；面板是外层
          的子元素，鼠标从感应条滑进面板不触发收回。触屏点一下感应
          条也可以开关。2026-12-03 用户报滚下去后筛选栏被词云盖住点
          不到：以前外层是 absolute、跟着页面滚走了；改成 fixed、
          top 取菜单栏实测高度（--nav-h，Nav.tsx 里写），滚到哪都
          能点到筛选栏。 */}
      <div
        className="fixed inset-x-0 z-40 h-12"
        style={{ top: "var(--nav-h, 84px)" }}
        onMouseEnter={() => setShowChrome(true)}
        onMouseLeave={() => setShowChrome(false)}
      >
        <div className="h-6 w-full" onClick={() => setShowChrome((v) => !v)} aria-hidden="true" />
        <div className={`absolute inset-x-0 top-6 bg-white/75 pb-2 backdrop-blur-sm transition-opacity duration-300 ${showChrome ? "opacity-100" : "pointer-events-none opacity-0"}`}>
        <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
          {WORD_LEVELS.map((lv) => (
            <button
              key={lv}
              // 点等级 = 立刻换一批该等级的词（2026-12-03 浏览器实测：
              // 只点 C2 不换批，要再点“换一批”才换。现在点等级就换
              // 一个新 seed，批立刻重撒）。
              onClick={() => { setLevelFilter(lv); setSeed(Math.floor(Math.random() * 1e9)); }}
              className={`rounded-full border px-3 py-1.5 text-xs ${levelFilter === lv ? "bg-black text-white" : "bg-white"}`}
            >
              {lv === "全部" ? `全部（${pool.length.toLocaleString()}）` : `${lv}（${counts[lv] ?? 0}）`}
            </button>
          ))}
          {/* “有关联单词”开关（2026-12-03 用户要求）：想拉网、建立联系时
              打开它，只出有联系的词，这批里每个词都有相关词在同批，
              点哪个词都出网；关了是正常复习。 */}
          <button
            type="button"
            aria-pressed={onlyRelated}
            onClick={() => setOnlyRelated((v) => !v)}
            className={`rounded-full border px-3 py-1.5 text-xs ${onlyRelated ? "bg-black text-white" : "bg-white"}`}
            title="只出有联系的词：这批里每个词都有相关词在同批，点谁都出网"
          >
            有关联单词（{relatedCount.toLocaleString()}）
          </button>
          <span className="rounded-full bg-white border px-3 py-1">这批 {batchTotal} 个 · 已复习 {reviewed} · 认识 {known.size} · 不认识 {unknown.size}</span>
          <button onClick={() => setSeed(Math.floor(Math.random() * 1e9))} className="rounded-full bg-black text-white px-4 py-1.5 font-bold">换一批 ↻</button>
        </div>
        <div className="mt-2 flex flex-wrap justify-center gap-2 text-sm">
          {(["all", "site", ...EXTERNAL_TIERS.map((t) => t.id)] as SourceId[]).map((id) => (
            <button
              key={id}
              onClick={() => setSource(id)}
              className={`rounded-full border px-3 py-1.5 ${source === id ? "bg-black text-white" : "bg-white"}`}
            >
              {SOURCE_LABEL[id]}（{sourceCounts[id].toLocaleString()}）
            </button>
          ))}
        </div>
        </div>{/* 悬浮可选项面板 */}
      </div>{/* 顶部感应条 + 面板 */}

      {tierLoading ? (
        <p className="mt-6 text-sm text-gray-500">正在加载{SOURCE_LABEL[source]}词表…</p>
      ) : (
        <div ref={areaRef} className="flex items-center justify-center">
          {/* 词团：打开就只有它在屏幕中心，又大又满。点前是叠着的一堆
              （聚拢），点一下向四周放射散开，再点一下又聚回来；每次
              散开和回归的位置都重新随机排、不重复。每个词自带固定的
              随机倾斜角（见按钮上的 rotate），旋转保留。聚拢时整团轻
              轻呼吸，提示可以点；手机端由 useCenterOnOpen(cloudRef)
              滚到正中间。 */}
          <div
            ref={cloudRef}
            className={`relative shrink-0 select-none ${burst ? "" : "cloud-pile"}`}
            style={{ width: cloudW, height: cloudH }}
            role="group"
            aria-label={burst ? "单词云，点一下聚回来" : "单词云，点一下散开"}
            onClick={() => {
              // 卡片或网开着时，点词团空白处先收卡/收网（不聚散）；
              // 都没开时，点一下聚散切换。词按钮自己 stopPropagation，
              // 点词不会走到这里。
              if (selected || netCenter) { closeOverlay(); return; }
              if (!burstRef.current) burstCloud(); else gatherCloud();
            }}
          >
            <div className="absolute inset-0">
              {/* 单词网：线在词下面画，词盖在线上面，线不挡点词。 */}
              {netCenter && netEdges.length > 0 && (
                <svg className="pointer-events-none absolute inset-0 h-full w-full" style={{ zIndex: 44, overflow: "visible" }} viewBox={`0 0 ${cloudW} ${cloudH}`} aria-hidden>
                  {netEdges.map((ed) => {
                    const a = posOf(netCenter);
                    const b = posOf(ed.to);
                    if (!a || !b) return null;
                    const color = ed.kind === "synonym" ? "#C8432B" : ed.kind === "root" ? "#6B8F57" : "#4E8CA8";
                    // 统一风格、权重 6:4:1（2026-12-03 用户要求）：
                    // 单词 6（最显眼）、意思 4、线 1（最淡）。
                    // 线全部 1px 细线：蓝虚线（同前缀）——用户要求
                    // “链接虚线颜色再深一点”，透明度从 0.4 提到 0.65，
                    // 蓝得更实、仍比单词和意思淡；同义词红线、同词根
                    // 绿线也统一成 1px、透明度 0.5（颜色仍区分关系）。
                    const isPrefix = ed.kind === "prefix";
                    return (
                      <line key={ed.to} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={color} strokeWidth={1} strokeDasharray={isPrefix ? "7 4" : undefined} opacity={isPrefix ? 0.65 : 0.5} />
                    );
                  })}
                </svg>
              )}
              {/* 网里每词的意思药丸（2026-12-03 用户要求：就用图上的样式，
                  横着出现在对应单词的虚线上、务必不遮住英文单词）。
                  每个有关联的词：药丸放在它那条虚线的中点、横着放、
                  白底蓝边（图上的样式）、字横着不斜；药丸在两词之间
                  的空隙里，不盖英文单词。主词的药丸没有单条线，放主
                  词正下方、横着。边框和意思同一个蓝色（#4E8CA8），字
                  再小一点、随屏幕自适应；主词的意思加粗蓝，别的词不
                  加粗；英文单词是主角、最大最显眼。 */}
              {netCenter && netEdges.length > 0 && netLabels && (
                <>
                  {netEdges.map((ed) => {
                    const a = posOf(netCenter);
                    const b = posOf(ed.to);
                    if (!a || !b) return null;
                    const label = netLabels[ed.to];
                    if (!label) return null;
                    const mx = (a.x + b.x) / 2;
                    const my = (a.y + b.y) / 2;
                    return (
                      <div
                        key={`label-${ed.to}`}
                        className="pointer-events-none absolute z-45 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border border-[#4E8CA8] bg-white px-2 py-0.5 text-[clamp(10px,1.4vw,12px)] font-normal text-[#4E8CA8] shadow-sm"
                        style={{ left: `${mx}px`, top: `${my}px` }}
                      >
                        {label}
                      </div>
                    );
                  })}
                  {/* 主词的药丸：主词没有单条线，放主词正下方、横着、加粗。 */}
                  {(() => {
                    const c = posOf(netCenter);
                    const label = netLabels[netCenter];
                    if (!c || !label) return null;
                    return (
                      <div
                        className="pointer-events-none absolute z-45 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#4E8CA8] bg-white px-2 py-0.5 text-[clamp(10px,1.4vw,12px)] font-black text-[#4E8CA8] shadow-sm"
                        style={{ left: `${c.x}px`, top: `${c.y + 40}px` }}
                      >
                        {label}
                      </div>
                    );
                  })()}
                </>
              )}
              {batch.map((w) => {
                const fly = flying[w.word];
                const isUnknown = unknown.has(w.word);
                const pp = fly?.mode === "plane" ? planePath(fly.seed) : null;
                // 大词（字号 ≥ 本批最大字号 75%）：飞走时笔画由细变粗
                // （fly-big + fly-thicken，2026-12-03 用户要求）。
                const isBigWord = fly && maxBatchSize > 0 && w.size >= maxBatchSize * 0.75;
                return (
                  <div
                    key={w.word}
                    className={`cloud-word absolute ${fly ? (fly.mode === "plane" ? "flying-plane" : fly.mode === "fly" ? "flying-fly" : "flying") : ""} ${isBigWord ? "fly-big" : ""} ${dragWord === w.word ? "net-dragging" : ""}`}
                    style={{
                      left: `${netPos[w.word]?.x ?? w.x}px`,
                      top: `${netPos[w.word]?.y ?? w.y}px`,
                      transform: "translate(-50%, -50%)",
                      // 网里的词要抬到卡片遮罩（z-40）上面（z-45），不然遮罩盖住
                      // 整个屏幕、手指/鼠标根本碰不到词，也就拖不动——这就是
                      // 2026-12-03 用户说的“还不能拖拽”。线（z-44）在词下面、
                      // 遮罩上面，网看起来还是连着的。网没开时 inNet 全是 false，
                      // 不抬，平时不受影响。卡片本身是 z-50，仍在词上面。
                      // 正在拖的词也抬上去（哪怕它没关系、没进网，也要能拖着走）。
                      zIndex: (inNet(w.word) || dragWord === w.word) ? 45 : undefined,
                      ...(fly
                        ? pp
                          ? ({
                              "--fdur": `${fly.dur}s`,
                              "--pdx1": `${pp.p1x}px`,
                              "--pdy1": `${pp.p1y}px`,
                              "--pdx2": `${pp.p2x}px`,
                              "--pdy2": `${pp.p2y}px`,
                              "--pdx3": `${pp.p3x}px`,
                              "--pdy3": `${pp.p3y}px`,
                              "--pdx4": `${pp.p4x}px`,
                              "--pdy4": `${pp.p4y}px`,
                              "--pdx5": `${pp.fx}px`,
                              "--pdy5": `${pp.fy}px`,
                              "--rdx1": `${pp.r1x}px`,
                              "--rdy1": `${pp.r1y}px`,
                              "--rdx2": `${pp.r2x}px`,
                              "--rdy2": `${pp.r2y}px`,
                              "--rdx3": `${pp.r3x}px`,
                              "--rdy3": `${pp.r3y}px`,
                              "--rdx4": `${pp.r4x}px`,
                              "--rdy4": `${pp.r4y}px`,
                              "--prot0": `${pp.rot0}deg`,
                              "--prot1": `${pp.rot1}deg`,
                              "--prot2": `${pp.rot2}deg`,
                              "--prot3": `${pp.rot3}deg`,
                              "--prot4": `${pp.rot4}deg`,
                              "--prot5": `${pp.rot5}deg`,
                            } as CSSProperties)
                          : ({
                              "--fdur": `${fly.dur}s`,
                              "--fc": LEVEL_COLOR[w.level] ?? "#C8432B",
                            } as CSSProperties)
                        : {}),
                    }}
                  >
                    <button
                      onClick={(e) => { e.stopPropagation(); handleWordClick(w, e); }}
                      onPointerDown={(e) => pressStart(e, w)}
                      onPointerMove={pressMove}
                      onPointerUp={pressEnd}
                      onPointerCancel={pressEnd}
                      className="inline-block cursor-pointer rounded-full px-1.5 py-0.5 font-bold hover:bg-[#F5ECD2] hover:underline"
                      style={{ fontSize: `${w.size}px`, color: LEVEL_COLOR[w.level] ?? "#1f2937", lineHeight: 1.2, transform: `rotate(${(w.tilt * 180) / Math.PI}deg)`, cursor: inNet(w.word) ? "grab" : "pointer", touchAction: "none" }}
                      aria-label={`${w.word}（等级 ${w.level}），单击看意思、双击认识飞走，长按看有没有关联词、拖着走${inNet(w.word) ? "（网里，拖住可以拉扯）" : ""}`}
                    >
                      {fly && fly.mode === "boom"
                        ? letterBurst(w.word, fly.seed).map((L, i) => (
                            <span
                              key={i}
                              className="fly-letter"
                              style={{
                                "--lx": `${L.lx}px`,
                                "--ly": `${L.ly}px`,
                                "--jx": `${L.jx}px`,
                                "--jy": `${L.jy}px`,
                                "--lrot": `${L.lrot}deg`,
                              } as CSSProperties}
                            >
                              {L.ch}
                            </span>
                          ))
                        : fly && fly.mode === "fly"
                          ? letterSpiral(w.word, fly.seed).map((L, i) => (
                              <span
                                key={i}
                                className="fly-spiral"
                                style={{
                                  "--x25": `${L.x25}px`,
                                  "--y25": `${L.y25}px`,
                                  "--x50": `${L.x50}px`,
                                  "--y50": `${L.y50}px`,
                                  "--x75": `${L.x75}px`,
                                  "--y75": `${L.y75}px`,
                                  "--x100": `${L.x100}px`,
                                  "--y100": `${L.y100}px`,
                                  "--srot": `${L.rot}deg`,
                                } as CSSProperties}
                              >
                                {L.ch}
                              </span>
                            ))
                          : (
                            <>
                              {w.word}
                              {isUnknown && <span className="ml-1 align-middle text-[10px] font-black text-[#C8432B]">·待复习</span>}
                            </>
                          )}
                    </button>
                    {/* 网里每词的意思药丸（2026-12-03 用户要求：就用图上
                        的样式，横着出现在对应单词的虚线上、务必不遮住
                        英文单词）：主词：词缀 +（关系）+ 词性意思；
                        其他词：词缀 + 词性意思。没有的项不写、不现编。
                        位置：每个有关联的词，药丸放在它那条虚线的中点、
                        横着放（不斜）、白底蓝边（图上的样式），在两词
                        之间的空隙里、不盖英文单词；主词的药丸放主词正
                        下方、横着。药丸字随屏幕自适应（clamp 10–12px，
                        比 13px 再小一点）。边框和意思同一个蓝色，主词
                        意思加粗蓝，别的词不加粗；英文单词是主角。 */}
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

      {/* “复习完了”横幅：照常显示，不跟着藏。 */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex flex-col items-center gap-2 px-3 pb-2">
        {done && (
          <div className="pointer-events-auto rounded border-2 border-[#9A7414] bg-[#F5ECD2] p-4 text-center">
            <p className="font-bold">这批复习完了 🎉 认识 {known.size}/{batchTotal} 个</p>
            <p className="mt-1 text-sm text-gray-600">不认识的已经进了艾宾浩斯复习，明天再见。想继续就换一批新的。</p>
            <button onClick={() => setSeed(Math.floor(Math.random() * 1e9))} className="mt-3 rounded-full bg-black text-white px-4 py-2 text-sm font-bold">换一批新的 ↻</button>
          </div>
        )}
      </div>

      {/* 底部小字说明（2026-12-02 用户要求）：和上面两排可选项一样
          悬浮隐藏——平时藏起，鼠标移到最底部才浮现，移开收回去、
          重点还给单词。外层是 48px 高的命中区（下 24px 感应条 +
          上 24px 空白带，移到最底部附近就浮现；不挡词），说明面
          板绝对定位在感应条上面；触屏点一下感应条也可以开关。
          复习完了时不显示说明，只留横幅。 */}
      {!done && (
        <div
          className="absolute inset-x-0 bottom-0 z-30 flex h-12 flex-col justify-end"
          onMouseEnter={() => setShowNote(true)}
          onMouseLeave={() => setShowNote(false)}
        >
          <div className={`absolute inset-x-0 bottom-6 flex justify-center px-3 transition-opacity duration-300 ${showNote ? "opacity-100" : "pointer-events-none opacity-0"}`}>
            <p className="w-fit max-w-full rounded-full bg-white/70 px-3 py-1 text-center text-xs text-gray-500">
              {source === "all"
                ? `全部来源：本站 748 词 + 初中、高中、四级、六级、雅思、外贸电商 6 档，去重后共 ${sourceCounts[source].toLocaleString()} 个词；上面每个等级的数字就是全站该等级的词数（比如 C2 共 1,310 个）。每批以所选等级为主（约六成）、再混入约四成其他等级的词，云才是五颜六色的。`
                : source === "site"
                ? `本网站出现的单词：站内已核实等级的 ${sitePool.length} 个词，复习的就是本站学过、出现过的词，针对性复习。`
                : source === "trade"
                  ? `外贸电商词表：选词来自 say1s 跨境英语常用词（300 词）与 learnenglish.com 国际贸易词汇，只取单字词，共 ${sourceCounts[source].toLocaleString()} 词；释义为跨境电商语境下的意思，音标与词频来自 ECDICT 开源英汉词典（MIT），等级按词频对照估计，仅用于筛选；缩写词（如 FBA、ASIN）与未收录词无音标、等级按 C2 估计。`
                  : `${SOURCE_LABEL[source]}词表：ECDICT 开源英汉词典（MIT）按 ${source} 考试标签筛选，共 ${sourceCounts[source].toLocaleString()} 词；标签是“考纲相关词”，不是官方考试大纲原文。等级按词频对照估计，仅用于筛选。`}
            </p>
          </div>
          <div className="h-6 w-full" onClick={() => setShowNote((v) => !v)} aria-hidden="true" />
        </div>
      )}

      {/* 提示行：浮在底部中央，不占布局（原来在上方占一行，会把顶部撑成三排）。
          小黑框手机端再小一点（2026-12-03 用户）：手机上 text-xs + px-3 py-1，
          桌面 sm 起 text-sm + px-4 py-2；宽度自适应内容（圆角药丸，max-w 92vw）。 */}
      {msg && (
        <div key={msg} onClick={() => setMsg("")} className="toast-pop pointer-events-auto fixed bottom-4 left-1/2 z-30 max-w-[92vw] -translate-x-1/2 cursor-pointer rounded-full bg-black/85 px-3 py-1 text-center text-xs text-white shadow-lg sm:px-4 sm:py-2 sm:text-sm">
          {msg}
        </div>
      )}

      {/* 点词后的小游戏卡片：单击 = 不认识，卡片贴着词弹出来、意思
          直接显示；双击 = 认识，词直接乱飞走、不经过这张卡。
          遮罩在卡片或网任一开着时都出现（2026-12-03）：只开网时点空白
          也能收网，不然没卡片就没遮罩、空白点不到。 */}
      {(selected || netCenter) && (
        <>
          <div className="fixed inset-0 z-40 bg-black/20" onClick={closeOverlay} aria-hidden="true" />
          {selected && (
          <div
            className="fixed z-50 max-h-[80vh] w-fit min-w-[min(280px,92vw)] max-w-[min(92vw,420px)] cursor-grab overflow-y-auto rounded-2xl border bg-white p-5 shadow-2xl"
            style={{ left: cardPos?.left ?? "50%", top: cardPos?.top ?? "50%", transform: cardPos ? `translateX(${cardPos.x}) translate(${quickDrag.offset.x}px, ${quickDrag.offset.y}px)` : `translateX(-50%) translate(${quickDrag.offset.x}px, ${quickDrag.offset.y}px)`, touchAction: "pan-y" }}
            role="dialog"
            aria-label={`复习：${selected.w.word}`}
            onPointerDown={quickDrag.onPointerDown}
            onPointerMove={quickDrag.onPointerMove}
            onPointerUp={quickDrag.onPointerUp}
            onPointerCancel={quickDrag.onPointerCancel}
            onClickCapture={quickDrag.onClickCapture}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black tracking-[0.14em] text-gray-500">不认识 · 看意思</span>
              <button onClick={closeOverlay} className="rounded-full border px-3 py-1 text-xs font-bold" aria-label="关闭">收起 ✕</button>
            </div>
            {/* 卡片顶行（用户 2026-12-03 定稿，和完整卡同一排版）：
                单词 + 音标 + 读音 + 等级色块 + 词性，一行；
                第二排只剩中文意思，加粗变红，不用括号。 */}
            <div className="mt-2 flex items-center gap-2 flex-wrap">
              <span className="text-2xl font-bold">{selected.w.word}</span>
              {(() => {
                const ph = selected.w.ph ?? selected.resolved.phonetic;
                return ph ? (
                  <span className="text-gray-500">{slashPhonetic(ph)}</span>
                ) : (
                  <span className="text-xs text-gray-500">音标待核对</span>
                );
              })()}
              <SpeakButton text={selected.w.word} label="🔊 读音" wordKey={selected.w.word} />
              {selected.w.level && LEVEL_COLOR[selected.w.level] && (
                <span className="rounded-full px-2 py-0.5 text-[11px] font-black text-white" style={{ backgroundColor: LEVEL_COLOR[selected.w.level] }}>{selected.w.level}</span>
              )}
              {(() => {
                const pos = selected.resolved.pos ?? (selected.w.zh ? parseTierZh(selected.w.zh).pos : "");
                return pos ? <span className="text-gray-500">{pos}</span> : null;
              })()}
            </div>
            {cardSpeak?.isRecording && cardSpeak.entry && (
              <p className="mt-1 text-xs text-gray-500">
                真人录音：{cardSpeak.entry.author}（{cardSpeak.entry.license}）·{" "}
                <a href={cardSpeak.entry.source} target="_blank" rel="noreferrer" className="underline">来源</a>
              </p>
            )}
            <div className="mt-3 text-sm space-y-1">
              {(() => {
                // 意思只剩中文，加粗变红，不用括号（用户 2026-12-03 定稿）。
                // 词性已挪到顶行；站内释义优先，词表 zh 自带“n. …”前缀时
                // 只去掉前缀、意思全文保留（不只取第一义）。
                const raw = selected.resolved.zh
                  ? selected.resolved.zh
                  : (selected.w.zh ? selected.w.zh.replace(/^[a-zA-Z]+\.\s*/, "") : "");
                const meaning = raw ? stripOuterParens(raw) : "";
                return meaning ? (
                  <p className="text-base"><span className="font-bold text-[#C8432B]">{meaning}</span></p>
                ) : (
                  <p className="text-gray-500">暂无释义——这个词不在已提取的释义表里，没有现编意思。</p>
                );
              })()}
              {selected.resolved.f && <p className="text-gray-600">{selected.resolved.f}</p>}
              {selected.resolved.colloc && selected.resolved.colloc.length > 0 && <p className="text-gray-600">搭配：{selected.resolved.colloc.join("；")}</p>}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button onClick={() => markUnknown(selected.w.word)} className="rounded-full bg-[#C8432B] text-white px-3 py-1.5 text-xs font-bold">不认识，加入单词卡</button>
              <button
                onClick={(e) => { const el = e.currentTarget; closeOverlay(); setTimeout(() => handleSelect(selected.w.word, wordAnchor ?? el, { zh: selected.w.zh, phonetic: selected.w.ph ? `/${selected.w.ph}/` : undefined }), 0); }}
                className="rounded-full border px-4 py-2 text-sm font-bold bg-white"
              >
                看完整单词卡 →
              </button>
            </div>
            <button onClick={() => markKnown(selected.w.word, selected.w.level)} className="mt-3 text-xs text-gray-500 underline">点错了？其实认识 → 飞走</button>
          </div>
          )}
        </>
      )}

      {/* 站内现成的单词卡（完整卡 / 极简提示，按等级分流），由“看完整单词卡”打开 */}
      <WordCardSheet active={activeWord} anchor={anchor} onClose={() => handleSelect(null)} />
      <MinimalWordTip tip={minimalTip} anchor={anchor} onClose={() => handleSelect(null)} />
    </div>
  );
}
