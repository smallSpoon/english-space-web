"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, Fragment, type ReactNode } from "react";
import { PRON_SOUNDS, PRON_LAYERS, PHONICS_STAGES, TONGUE_PRESETS, WORD_IPA, PRON_STAGES, SOCRATIC, LESSON_LINKS, COMMON_GLOSS } from "../../lib/content";
import MouthDiagram from "../../components/MouthDiagram";
import { speakPhoneme, speakWord } from "../../lib/speak";
import { PHONEME_AUDIO } from "../../lib/content/phoneme-audio";
import { HiddenDetails, TappableText } from "../../components/reader";
import LessonList from "../../components/LessonList";
import FeynmanBox from "../../components/FeynmanBox";

const KIND_ORDER = ["单元音", "双元音", "辅音"];

/** 自然拼读卡片里的 /…/：先从 show 里取，没有再从 note 里取（都是已提取的原文标注）。 */
function phonicsIpa(it: any): string | null {
  const m = String(it.show ?? "").match(/\/([^/]+)\//) ?? String(it.note ?? "").match(/\/([^/]+)\//);
  return m ? m[1] : null;
}
/** 例词的意思：只用已提取数据——COMMON_GLOSS（139 词），其次 note 里跟在例词后面的中文（如 "apple 苹果"）；都没有就如实写暂无释义。 */
function exampleMeaning(it: any): string | null {
  const w = String(it.speak ?? "").toLowerCase().split(" ")[0];
  const g = (COMMON_GLOSS as Record<string, any>)[w];
  if (g?.zh) return g.zh;
  const rest = String(it.note ?? "").replace(new RegExp(`^${w}\\s*`, "i"), "").trim();
  return /[\u4e00-\u9fa5]/.test(rest) ? rest : null;
}

/** 拼读卡片注文里“例词 + 中文”的拆分：只有注文以例词（speak）开头时才拆
    （如阶段 1 的 "apple 苹果" → 词 apple + 中文 苹果），其余阶段注文是规则说明
    （"-at 家族"、"sh=/ʃ/"、"ba-na-na，三拍"），不以例词开头，不拆、不硬编。 */
function noteWordSplit(it: any): { word: string; rest: string } | null {
  const speak = String(it.speak ?? "").trim();
  const note = String(it.note ?? "").trim();
  if (!speak || !note.toLowerCase().startsWith(speak.toLowerCase())) return null;
  const rest = note.slice(speak.length).trim();
  return rest ? { word: speak, rest } : null;
}

/** 气流字段 → 中文（沿用本站已有映射：burst 塞音、friction 擦音、nasal 鼻音、approx 近音）。 */
const AIRFLOW_CN: Record<string, string> = { burst: "塞音", friction: "擦音", nasal: "鼻音", approx: "近音", vowel: "元音" };
/** 5 组的短名（按原有 5 层，不改分组本身）。 */
const GROUP_SHORT = ["前元音", "后元音与中央元音", "双元音", "辅音 · 清浊对", "辅音 · 塞擦/鼻音/近音"];

/** 一步一步展开的折叠入口：一次只展开一步，收起回到干净状态。内容一处不删。 */
function Step({ open, onToggle, title, sub, children }: { open: boolean; onToggle: () => void; title: string; sub: string; children: ReactNode }) {
  return (
    <section className="mt-3">
      <button onClick={onToggle} aria-expanded={open} className="pron-step-btn w-full rounded border bg-white px-4 py-3 lg:py-2 text-left hover:bg-[#F7F3EB]">
        <span className="flex items-center gap-2 flex-wrap">
          <span className="pron-step-title font-bold">{title}</span>
          <span className="text-xs text-gray-500">{sub}</span>
          <span className="ml-auto text-xs text-gray-500">{open ? "收起 ↑" : "展开 ↓"}</span>
        </span>
      </button>
      {open && <div className="mt-2">{children}</div>}
    </section>
  );
}

export default function PronunciationPage() {
  // 弹层模式：初始界面就是 48 音标网格（一行 6 个），点任意卡片才弹出
  // 口腔图 + 相关单词；关掉回到干净网格。口腔图绝不默认铺在页面上。
  const [selected, setSelected] = useState<string | null>(null);
  const [speakNote, setSpeakNote] = useState("");
  const [ipaQuery, setIpaQuery] = useState("");
  const [phonicsOpen, setPhonicsOpen] = useState<string | null>(PHONICS_STAGES[0]?.id ?? null);
  // 自然拼读第 1 阶段默认打开，其余阶段一次只展开一个；讲法是阶段里的第二层折叠。
  const [phLessonOpen, setPhLessonOpen] = useState<string | null>(null);
  // 自然拼读：点中的卡片（阶段 + 序号）与本次读了什么的说明。
  const [phSelected, setPhSelected] = useState<{ stage: string; idx: number } | null>(null);
  const [phPlayNote, setPhPlayNote] = useState("");
  // 弹层不自动关闭（2026-12-02 用户定：要留时间看清口腔图示部位；读完
  // 也不关，弹层一直开着慢慢看。关法：点弹层任意地方、点遮罩、点右上
  // 角收起、按 Esc——都在下面，全部保留）。
  // 分组规则（用户 2026-12-03 11:01、11:03、11:14 定；2026-12-03 11:43
  // 用户确认“直接覆盖重写”——下面是干净重写后的一套机制，旧补丁全删）：
  // 打开就是 48 张放一起、不分组；手指划过卡片 / 鼠标悬停就分组
  // （划过的那一组高亮、其余组变淡），手指离开 / 鼠标移开恢复放一起；
  // 点一张卡片是分组停留状态——弹出口腔图时分组一直显示；
  // 关掉口腔图就恢复回放一起（手机上一定恢复，见下面的关闭 effect）。
  // 状态只有两份：hoverOn（指针/手指在不在网格上）、hoverGroup（指针正
  // 在哪一组）。弹层开着时的高亮组不另存状态，直接从 selected 的音标
  // 算出来（钉住的组 = 点开卡片的组），免得两份状态打架。
  // 两个实测过的坑（2026-12-03 诊断）：①表头一插进来网格变长，内部
  // 滚动容器会把首组标题卷到可视区上面约 13px，scrollIntoView 滚不动
  // （滚的是“最近”的祖先、还会被滚动锚定顶回去），所以分组出现时直接
  // 改容器的 scrollTop，只滚到刚好看见第一组表头；②表头插入让整排卡
  // 往下挪，浏览器会给静止的指针补发一次 pointermove——坐标和上一次
  // 一模一样，那不是用户在动，必须忽略，否则高亮会跳到静止光标下的
  // 另一张卡上（高亮只跟真正移动的指针走）。
  const [hoverGroup, setHoverGroup] = useState<string | null>(null);
  const [hoverOn, setHoverOn] = useState(false);
  // 上一次指针的真实坐标：用来认出布局位移时浏览器补发的 pointermove
  // （坐标不变），把它拦掉。
  const lastPointer = useRef<{ x: number; y: number } | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const [isTouch, setIsTouch] = useState(false);
  // 一步一步展开：一次只展开一步（null = 全部收起，回到干净状态）。
  const [openStep, setOpenStep] = useState<string | null>("quick");
  // 页首本质块默认收起，点大标题旁的展开才显示，再点收起。
  const [essenceOpen, setEssenceOpen] = useState(false);
  // 侧边切换：三条入口只显示一条，其余收起、不混在一起。
  // 选中状态写进地址栏 hash（#ipa / #phonics / #aux）：刷新、返回/前进都停在
  // 当前选中的入口，不回到默认；点切换用 pushState，浏览器后退能回到上一条。
  const [view, setView] = useState<"ipa" | "phonics" | "aux">("ipa");
  const mainRef = useRef<HTMLDivElement | null>(null);
  // 右侧内容区的内部滚动容器：切换入口时回到顶部，不停在上一条的中间。
  const rightRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const fromHash = () => (window.location.hash === "#phonics" ? "phonics" as const : window.location.hash === "#aux" ? "aux" as const : "ipa" as const);
    setView(fromHash());
    const onPop = () => setView(fromHash());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  const switchView = (v: "ipa" | "phonics" | "aux") => {
    if (v === view) return;
    setView(v);
    window.history.pushState(null, "", `#${v}`);
    // 切换后只把右侧内部滚动回到顶部，新模块从头开始看。
    // 不要再对整个容器 scrollIntoView：那会把页面滚到容器顶部贴住视口
    // 上沿，和吸顶 top 抢位置，是左侧栏顶到菜单栏、盖住导航字的另一
    // 个来源；容器本身吸在菜单栏下方不动，页面不跳。
    rightRef.current?.scrollTo({ top: 0 });
  };
  const toggleStep = (k: string) => setOpenStep(openStep === k ? null : k);

  // 每组的短名 + 个数 + 细分（细分只按每音标自身的气流字段统计，不现编）。
  const groupMeta = useMemo(
    () =>
      PRON_LAYERS.map((layer: any, i: number) => {
        const counts: Record<string, number> = {};
        (layer.ids as string[]).forEach((id: string) => {
          const s = PRON_SOUNDS.find((x: any) => x.id === id);
          if (s?.airflow) counts[s.airflow] = (counts[s.airflow] ?? 0) + 1;
        });
        const sub = Object.entries(counts)
          .filter(([k]) => k !== "vowel")
          .map(([k, v]) => `${AIRFLOW_CN[k] ?? k} ${v}`)
          .join(" · ");
        return { id: layer.name, short: GROUP_SHORT[i] ?? layer.name, count: layer.ids.length, sub };
      }),
    []
  );
  // 分组出现两种时候：指针/手指正划过网格（hoverOn，桌面手机都一样），
  // 或任意一张音标卡片的口腔图正开着（点卡片是分组停留状态）。
  // 打开时两者都假，48 张连续排在一起。
  const showGroups = hoverOn || selected !== null;
  // 高亮的那一组：弹层开着时是点开卡片的组（从 selected 直接算，不另存），
  // 划过时是划过的组；两者都没有时是 null（没有组高亮、都不变淡）。
  const activeGroup = selected
    ? PRON_LAYERS.find((l: any) => (l.ids as string[]).includes(selected))?.name ?? null
    : hoverGroup;
  // 分组刚出现时，若网格顶部被顶出可视区（表头插入后网格变长），直接把
  // 内部滚动容器往上滚到刚好看见第一组表头；已经看得见就不动。
  // 只在悬停分组时做，弹层开着时不滚（弹层盖住了网格，滚了也看不见）。
  // 用 useLayoutEffect：布局刚改完、还没画出来就滚好，用户看不到先被
  // 顶出去、再滚回来的闪一下。
  // 注意两点（2026-12-03：上一版直接改 scrollTop 仍被顶回去）：
  // ①滚动容器直接用 rightRef（就是 .pron-right），不靠祖先树去猜——
  //   树里别的元素也可能被认成“能滚动的”，滚错地方等于没滚；
  // ②浏览器自带的滚动锚定会在表头插进来后、自动把容器 scrollTop 往上
  //   顶（为了稳住眼前那几张卡），会把我们刚滚好的位置顶回去，所以
  //   globals.css 里给 .pron-right 加了 overflow-anchor: none，让
  //   容器的滚动只听我们的，不让浏览器事后改。
  useLayoutEffect(() => {
    if (!showGroups || selected) return;
    const grid = gridRef.current;
    const scroller = rightRef.current;
    if (!grid || !scroller) return;
    const gap = scroller.getBoundingClientRect().top - grid.getBoundingClientRect().top;
    if (gap > 0) scroller.scrollTop -= gap; // 网格顶部被顶出去 gap 像素，往上滚 gap 像素刚好露出来
  }, [showGroups, selected]);
  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia?.("(hover: none)").matches) setIsTouch(true);
  }, []);

  // 点自然拼读卡片：有单音近似读法就读组合音本身（/…/），没有（如 /kw/、/ks/
  // 是两个音拼成）就直接读例词，并如实说明——不硬编一个单音读法。
  // 弹层打开后不自动关，慢慢看；点任意处 / 收起 / Esc 关。
  const onPhonicsCard = (st: any, idx: number, it: any) => {
    const ipa = phonicsIpa(it);
    let played = "";
    if (ipa) {
      const r = speakPhoneme(ipa);
      if (r.ok) played = `正在读组合音 /${ipa}/ 本身（浏览器语音近似）。`;
    }
    if (!played) {
      // 例词是单个词：有真人录音播录音，没有才用浏览器语音，并如实说明。
      const r = speakWord(it.speak);
      played = ipa
        ? `/${ipa}/ 由两个音拼成，浏览器语音没有它的单音近似读法，这次直接读例词 ${it.speak}${r.isRecording ? "（真人录音）。" : "（合成语音 · 暂无真人录音）。"}`
        : `这次读的是例词 ${it.speak}${r.isRecording ? "（真人录音）。" : "（合成语音 · 暂无真人录音）。"}`;
    }
    setPhSelected({ stage: st.id, idx });
    setPhPlayNote(played);
  };

  // 点详情里的例词：读的是例词本身（不是组合音），状态文字必须跟着
  // 改——之前点例词 apple 后仍显示“正在读组合音 /æ/ 本身”。
  const onExampleWord = (word: string) => {
    // 例词是单个词：有真人录音播录音，没有才用浏览器语音，并如实说明。
    const r = speakWord(word);
    setPhPlayNote(String(word).includes(" ") ? `正在读整句：${word}` : `正在读例词 ${word}${r.isRecording ? "（真人录音）。" : "（合成语音 · 暂无真人录音）。"}`);
  };

  const onSpeakSymbol = (id: string) => {
    const r = speakPhoneme(id);
    setSpeakNote(r.note);
  };

  // 点卡片：先读该音标本身，再弹出它的口腔图 + 相关单词。
  // 弹层打开后不自动关，慢慢看口腔图；点任意处 / 收起 / Esc 关。
  // 点卡片才分组：弹层开着时高亮组就是这张卡片的组（activeGroup 从
  // selected 直接算），不用另存。
  const openSound = (id: string) => {
    onSpeakSymbol(id);
    setSelected(id);
  };
  const selectedSound = selected ? PRON_SOUNDS.find((x: any) => x.id === selected) : null;

  // 关掉口腔图就恢复回放一起：弹层关掉时把高亮组、钉住的组都清掉；手机
  // 上还要把 hoverOn 也清掉（手指早已离开，iOS 未必补发 mouseleave，
  // 不清就会一直分组），selected 一空 showGroups 即为假，网格恢复 48 张
  // 连续排。桌面不清理 hoverOn：鼠标还悬停在网格上时仍按悬停显示。
  useEffect(() => { if (!selected) { setHoverGroup(null); if (isTouch) setHoverOn(false); } }, [selected, isTouch]);

  // Esc 关弹层（48 音标弹层、自然拼读弹层共用）。
  useEffect(() => {
    if (!selected && !phSelected) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setSelected(null); setPhSelected(null); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, phSelected]);

  // 弹层打开时锁住背景滚动：弹层固定在视口中央，关掉后恢复，
  // 页面停在原来的网格位置，不用重新找。
  useEffect(() => {
    if (!selected && !phSelected) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [selected, phSelected]);

  // 自然拼读弹层里用到的当前阶段 / 当前卡片（弹层关掉后为 null）。
  const phSelectedStage = phSelected ? PHONICS_STAGES.find((x: any) => x.id === phSelected.stage) : null;
  const phSelectedItem = phSelectedStage && phSelected ? (phSelectedStage.items ?? [])[phSelected.idx] : null;
  const phSelectedStageIdx = phSelectedStage ? PHONICS_STAGES.findIndex((x: any) => x.id === phSelectedStage.id) : -1;

  const ipaResults = useMemo(() => {
    const q = ipaQuery.trim().toLowerCase();
    const entries = Object.entries(WORD_IPA);
    if (!q) return entries.slice(0, 20);
    return entries.filter(([w, v]: [string, any]) => w.toLowerCase().includes(q) || String(v[0] ?? "").includes(q)).slice(0, 50);
  }, [ipaQuery]);

  return (
    // 高度（2026-12-02 实测修正）：上一轮 lg:h-[calc(100dvh-16rem)] 扣多了。
    // 实测（1280x800 / 1440x900 / 1920x1080 / 2560x1440 四档一致）：
    // 页眉 84px + 主区上下 py-6 共 48px + 页脚 64px = 实际只占 196px，
    // 16rem（256px）多扣了 60px——页脚下方空出 59px 大白，右侧却不够高、
    // 只能内部滚动。现在扣真实值 197px（含主区与页眉之间 1px），容器占满
    // 屏幕剩下的高度，页脚正好贴住视口底边、下面不再有空。页面本身和右侧
    // 默认态都不再滚动：右侧内容靠压紧网格一屏放下；45vh 底部留白（只为
    // 滚动吸附服务）随之去掉。点开展示本质 / 讲法 / 辅助折叠、内容超出时，
    // 右侧仍可内部滚动（不是截死）。
    // 2026-12-03 再修正：197px 里页眉按 84px 硬扣，但页眉实际高度随屏
    // 幕/字体变（桌面 1919×998 量到 84px、Mac 窗口量到 107px），硬扣
    // 84px 会让容器或高或矮、页首与页脚两头错位（用户 12:51 截图：本
    // 质块下方与页脚下方各空出一大块）。改成跟实测 --nav-h（Nav 量
    // header 高度写进来的，见 components/Nav.tsx），其余 113px 不变
    // （主区上下 py-6 共 48px + 页脚 64px + 1px）；JS 未跑起来之前
    // --nav-h 回落到 84px，和原来一样。
    // 宽度（同日用户要求：左侧三个按钮再往左，给右侧腾空间）：.pron-page
    // 在 globals.css 里放宽到 100vw−48px、左缘贴到离视口 24px（见该处注释），
    // 左侧栏随之贴左，右侧网格占满腾出来的宽度；导航栏和其他页面不动。
    // 手机（<lg）不走这套：自然流式滚动、分组标题默认显示，原样不动。
    <div className="pron-page flex flex-col lg:overflow-hidden lg:h-[calc(100dvh-var(--nav-h,84px)-113px)]">
      {/* 页首大标题：和其他页面同一格式（语法篇 / 写作篇等都是
          <h1 className="text-3xl font-bold">），不要空着。
          大标题在金框外面，金框里不再另起一行小标题，避免重复。
          位置（2026-12-02 用户要求：页首标题和说明移到绿色框内、
          放在左侧）：桌面端整块右移、与右侧网格左对齐——
          lg:ml-[184px] = 左侧栏 160px + 间距 24px，标题在左、
          “展开 ↓”仍在右；手机端（2026-12-03 用户要求）：标题、
          “展开 ↓”按钮和下面“发音的三个层次”一行都删掉，只留间距，
          本质两段在手机上保持折叠、不可展开。 */}
      <div className="hidden lg:flex shrink-0 items-center gap-3 flex-wrap lg:ml-[184px]">
        <h1 className="pron-title text-3xl lg:text-2xl xl:text-xl font-bold">发音篇：本质逻辑</h1>
        <button
          onClick={() => setEssenceOpen(!essenceOpen)}
          aria-expanded={essenceOpen}
          className="ml-auto min-h-[44px] lg:min-h-0 rounded-full border px-3 py-1 text-xs bg-white"
        >
          {essenceOpen ? "收起 ↑" : "展开 ↓"}
        </button>
      </div>
      {/* 大标题后接着显示的一行：桌面端一直显示、不折叠；手机端（2026-12-03 用户要求）整行删掉，只留间距；两段本质文字仍在下面默认折叠。 */}
      <p className="pron-intro hidden lg:block mt-2 lg:mt-1 shrink-0 text-sm lg:text-xs leading-relaxed lg:ml-[184px]">发音的三个层次：音（音标与拼读决定单个词）、重音（决定词的骨架）、节奏（连读与弱读决定整句话）。</p>
      {/* 先讲本质放在大标题下面、页面最前面，再进三条入口。
          默认收起：点大标题旁的“展开 ↓”才显示，再点“收起 ↑”收回；
          大标题始终留在外面，不跟着藏。内容一字不改，样式原样。 */}
      {essenceOpen && (
      <div className="mt-4 shrink-0 rounded border-2 border-[#9A7414] bg-[#F5ECD2] p-4 lg:ml-[184px]">
          <p className="text-sm leading-relaxed">
            发音篇的本质：语言先是声音，后是文字。发音连着两头：往下连单词篇——认人先听清名字，声音认错词就认错；往上连听说——句子在声音里也有主干，就是重读词，和一词一谓在文字里找谓语是同一种抓骨架的本事。先从下面的系统模块从 0 到 1 建好声音系统（音标线 + 拼读线），再走后面的重音与句子层路线图。
          </p>
          <p className="mt-2 text-sm leading-relaxed text-gray-700">
            第四篇 · 发音：先有系统，再谈口音。发音不是天赋，是三个层次的系统：音（音标与拼读决定单个词）、重音（决定词的骨架）、节奏（连读与弱读决定整句话）。哪一层出问题，听感就坏在哪一层——先定位，再练。
          </p>
        </div>
      )}

      {/* 48 音标网格：悬浮前是干净的一个网格；悬停时 48 个音同时分成 5 组，
          每组有组名、组内音标在一起、组与组之间有分界，悬停的那组高亮、
          其余组变淡但仍看得见；移开鼠标恢复干净网格。分组开关按钮已去掉，
          分组只靠悬停显示。点卡片读该音标本身并弹出口腔图。 */}
      {/* 侧边切换：桌面在左侧、手机在顶部；三个入口点一下切换，
          只显示选中的那一个，其余收起。辅助资料也是左侧入口之一，
          不再放在两条主线下面、滑到底才看得到。 */}
      {/* 左右两栏：不再吸顶——根元素定高且不产生页面滚动，容器顶
          永远在页首下面不动，sticky 已无用、去掉。容器 flex-1
          min-h-0 占满根元素剩下的高度，本质展开时它自动变矮。
          左右顶部对齐：容器统一 pt-2，侧栏和右侧不再各自留上边距，
          首个按钮顶和首张卡片顶同一高度。层级：导航 z-40 且不透
          明底色，容器不盖导航字。 */}
      <div className="mt-4 lg:mt-2 xl:mt-1 lg:flex-1 lg:min-h-0 flex flex-col lg:flex-row lg:gap-6 lg:items-stretch pt-2 lg:pt-0" ref={mainRef}>
        {/* 侧栏回到文档流里、紧贴内容左侧：≥1440px 时整页收成 920px
            居中块（见 globals.css 的 .pron-page），侧栏不再 fixed 贴
            左边缘，占位块已删。 */}
        {/* 侧栏按钮组垂直居中（2026-12-02 用户要求：按钮本身不变，只是往下挪
            到绿框正中间；位置由右侧版面/浏览器高度决定，行容器 items-stretch
            已让侧栏和右侧等高，这里只把按钮组在侧栏里上下居中）。 */}
        <aside className="mb-4 shrink-0 bg-[#F7F3EB]/95 lg:mb-0 lg:w-40 lg:shrink-0 lg:bg-transparent lg:flex lg:flex-col lg:justify-center" aria-label="发音篇切换">
          <div className="flex gap-2 lg:flex-col">
            <button
              onClick={() => switchView("ipa")}
              aria-pressed={view === "ipa"}
              className={`pron-side-btn min-h-[44px] lg:min-h-0 flex-1 rounded-full px-4 py-2 text-sm font-bold ${view === "ipa" ? "bg-[var(--accent)] text-white" : "border border-[var(--border)]"}`}
            >
              国际音标
            </button>
            <button
              onClick={() => switchView("phonics")}
              aria-pressed={view === "phonics"}
              className={`pron-side-btn min-h-[44px] lg:min-h-0 flex-1 rounded-full px-4 py-2 text-sm font-bold ${view === "phonics" ? "bg-[var(--accent)] text-white" : "border border-[var(--border)]"}`}
            >
              自然拼读
            </button>
            <button
              onClick={() => switchView("aux")}
              aria-pressed={view === "aux"}
              className={`pron-side-btn min-h-[44px] lg:min-h-0 flex-1 rounded-full px-4 py-2 text-sm font-bold ${view === "aux" ? "bg-[var(--accent)] text-white" : "border border-[var(--border)]"}`}
            >
              辅助资料
            </button>
          </div>
        </aside>
        {/* 右侧模块：默认一屏放下、没有滚动条；点开展示本质 / 讲法 /
            辅助折叠、内容超出时仍可内部滚动（不是截死）。 */}
        {/* 右侧内容垂直居中（2026-12-02 用户要求：右侧也自适应屏幕中间，
            和左侧按钮一样落在屏幕正中间）：三节各加 lg:my-auto——内容比
            右区短时上下均分居中，比右区长时边距自动为 0、顶头正常滚动。 */}
        <div className="pron-right min-w-0 lg:flex-1 lg:min-h-0 lg:overflow-y-auto lg:flex lg:flex-col pr-1 lg:[scroll-snap-type:y_proximity] lg:[scroll-padding-top:8px]" ref={rightRef}>
      {/* 第一主线：48 个国际音标——独立分区，只放音标网格本身。
          分组讲解、路线图、其余音标、455 词不在本区，都收进辅助资料入口。 */}
      {view === "ipa" && (
      <section aria-label="第一主线：48 个国际音标" className="ipa-section lg:my-auto">
      {/* 一个统一网格：没分组时 48 张卡连续排（每行 6 个），不按 5 层拆成
          5 个小网格；分组时每组前面出现一行整宽组名（col-span-full），组名
          就是分界，卡片本身不重新挂载，焦点不会丢。高亮组正常显示、其余组
          变淡但都看得见。分组在两种时候出现：手指划过 / 鼠标悬停在网格上，
          或点开了一张卡片的口腔图（分组停留）；手指离开 / 鼠标移开、或关掉
          口腔图，就恢复干净网格。 */}
      {/* 桌面自适应放大（2026-12-02）：网格行 minmax(0,1fr) 均分撑满右区
          高度，卡片字号/内边距跟 100vh 走（见 globals.css 的 .pron-page
          变量）；超宽屏减列（1920 起 10 列、2400 起 8 列）。默认 4 行卡
          （无表头时连续排）；悬停分组时每层前出现整宽表头，网格改固定行高、
          卡片不缩水，只在悬停时产生内滚。内容、颜色一处不动。 */}
      <div
        ref={gridRef}
        className={`ipa-grid grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-8 xl:grid-cols-[repeat(14,minmax(0,1fr))] gap-3 xl:gap-2${showGroups ? " ipa-grouped" : ""}`}
        onMouseEnter={() => { lastPointer.current = null; setHoverOn(true); }}
        onMouseLeave={() => { lastPointer.current = null; setHoverOn(false); setHoverGroup(null); }}
        onPointerMove={(e) => {
          // 高亮只跟真正移动的指针走：表头一插进来、整排卡往下挪，浏览器
          // 会给静止的指针补发一次 pointermove，坐标和上一次一模一样——
          // 那不是用户在动，拦掉它，否则高亮会跳到静止光标下的另一张卡上。
          // 手指滑动时坐标一直在变，正常触发。
          const p = lastPointer.current;
          if (p && e.clientX === p.x && e.clientY === p.y) return;
          lastPointer.current = { x: e.clientX, y: e.clientY };
          const el = (e.target as HTMLElement).closest?.("[data-layer]");
          const g = el?.getAttribute("data-layer");
          if (g) setHoverGroup(g);
        }}
      >
        {PRON_LAYERS.map((layer: any, li: number) => {
          const meta = groupMeta[li];
          const active = activeGroup === layer.name;
          const dimmed = showGroups && activeGroup !== null && !active;
          return (
            <Fragment key={layer.name}>
              {showGroups && (
                <div
                  data-layer={layer.name}
                  className={`snap-start col-span-full flex items-baseline gap-2 flex-wrap border-l-4 pl-2 pt-1 xl:pt-0 ${active ? "border-[#9A7414]" : "border-gray-300"}`}
                >
                  <span className={`ipa-head text-sm xl:text-[10px] xl:leading-none font-bold ${active ? "text-[#9A7414]" : "text-gray-700"}`}>{meta?.short}</span>
                  <span className="ipa-head text-xs xl:text-[10px] xl:leading-none text-gray-500">· {meta?.count} 个音</span>
                  {active && meta?.sub && <span className="ipa-head text-xs xl:text-[10px] xl:leading-none text-gray-500">· {meta.sub}</span>}
                </div>
              )}
              {layer.ids.map((id: string) => {
                const s = PRON_SOUNDS.find((x: any) => x.id === id);
                if (!s) return null;
                return (
                  <article key={id} id={`sound-${id}`} data-layer={layer.name} className={`snap-start ${dimmed ? "opacity-50" : ""}`}>
                    <button
                      onClick={() => openSound(id)}
                      onFocus={() => { setHoverOn(true); setHoverGroup(layer.name); }}
                      className={`ipa-card-btn w-full h-full flex flex-col items-center rounded border bg-white p-3 xl:px-1 xl:py-1 text-center shadow-sm cursor-pointer transition-all hover:bg-[#F7F3EB] hover:shadow-md hover:border-[#9A7414]/60 hover:-translate-y-0.5 ${showGroups && active ? "border-[#9A7414] bg-[#FDFBF7]" : ""}`}
                      aria-label={`音标 /${id}/，${s.name}，点按读音标并打开口腔图`}
                    >
                      {/* 布局权重 6:4（用户 2026-12-02 14:02 理解确认）：卡片不再三行
                          等分撑开，音标占 6 成、例词 + 类型占 4 成，顶部边距随之加宽。 */}
                      <div className="flex-[6] w-full flex items-center justify-center">
                        <span className="ipa-sym en block text-2xl xl:text-sm text-[var(--gold)] not-italic leading-none">/{id}/</span>
                      </div>
                      <div className="flex-[4] w-full flex flex-col items-center justify-between">
                        {/* 例词行：只有单词，不加粗。类型标签（单元音/双元音/辅音）是
                            最次要的信息，单独放卡片底部、变小变浅（见下面一行）。 */}
                        <span className="ipa-ex block text-[11px] xl:text-[9px] leading-[1.5] xl:leading-[1.4] text-[var(--dim)]">
                          {(s.words ?? []).slice(0, 2).map((w: any, i: number) => (
                            <Fragment key={w.w}>
                              {i > 0 && <span> / </span>}
                              {/* 例词单词本身不加粗（用户 2026-12-02 13:42 要求：音标卡片的单词不要加粗） */}
                              <span className="text-[var(--ink)]">{w.w}</span>
                            </Fragment>
                          ))}
                        </span>
                        <span className="block text-[8px] xl:text-[9px] leading-none text-gray-400">{s.kind}</span>
                      </div>
                    </button>
                  </article>
                );
              })}
            </Fragment>
          );
        })}
      </div>
      {speakNote && <p className="mt-2 text-xs text-gray-500" role="status">{speakNote}</p>}
      {/* 48 音标真人录音来源（2026-12-03）：Wikimedia Commons / Lingua Libre */}
      <p className="mt-1 text-xs text-gray-400">音标真人录音：Wikimedia Commons（CC BY-SA 3.0/4.0、CC BY 3.0、CC0、公有领域；点开音标见各录音来源）。</p>
      </section>
      )}

      {/* 第二主线：自然拼读 7 个阶段——独立分区，紧接第一主线下方。7 个阶段的
          标题、规则、张数全部直接可见；卡片一次只展开一个阶段（第 1 阶段默认
          打开，其余点开再看），92 张卡不再一次全摊开；每阶段的讲法/追问/自测
          是该阶段里的第二层折叠。本区只放自然拼读，不放 48 音标的分组讲解、
          路线图、455 词。 */}
      {view === "phonics" && (
      <section aria-label="第二主线：自然拼读" className="lg:my-auto">
        {/* 桌面自适应放大（2026-12-02）：7 个阶段在 lg 以上排成两列，收起的
            阶段只留标题行（规则只在展开时显示，手机 <lg 仍全部显示规则、
            原样不动）；展开的阶段占满两列放卡片。卡片网格列数与音标网格
            同款（1920 起 10 列、2400 起 8 列），字号、内边距跟 100vh 走
            （内容一处不动）。 */}
        <div className="ph-stages space-y-6 lg:grid lg:grid-cols-2 lg:gap-2 xl:gap-1.5 lg:space-y-0">
          {PHONICS_STAGES.map((st: any, si: number) => {
            const open = phonicsOpen === st.id;
            return (
              <article key={st.id} onClick={() => setPhonicsOpen(open ? null : st.id)} className={`ph-stage snap-start rounded border border-t-4 border-t-[#9A7414]/30 bg-white p-4 lg:p-2 xl:p-1.5 cursor-pointer ${open ? "lg:col-span-2" : ""}`}>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="rounded-full bg-[#9A7414] px-2.5 py-0.5 text-xs font-bold text-white">第 {si + 1} / 7 阶段</span>
                  <h3 className="font-bold">{st.name}</h3>
                  <span className="text-xs text-gray-500">{st.cefr}</span>
                  <span className="text-xs rounded-full bg-[#F5ECD2] text-[#9A7414] px-2.5 py-0.5">{(st.items ?? []).length} 张卡片</span>
                  <button onClick={(e) => { e.stopPropagation(); setPhonicsOpen(open ? null : st.id); }} className="text-xs rounded-full border px-3 py-1 bg-white ml-auto" aria-expanded={open}>
                    {open ? "收起卡片 ↑" : "展开卡片 ↓"}
                  </button>
                </div>
                <p className={`text-sm mt-1 text-gray-700 ${open ? "" : "lg:hidden"}`}>{st.rule}</p>
                {/* 7 个阶段的标题、规则、张数一直可见；卡片一次只展开一个阶段，
                    第 1 阶段默认打开，其余点开再看——92 张卡不再一次全摊开。
                    点任意地方开关阶段：点阶段标题行/规则/空白都开关，点卡片
                    只读卡片、点讲法只开关讲法（各拦冒泡），不收起阶段。 */}
                {open && (
                <>
                {/* 卡片网格：只在展开的阶段里出现，点按即读。点卡片只读卡片、
                    不收起阶段：网格整块拦住冒泡，不传到外层的阶段开关。 */}
                <div className="ph-card-grid grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-8 xl:grid-cols-[repeat(14,minmax(0,1fr))] gap-3 lg:gap-2 xl:gap-2 mt-3" onClick={(e) => e.stopPropagation()}>
                  {(st.items ?? []).map((it: any, i: number) => {
                    const long = String(it.show ?? "").length > 12;
                    const noteSplit = noteWordSplit(it);
                    // 第 1 阶段的 show 是 "字母 /音标/"（如 a /æ/）：字母在音标
                    // 前面——小一号、黑色；音标是重点——大金字、占 6 成；例词
                    // 在下、占 4 成（2026-12-02 用户定）。其他阶段的 show 是
                    // 整词/整句（如 cat、The cat is on the mat.），不拆。
                    const phShow = (() => {
                      const s = String(it.show ?? "");
                      const cut = s.indexOf(" /");
                      return cut < 0 ? null : { head: s.slice(0, cut), phoneme: s.slice(cut + 1) };
                    })();
                    return (
                      <button
                        key={i}
                        onClick={() => { onPhonicsCard(st, i, it); }}
                        className={`ph-card-btn h-full flex flex-col items-center rounded border bg-white p-3 lg:p-2 xl:p-1.5 text-center shadow-sm cursor-pointer transition-all hover:bg-[#F7F3EB] hover:shadow-md hover:border-[#9A7414]/60 hover:-translate-y-0.5 ${long ? "col-span-3" : ""}`}
                        aria-label={`自然拼读 ${it.show}，${it.note ?? ""}，点按弹出卡片`}
                      >
                        {/* 展示区占 6 成、注文区占 4 成，跟 48 音标卡同一套 6:4。
                            第 1 阶段：小黑字母在前 + 大金音标在后，同一行、同一
                            基线、居中，永不换行；整词/整句不拆，原样居中。 */}
                        <div className="flex-[6] w-full flex flex-col items-center justify-center">
                          {phShow ? (
                            <span className="whitespace-nowrap">
                              <span className="ph-letter en text-[var(--ink)] not-italic leading-none">{phShow.head}</span>{" "}
                              <span className="ph-show en text-lg lg:text-base text-[var(--gold)] not-italic leading-none">{phShow.phoneme}</span>
                            </span>
                          ) : (
                            <span className="ph-show en block text-lg lg:text-base text-[var(--gold)] not-italic leading-snug">{it.show}</span>
                          )}
                        </div>
                        <div className="flex-[4] w-full flex flex-col items-center justify-end">
                          {/* 注文区固定 3 行高：单行、双行、三行注文的首行都落在同一
                              高度，卡片内部对齐（之前 q 的 3 行注文首行比别人高）。 */}
                          <span className="ph-note mt-2 block min-h-[4.5em] lg:min-h-[4.2em] w-full text-[11px] lg:text-[10px] font-normal leading-[1.5] lg:leading-[1.4] text-[var(--dim)]">
                            {noteSplit ? (
                              <>
                                <span className="text-[var(--ink)]">{noteSplit.word}</span>{" "}
                                {noteSplit.rest}
                              </>
                            ) : (
                              it.note
                            )}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
                {/* 讲法是阶段里的第二层折叠：点讲法按钮只开关讲法、点讲法
                    文字只管读，不收起阶段——整块拦住冒泡，不传到外层。 */}
                <div className="mt-3 xl:mt-2" onClick={(e) => e.stopPropagation()}>
                  <button onClick={() => setPhLessonOpen(phLessonOpen === st.id ? null : st.id)} className="text-xs rounded-full border px-3 py-1 bg-white" aria-expanded={phLessonOpen === st.id}>
                    {phLessonOpen === st.id ? "收起讲法 ↑" : "展开讲法 ↓"}
                  </button>
                </div>
                {phLessonOpen === st.id && (
                  <div className="mt-3 text-sm space-y-2 border-t pt-3" onClick={(e) => e.stopPropagation()}>
                    {(st.lessons ?? []).map((l: any) => (
                      <div key={l.key}>
                        <p><span className="font-bold">{l.title}：</span>{l.logic}</p>
                        {(SOCRATIC[l.key] ?? []).length > 0 && (
                          <ul className="mt-1 list-disc pl-5 space-y-1 text-gray-600">
                            {SOCRATIC[l.key].map((q: string, i: number) => (
                              <li key={i}>追问：{q}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                    <p className="text-gray-500">{st.practiceTitle}</p>
                    {st.selfTest && <p className="text-gray-600">自测：{st.selfTest}</p>}
                  </div>
                )}
                </>
                )}
              </article>
            );
          })}
        </div>
      </section>
      )}
      {/* 第三入口：辅助资料——和音标线、拼读线并排在左侧栏里，点一下
          只显示本区，音标和拼读都收起；内容一处不改（6 个折叠入口，本质已移到页首）。
          2026-12-03 用户要求：标题“辅助资料”和“读音说明”只在手机端不显示，
          桌面端原样保留——两处都用 hidden lg:block 藏在手机端，不删内容。 */}
      {view === "aux" && (
      <section aria-label="辅助资料" className="lg:my-auto">
        <h2 className="aux-title hidden text-xl lg:block lg:text-lg font-bold">辅助资料</h2>
      <div className="hidden lg:block">
      <Step open={openStep === "note"} onToggle={() => toggleStep("note")} title="读音说明" sub="现在用什么声音读 · /iː/ 和 bed 的 /e/ 怎么读">
        <div className="rounded border bg-white p-4 text-sm leading-relaxed">
          <p>
            内置录音待迁移（原空间音频文件数待核对：提取报告称 9,680 个，与此前记忆 1,936 个不一致，未搬运）。
            当前仍是浏览器 SpeechSynthesis 先行：点大音标字母/口腔图读的是该音标本身（TTS 近似音节，不是例词），但无法保证 TTS 的音高/音质与原空间内置录音完全一致，内置录音待迁移、未声称已验证。
          </p>
          <p className="mt-2">/iː/ 请读平稳肯定的长音；bed 的 /e/ 以本页 /e/ 卡片的图音为准（舌面中部抬起、嘴半开），TTS 近似读法不能替代内置录音复核。</p>
        </div>
      </Step>
      </div>

      <Step open={openStep === "quick"} onToggle={() => toggleStep("quick")} title="音标速查点读" sub="单元音 12 · 双元音 8 · 辅音 28">
        <div className="rounded border bg-white p-4">
          {KIND_ORDER.map((kind) => (
            <div key={kind} className="mt-3">
              <p className="text-sm font-bold">{kind}</p>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {PRON_SOUNDS.filter((s: any) => s.kind === kind).map((s: any) => (
                  <button
                    key={s.id}
                    onClick={() => openSound(s.id)}
                    className="aux-chip en rounded border bg-white px-2 py-1 text-sm not-italic shadow-sm cursor-pointer transition-all hover:bg-[#F7F3EB] hover:shadow hover:border-[#9A7414]/60"
                  >
                    /{s.id}/
                  </button>
                ))}
              </div>
            </div>
          ))}
          <p className="aux mt-2">共 {PRON_SOUNDS.length} 个音标：单元音 12、双元音 8、辅音 28。塞音/擦音/鼻音/流音等分组按每音标自身的气流（airflow）字段划分，见各卡片口腔图里的气流标注。</p>
        </div>
      </Step>

      <Step open={openStep === "words"} onToggle={() => toggleStep("words")} title="455 词音标对照" sub="">
        <div className="rounded border bg-white p-4">
          <input className="rounded border px-3 py-2 text-sm w-72" placeholder="搜索单词或音标，如 accurate / æ…" value={ipaQuery} onChange={(e) => setIpaQuery(e.target.value)} />
          <div className="mt-2 space-y-1 text-sm">
            {ipaResults.map(([w, v]: [string, any]) => (
              <p key={w} className="rounded border bg-white px-3 py-1.5 flex gap-3 items-center flex-wrap">
                <TappableText text={w} />
                <span className="en text-gray-600 not-italic">{v[0]}</span>
                <span className="text-gray-400">主元音 {v[1]}</span>
              </p>
            ))}
            {ipaResults.length === 0 && <p className="text-gray-500">没有匹配的词。</p>}
          </div>
        </div>
      </Step>

        <h3 className="mt-6 text-sm font-bold text-gray-600">发音系统 · 通用</h3>
      <Step open={openStep === "route"} onToggle={() => toggleStep("route")} title="系统发音路线图 · 3 段 8 课" sub="地基先听见区别 → 单词层重音是骨架 → 句子层美式连读的真相">
        <div className="rounded border bg-white p-4">
          <LessonList stages={PRON_STAGES} pillar="pronunciation" socratic={SOCRATIC} links={LESSON_LINKS} />
        </div>
      </Step>

      {/* 5 层分组讲解移到费曼输出前面（用户 2026-12-03 11:05 要求）：辅助资料
          顺序改为 读音说明 → 音标速查点读 → 455 词音标对照 → 系统发音路线图 →
          5 层分组讲解 → 费曼输出。 */}
      <Step open={openStep === "layers"} onToggle={() => toggleStep("layers")} title="5 层分组讲解" sub="前元音 → 后元音与中央元音 → 双元音 → 辅音清浊对 → 塞擦鼻音近音">
        <div className="space-y-4">
          {PRON_LAYERS.map((layer: any) => (
            <div key={layer.name} className="rounded border bg-white p-4">
              <h3 className="font-bold">{layer.name}</h3>
              <p className="text-sm text-gray-600 mt-1">{layer.hint}</p>
              {(layer.socratic ?? []).length > 0 && (
                <HiddenDetails label="追问">
                  <ul className="text-sm list-disc pl-5 space-y-1">
                    {layer.socratic.map((q: string, i: number) => (
                      <li key={i}>{q}</li>
                    ))}
                  </ul>
                </HiddenDetails>
              )}
            </div>
          ))}
        </div>
      </Step>

      <Step open={openStep === "feynman"} onToggle={() => toggleStep("feynman")} title="费曼输出 · 发音篇" sub="">
        <FeynmanBox refKey="pronunciation" label="发音篇" pillar="pronunciation" />
      </Step>
      </section>
      )}
        </div>
      </div>

      {/* 音标弹层：点任意音标卡片后弹出，关掉回到网格。 */}
      {selectedSound && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" role="dialog" aria-modal="true" aria-label={`/${selectedSound.id}/ 口腔图与相关单词`}>
          <div className="absolute inset-0 bg-black/40" onClick={() => setSelected(null)} aria-hidden="true" />
          {/* 点面板任意地方关闭（重读按钮、例词行会自己 stopPropagation，
              点它们是重读/读词，不关弹层）；点中面板即算动过，不再自动收。 */}
          <div className="relative w-full max-w-3xl max-h-[92dvh] overflow-y-auto rounded-xl border bg-white p-3 sm:p-4 shadow-2xl" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }} onClick={() => setSelected(null)}>
            <div className="flex items-start gap-3 flex-wrap">
              <button
                onClick={(e) => { e.stopPropagation(); onSpeakSymbol(selectedSound.id); }}
                className="en text-3xl not-italic leading-none px-1 rounded-sm hover:bg-[#f7e9b8]"
                aria-label={`读音标 /${selectedSound.id}/ 本身`}
              >
                /{selectedSound.id}/
              </button>
              <div className="flex-1 min-w-40">
                <p className="font-bold">{selectedSound.name}</p>
                <p className="text-xs text-gray-500">{selectedSound.kind}</p>
                <p className="text-sm mt-1">{selectedSound.pointLabel}</p>
              </div>
              <button onClick={() => setSelected(null)} className="ml-auto min-h-[44px] lg:min-h-0 rounded-full border px-3 py-1 text-xs bg-white" aria-label="关闭弹层，回到音标网格">
                收起 ✕
              </button>
            </div>
            <div className="mt-2">
              {/* 打开弹层即自动播准备→发声→收尾（与点卡片时读的那一声同步）；
                  换一个音标就重新挂载、重新自动播；关掉弹层即卸载、动画停止。 */}
              <MouthDiagram key={selectedSound.id} sound={selectedSound} presets={TONGUE_PRESETS} autoPlay />
              <div className="mt-3 text-sm space-y-1">
                <p><span className="text-gray-500">读错会怎样：</span>{selectedSound.wrong}</p>
                <p><span className="text-gray-500">读对是这样：</span>{selectedSound.right}</p>
                {selectedSound.pair && (
                  <p>
                    <span className="text-gray-500">最小对立对：</span>
                    {selectedSound.pair.a} {selectedSound.pair.aIpa} — {selectedSound.pair.b} {selectedSound.pair.bIpa}（{selectedSound.pair.note}）
                  </p>
                )}
              </div>
            </div>
            <div className="mt-4 border-t pt-3">
              <p className="font-bold text-sm">相关单词</p>
              <div className="mt-2 space-y-1">
                {(selectedSound.words ?? []).map((w: any, i: number) => {
                  const ipa = (WORD_IPA as Record<string, any>)[String(w.w ?? "").toLowerCase()]?.[0] as string | undefined;
                  return (
                    <p key={i} className="rounded border bg-white px-3 py-2 flex gap-3 items-center flex-wrap text-sm" onClick={(e) => e.stopPropagation()}>
                      <TappableText text={w.w} />
                      {ipa && <span className="text-gray-600">{ipa}</span>}
                      {w.zh && <span className="text-gray-600">{w.zh}</span>}
                    </p>
                  );
                })}
                {(selectedSound.words ?? []).length === 0 && (
                  <p className="aux">这个音标暂无已提取的例词。</p>
                )}
              </div>
            </div>
            {/* 该音标真人录音的来源（2026-12-03）：录音者 + 许可证 + 来源页；没有录音
                的音标如实写“暂无真人录音”，不假装。点来源是新标签打开，stopPropagation
                免得点它把弹层关了（弹层面板点任意处都关）。 */}
            {(() => {
              const rec = PHONEME_AUDIO[selectedSound.id];
              if (!rec) {
                return <p className="mt-3 text-xs text-gray-400">该音标暂无真人录音，当前为合成语音。</p>;
              }
              return (
                <p className="mt-3 text-xs text-gray-400">
                  真人录音：{rec.author}（{rec.license}）·{" "}
                  <a href={rec.source} target="_blank" rel="noreferrer" className="underline" onClick={(e) => e.stopPropagation()}>
                    来源
                  </a>
                  {rec.note ? ` · ${rec.note}` : ""}
                </p>
              );
            })()}
          </div>
        </div>
      )}

      {/* 自然拼读弹层：点任意拼读卡片后弹出，和 48 音标弹层同款。
          fixed 定位、视口居中（items-center justify-center），弹层
          一打开就在屏幕中间、一屏内看全，不出现在页面下方；面板
          本身 max-h-[92dvh] 可滚动，关掉回到原来的拼读网格位置。 */}
      {phSelectedItem && phSelectedStage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3" role="dialog" aria-modal="true" aria-label={`自然拼读 ${phSelectedItem.show} 卡片`}>
          <div className="absolute inset-0 bg-black/40" onClick={() => setPhSelected(null)} aria-hidden="true" />
          {/* 点面板任意地方关闭（重读按钮、例词行会自己 stopPropagation，
              点它们是重读/读词，不关弹层）；点中面板即算动过，不再自动收。 */}
          <div className="relative w-full max-w-2xl max-h-[92dvh] overflow-y-auto rounded-xl border bg-white p-4 shadow-2xl" style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }} onClick={() => setPhSelected(null)}>
            <div className="flex items-start gap-3 flex-wrap">
              <button
                onClick={(e) => { e.stopPropagation(); onPhonicsCard(phSelectedStage, phSelected!.idx, phSelectedItem); }}
                className="en text-3xl font-bold not-italic leading-none px-1 rounded-sm hover:bg-[#f7e9b8]"
                aria-label="再读这个组合音本身"
              >
                {phSelectedItem.show}
              </button>
              <div className="flex-1 min-w-40">
                <p className="font-bold">{phSelectedStage.name}</p>
                <p className="text-xs text-gray-500">第 {phSelectedStageIdx + 1} / 7 阶段 · {phSelectedStage.cefr}</p>
                {phonicsIpa(phSelectedItem) && <p className="en text-sm mt-1 not-italic text-gray-600">/{phonicsIpa(phSelectedItem)}/</p>}
              </div>
              <button onClick={() => setPhSelected(null)} className="ml-auto min-h-[44px] lg:min-h-0 rounded-full border px-3 py-1 text-xs bg-white" aria-label="关闭弹层，回到拼读网格">
                收起 ✕
              </button>
            </div>
            {phPlayNote && <p className="mt-2 text-xs text-gray-500" role="status">{phPlayNote}</p>}
            <p className="mt-2 text-sm"><span className="text-gray-500">组合说明：</span>{phSelectedItem.note}</p>
            <div className="mt-3 border-t pt-3">
              <p className="font-bold text-sm">例词</p>
              <div className="mt-2 flex gap-3 items-center flex-wrap text-sm" onClick={(e) => e.stopPropagation()}>
                <TappableText text={phSelectedItem.speak} />
                {(WORD_IPA as Record<string, any>)[String(phSelectedItem.speak ?? "").toLowerCase().split(" ")[0]]?.[0] && (
                  <span className="text-gray-600">{(WORD_IPA as Record<string, any>)[String(phSelectedItem.speak ?? "").toLowerCase().split(" ")[0]][0]}</span>
                )}
                {exampleMeaning(phSelectedItem) ? (
                  <span className="text-gray-600">{exampleMeaning(phSelectedItem)}</span>
                ) : (
                  <span className="text-gray-500">暂无释义（只用已提取数据，不现编意思）</span>
                )}
                <button onClick={() => onExampleWord(phSelectedItem.speak)} className="rounded-full border px-3 py-1 text-xs bg-white">🔊 再听一遍例词</button>
              </div>
            </div>
            {(phSelectedStage.lessons ?? []).length > 0 && (
              <div className="mt-3 border-t pt-3 text-sm space-y-2">
                <p className="font-bold">本阶段讲法</p>
                {(phSelectedStage.lessons ?? []).map((l: any) => (
                  <div key={l.key}>
                    <p><span className="font-bold">{l.title}：</span>{l.logic}</p>
                    {(SOCRATIC[l.key] ?? []).length > 0 && (
                      <ul className="mt-1 list-disc pl-5 space-y-1 text-gray-600">
                        {SOCRATIC[l.key].map((q: string, i: number) => (
                          <li key={i}>追问：{q}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
                <p className="text-gray-500">{phSelectedStage.practiceTitle}</p>
                {phSelectedStage.selfTest && <p className="text-gray-600">自测：{phSelectedStage.selfTest}</p>}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
