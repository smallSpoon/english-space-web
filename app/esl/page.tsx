import Link from "next/link";
import {
  CEFR_LEVELS,
  ESL_IDEAS,
  HAND_STEPS,
  COMPARE_ROWS,
  GRAFT_ROWS,
  ESL_STAGES,
  ESL_RESOURCES,
  SOCRATIC,
  LESSON_LINKS,
} from "../../lib/content";
import LessonList from "../../components/LessonList";
import FeynmanBox from "../../components/FeynmanBox";
import { SourceCredit } from "../../components/SourceCredit";

// 国外体系（第五篇）— the original space's `esl` tab, verbatim.
// Sections: 一、五个核心理念 / 二、CEFR 六级 / 三、成长路径 4 坡道 /
// 四、手把手四步 / 五、可勾选的进度（9 课）/ 六、对照中国教材 /
// 七、嫁接 / 八、经典教材与资源（只给合法入口）.
const URL_CEFR_TABLE = "https://www.coe.int/web/common-european-framework-reference-languages/table-1-cefr-3.3-common-reference-levels-global-scale";
const URL_KRASHEN_WIKI = "https://en.wikipedia.org/wiki/Monitor_Model";
const URL_SCAFFOLD_1 = "https://thirdspacelearning.com/us/blog/i-do-we-do-you-do/";
const URL_SCAFFOLD_2 = "https://pce.sandiego.edu/scaffolding-in-education-examples/";

const RAMPS = [
  { n: "坡道 1", t: "自然拼读（Phonics）", d: "先解决「见词能读、听音能写」：字母与组合的发音练成反射。这是国外孩子和 ESL 初学者共同的起点，和本空间发音篇的自然拼读是同一件事。" },
  { n: "坡道 2", t: "分级阅读（Leveled Reading）", d: "RAZ 分 29 级、牛津阅读树分 20 级：每本书的生词量、句长都被控过，保证九成以上能读懂。读顺了、读量上去了，词汇和句感是泡出来的——对应单词篇的「重复遇见」。" },
  { n: "坡道 3", t: "广泛阅读与真实材料", d: "B1 以后逐步换成真实材料：新闻、播客、原版章节书。BBC / VOA 的分级节目是这一段的桥，语速和词汇都做了减速处理。" },
  { n: "坡道 4", t: "学术英语（EAP）", d: "B2 以后进入学术读写：先看文本结构（论点—证据—结论），再处理长句。拆长句靠的仍是一词一谓——四篇在这里合流。" },
];

const SMALL_MOVES = [
  ["成功标准先行：", "上课先说清「这节课学完你能做成什么、做到什么样算过关」，而不是学完才考试才知道要求。"],
  ["范例不撤：", "带练阶段，示范过的例题一直留在眼前可以对照——不考记忆力，只练新技能本身。"],
  ["句子开头都给你：", "开口说、动笔写之前先给句型框（sentence starters），把「不知道怎么起头」这道坎先填平。"],
  ["当堂检查理解：", "每讲一小步就用一道小题确认全员跟上（check for understanding），没跟上就退回上一步，绝不带着窟窿往前赶进度。"],
  ["纠错分场合：", "练准确性时当场纠，练流利表达时先记下来、讲完再统一反馈——不打断你把话说完。"],
  ["同伴先行：", "独立练之前常有一步「和同桌一起做」（You do together），把独自面对难题的压力再卸掉一层。"],
];

export default function EslPage() {
  return (
    <div>
      {/* 页首：原空间 SectionHead（App.tsx:627-633）逐项照搬——
          眉题 12px 加粗、字距 0.2em、红色；标题 24px 宋体 font-black；
          导读 14px dim 色、左侧 3px 金边。原文一字未改。 */}
      <div className="mb-4">
        <p className="text-xs font-bold tracking-[0.2em] text-[var(--accent)]">第五篇 · 国外体系</p>
        <h1 className="font-serif-d mt-1 text-2xl font-black text-[var(--text)]">外国人学英文：手把手，生怕你没学会</h1>
        <p className="mt-2 border-l-[3px] border-[var(--gold)] pl-3 text-sm leading-relaxed text-[var(--dim)]">
          国内不少教材的默认姿势是「规则给你，例题给你，剩下的靠你悟」；国外主流 ESL 体系的默认姿势正相反：先告诉你学完能做什么，再示范一遍、带你做一遍、看你做一遍、逐条告诉你错在哪——把「学会」拆成小到不可能失败的台阶。这一篇把这套体系完整拆开，再嫁接到浪叶轩的四篇上。
        </p>
      </div>
      <div className="mt-3">
        <SourceCredit compact />
      </div>
      <div className="mb-5 rounded-[var(--radius)] border-2 border-[var(--gold)] bg-[var(--gold-soft)] p-4">
        <p className="text-xs font-black tracking-[0.18em] text-[var(--gold)]">先讲本质 · 底层逻辑</p>
        <h3 className="font-serif-d mt-1 text-base font-bold">国外体系的本质：它是全图的坐标和坡道，不是第五个孤立科目</h3>
        <p className="mt-1 text-sm leading-relaxed">CEFR 给前四篇标海拔（你学到的每课在哪一级），i+1 给认人法和阅读选材料，脚手架四步给写作和跟读排练习顺序，任务型学习给费曼输出派真实任务。本篇每课同样先追问、再讲逻辑、最后输出，并标明嫁接回哪一篇。</p>
      </div>

      <h3 className="font-serif-d mt-8 text-lg font-bold">一、五个核心理念：先懂他们为什么这样教</h3>
      <div className="mt-3 space-y-3">
        {ESL_IDEAS.map((idea: any) => (
          <div key={idea.name} className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="font-serif-d text-base font-bold">{idea.name}</p>
            <p className="mt-1 text-sm leading-relaxed">{idea.plain}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-[var(--dim)]">{idea.ex}</p>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[13px] text-[var(--dim)]">
        理念出处：
        <a href={URL_CEFR_TABLE} target="_blank" rel="noreferrer" className="ext-link">CEFR 官方量表（欧洲委员会）</a>
        {" · "}
        <a href={URL_KRASHEN_WIKI} target="_blank" rel="noreferrer" className="ext-link">Krashen 输入假说概览</a>
        {" · "}
        <a href={URL_SCAFFOLD_2} target="_blank" rel="noreferrer" className="ext-link">脚手架教学策略（圣地亚哥大学）</a>
      </p>

      <h3 className="font-serif-d mt-8 text-lg font-bold">二、CEFR 六级：每一级到底「能做什么」</h3>
      <p className="mt-1 text-sm text-[var(--dim)]">下表按欧洲委员会官方全球量表的大白话转述，每级附一句自测和对应的剑桥考试。先给自己定级，再往下学。</p>
      <div className="mt-3 space-y-2">
        {CEFR_LEVELS.map((c: any) => (
          <div key={c.lv} className="flex gap-3 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
            <span className="en flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--gold-soft)] text-base font-black text-[var(--gold)]">{c.lv}</span>
            <span>
              <span className="block text-sm font-bold">{c.band}<span className="ml-2 text-xs font-normal text-[var(--dim)]">{c.exam}</span></span>
              <span className="mt-0.5 block text-[13px] leading-relaxed text-[var(--dim)]">{c.can}</span>
              <span className="mt-1 block text-[13px] font-bold text-[var(--accent)]">{c.self}</span>
            </span>
          </div>
        ))}
      </div>

      <h3 className="font-serif-d mt-8 text-lg font-bold">三、成长路径：从拼读到学术英语，一条不断档的坡道</h3>
      <div className="mt-3 space-y-2">
        {RAMPS.map((s) => (
          <div key={s.n} className="flex gap-3 rounded-[var(--radius)] bg-[var(--surface2)] p-4">
            <span className="shrink-0 text-xs font-black tracking-wide text-[var(--gold)]">{s.n}</span>
            <span>
              <span className="block text-sm font-bold">{s.t}</span>
              <span className="mt-0.5 block text-[13px] leading-relaxed text-[var(--dim)]">{s.d}</span>
            </span>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[13px] leading-relaxed text-[var(--dim)]">四技能（听说读写）在每一级坡道上是同时长的，不存在「先把语法学完再开口」——这是国外体系和「按科目排课」最根本的排法差别。</p>
      <Link href="/reading" className="mt-3 inline-block rounded-full bg-[var(--ink)] px-4 py-2 text-xs font-bold text-[var(--bg)]">坡道 2 已单独成篇：去分级阅读（对照表 + 每日一篇）→</Link>

      <h3 className="font-serif-d mt-8 text-lg font-bold">四、手把手四步：每一课为什么这样安排</h3>
      <p className="mt-1 text-sm text-[var(--dim)]">这就是教育学里的「渐进释放责任」（Gradual Release of Responsibility）：责任从老师手里一格一格交到学生手里。国外课堂几乎每节课都按这个骨架走，自学时照着套任何一个知识点都行。</p>
      <div className="mt-3 space-y-3">
        {HAND_STEPS.map((s: any) => (
          <div key={s.n} className="flex gap-3 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center font-serif-d rounded-full bg-[var(--accent)] text-sm font-black text-white">{s.n}</span>
            <span>
              <span className="block text-sm font-bold">{s.en} —— {s.t}</span>
              <span className="mt-1 block text-[13px] leading-relaxed">{s.do}</span>
              <span className="mt-1 block text-[13px] leading-relaxed text-[var(--dim)]">{s.why}</span>
              <span className="mt-1 block text-[13px] font-bold text-[var(--accent)]">{s.self}</span>
            </span>
          </div>
        ))}
      </div>
      <div className="mt-4 rounded-[var(--radius)] border-2 border-[var(--gold)] bg-[var(--surface)] p-4">
        <h4 className="font-serif-d text-base font-bold">「生怕你没学会」的细节，都藏在这些小动作里</h4>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[var(--dim)]">
          {SMALL_MOVES.map(([b, d]) => (
            <li key={b}><strong className="text-[var(--text)]">{b}</strong>{d}</li>
          ))}
        </ul>
        <p className="mt-2 text-[13px] text-[var(--dim)]">
          参考：
          <a href={URL_SCAFFOLD_1} target="_blank" rel="noreferrer" className="ext-link">I Do, We Do, You Do 渐进释放模型详解</a>
          {" · "}
          <a href={URL_SCAFFOLD_2} target="_blank" rel="noreferrer" className="ext-link">脚手架策略清单</a>
        </p>
      </div>

      <h3 className="font-serif-d mt-8 text-lg font-bold">五、按这条路走：可勾选的进度</h3>
      <div className="mt-3">
        <LessonList stages={ESL_STAGES} pillar="esl" socratic={SOCRATIC} links={LESSON_LINKS} />
      </div>

      <h3 className="font-serif-d mt-8 text-lg font-bold">六、对照中国教材：差在哪，各适合谁</h3>
      <p className="mt-1 text-sm text-[var(--dim)]">下面只写可观察的事实差异和适用场景，不给两边打分——两种教材本来就是为不同的目标和考场设计的。</p>
      <div className="mt-3 space-y-3">
        {COMPARE_ROWS.map((r: any) => (
          <div key={r.dim} className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="font-serif-d text-base font-bold">{r.dim}</p>
            <p className="mt-1.5 text-[13px] leading-relaxed"><span className="font-bold text-[var(--gold)]">国外 ESL 常见做法：</span>{r.esl}</p>
            <p className="mt-1 text-[13px] leading-relaxed"><span className="font-bold text-[var(--accent)]">国内教材常见做法：</span>{r.cn}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-[var(--dim)]">{r.note}</p>
          </div>
        ))}
      </div>

      <h3 className="font-serif-d mt-8 text-lg font-bold">七、嫁接：把国外方法装到浪叶轩的四篇上</h3>
      <div className="mt-3 space-y-2">
        {GRAFT_ROWS.map((g: any) => (
          <div key={g.from} className="rounded-[var(--radius)] bg-[var(--surface2)] p-4">
            <p className="text-sm font-bold">{g.from}<span className="mx-1 text-[var(--accent)]">→</span>{g.to}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-[var(--dim)]">{g.how}</p>
          </div>
        ))}
      </div>

      <h3 className="font-serif-d mt-8 text-lg font-bold">八、经典教材与资源：只给合法入口</h3>
      <p className="mt-1 text-sm text-[var(--dim)]">标「可下载」的是官方免费提供的 PDF（量表、指南、讲义）；其余只给官方页、免费在线读或购买/借阅入口，不提供任何盗版下载。</p>
      <div className="mt-3 space-y-3">
        {ESL_RESOURCES.map((r: any) => (
          <div key={r.name} className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="font-serif-d text-base font-bold">{r.name}</p>
            <p className="text-xs text-[var(--dim)]">{r.from}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-[var(--dim)]">{r.desc}</p>
            <p className="mt-1 text-xs font-bold">{r.meta}</p>
            <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
              <a href={r.url} target="_blank" rel="noreferrer" className="ext-link">{r.linkLabel}</a>
              {r.download && <a href={r.download} target="_blank" rel="noreferrer" className="font-bold text-[var(--gold)] underline">官方 PDF · 可下载 ↓</a>}
            </p>
          </div>
        ))}
      </div>

      <FeynmanBox refKey="esl" label="国外体系" pillar="esl" />
    </div>
  );
}
