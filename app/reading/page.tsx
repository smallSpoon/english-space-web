import { GRADED_ARTICLES, RAZ_LEVELS, ORT_LEVELS, COMMON_GLOSS, RAMP_NOTES, SOCRATIC } from "../../lib/content";
import { ArticleReader, HiddenDetails, FOCUS_IDLE } from "../../components/reader";
import AudioButton from "../../components/AudioButton";
import FeynmanBox from "../../components/FeynmanBox";
import { SourceCredit } from "../../components/SourceCredit";

const RAMP_NAMES: Record<number, string> = {
  1: "坡道 1：自然拼读 → 分级阅读",
  2: "坡道 2：分级阅读 → 广泛阅读",
  3: "坡道 3：广泛阅读 → 学术英语",
};

function wordCountOf(a: any): number {
  return (a.sentences ?? [])
    .flatMap((s: any) => s.parts.map((p: any) => p.t))
    .join(" ")
    .split(/\s+/)
    .filter(Boolean).length;
}

export default function ReadingPage() {
  return (
    <div>
      {/* 页首总纲：照搬原空间 ramp.tsx 的金边大框（p-4、2px 金边、米白底） */}
      <div className="rounded-[var(--radius)] border-2 border-[var(--gold)] bg-[var(--surface)] p-4">
        <p className="text-xs font-black tracking-[0.18em] text-[var(--gold)]">三个坡度 · 每天一篇 · 按你的级别推送</p>
        <h3 className="font-serif-d mt-1 text-xl font-black">从拼读上坡，一路读到学术英语</h3>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
          RAZ 分 29 级、牛津阅读树分 20 级对照；三个坡度：自然拼读 → 分级阅读 → 广泛阅读 → 学术英语。
          正文干净：点单词才显示意思、词性、音标和读音；重点词浅金色（未点）、点亮时红色，不加粗；语法分色、单句翻译、整篇翻译都是隐形入口，默认只看到干净文章。
          点句末小点选中整句，原文整句套浅色块（主语金、谓语红底白字、宾语/表语蓝、从句浅紫、修饰浅绿），下方弹出句子卡。
          全量 7 篇。
        </p>
      </div>
      <div className="mt-5 flex justify-center">
        <SourceCredit compact />
      </div>

      {/* 对照表：照搬原空间 ramp.tsx 的章节标题 + 说明段 + 13px 表格 */}
      <h3 className="font-serif-d mt-8 text-lg font-black">两个体系的级别对照表</h3>
      <p className="mt-0.5 text-[13px] leading-relaxed text-[var(--dim)]">RAZ 的 Lexile 区间引自 Learning A-Z 官方对照表，牛津的 Book Band 与适读年龄引自 Oxford Owl 官方分级页；两家的 CEFR 对应和累计词汇量是本空间的对照估计（按官方 Lexile 与 CEFR 词汇量研究的常用区间换算），不是官方数据——估计只用来帮你定位，定位完以「试读顺不顺」为准。</p>
      <div className="mt-3 space-y-2">
        <HiddenDetails label="RAZ 29 级对照表（点开）">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-[var(--border)] text-xs text-[var(--dim)]">
                  <th className="py-1.5 pr-2">级别</th>
                  <th className="py-1.5 pr-2">年级</th>
                  <th className="py-1.5 pr-2">蓝思</th>
                  <th className="py-1.5 pr-2">CEFR</th>
                  <th className="py-1.5 pr-2">词汇量</th>
                </tr>
              </thead>
              <tbody>
                {RAZ_LEVELS.map((r: any, i: number) => (
                  <tr key={i}>
                    <td className="py-1.5 pr-2">{r.lv}</td>
                    <td className="py-1.5 pr-2">{r.grade}</td>
                    <td className="py-1.5 pr-2">{r.lexile}</td>
                    <td className="py-1.5 pr-2">{r.cefr}</td>
                    <td className="py-1.5 pr-2">{r.vocab}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </HiddenDetails>
        <HiddenDetails label="牛津阅读树 20 级对照表（点开）">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-[var(--border)] text-xs text-[var(--dim)]">
                  <th className="py-1.5 pr-2">级别</th>
                  <th className="py-1.5 pr-2">色带</th>
                  <th className="py-1.5 pr-2">年龄</th>
                  <th className="py-1.5 pr-2">CEFR</th>
                  <th className="py-1.5 pr-2">词汇量</th>
                  <th className="py-1.5 pr-2">能做到</th>
                </tr>
              </thead>
              <tbody>
                {ORT_LEVELS.map((r: any, i: number) => (
                  <tr key={i} className="align-top">
                    <td className="py-1.5 pr-2">{r.lv}</td>
                    <td className="py-1.5 pr-2">{r.band}</td>
                    <td className="py-1.5 pr-2">{r.age}</td>
                    <td className="py-1.5 pr-2">{r.cefr}</td>
                    <td className="py-1.5 pr-2">{r.vocab}</td>
                    <td className="py-1.5 pr-2">{r.can}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </HiddenDetails>
      </div>

      <h3 className="font-serif-d mt-8 text-lg font-black">每日一篇 · 一周示例</h3>
      <div className="mt-3 space-y-4">
        {GRADED_ARTICLES.map((a: any) => (
          <article key={a.id} className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-[var(--accent)] px-2.5 py-0.5 text-[11px] font-black text-white">坡道 {a.ramp}</span>
              <span className="rounded-full bg-[var(--surface2)] px-2.5 py-0.5 text-[11px] font-black">{a.kind}</span>
              <span className="rounded-full bg-[var(--surface2)] px-2.5 py-0.5 text-[11px] font-black">{a.date} · 约 {wordCountOf(a)} 词</span>
            </div>
            <h4 className="en font-serif-d mt-2 text-lg font-black leading-snug">{a.title}</h4>
            <p className="text-sm font-bold text-[var(--dim)]">{a.titleZh}</p>
            <p className="mt-1 text-xs font-bold">{a.levelLabel}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-[var(--dim)]">{a.intro}</p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--dim)]">
              来源：{a.sourceName}（{a.sourceDate}）· <a href={a.sourceUrl} target="_blank" rel="noreferrer" className="font-bold text-[var(--accent)] underline">原文 / 原论文 →</a>
            </p>
            <p className="mt-3 text-xs leading-relaxed text-[var(--dim)]">
              读法：正文里<span className={FOCUS_IDLE}>这样浅金圆角标出的</span>是本篇重点新词，和下方词卡同一个样子（点中变红底白字，两边同步），<span className="font-bold underline decoration-[var(--accent)] decoration-2 underline-offset-2">加粗带红下划线的是每句的谓语</span>——先盯住这两样读，注意力有落点。点任意单词，词卡会弹出来并自动读出读音（正常 / 慢速可切），词卡只给意思、音标、读音三样核心，搭配和特征点「展开更多」才看；框选或长按选一个词组，弹出搭配解释；点句末的小点，句子卡分三层：第一层整句翻译默认展开，第二层语法结构（一词一谓主干、从句、修饰、为什么这样写）和第三层文风与重点词点开才看——同时，原文里被选中的这一整句会同步变样：整句套上一个浅色块底（字号、字重和正文一样，不放大），主语、谓语、宾语在色块里各是不同颜色的小色块，没选中的句子保持原样，一眼就能分出正在看哪一句。再点空白处，卡片收起，整句也恢复原样。
            </p>
            <div className="mt-3">
              <ArticleReader
                sentences={a.sentences}
                words={(a.words ?? []).map((w: any) => ({ w: w.w, pos: w.pos, zh: w.zh, f: w.f, colloc: w.colloc }))}
                sentenceNotes={RAMP_NOTES[a.id]}
                fullZh={a.fullZh}
                grammar={a.grammar}
                quiz={a.quiz}
                note="点句末小点选中整句；点浅金色重点词看词卡，单词卡与正文同词点击同步。"
                panelTitle="本篇重点词 · 点开弹出词卡（搭配都在词卡里）"
              />
            </div>
            <div className="mt-3">
              <AudioButton text={a.sentences.map((s: any) => s.parts.map((p: any) => p.t).join("")).join(" ")} label="🔊 全文朗读" />
            </div>
            {(SOCRATIC[a.id] ?? []).length > 0 && (
              <HiddenDetails label="苏格拉底追问（点开，自己先猜）">
                <ul className="list-disc pl-5 space-y-1 text-sm">
                  {SOCRATIC[a.id].map((q: string, i: number) => (
                    <li key={i}>{q}</li>
                  ))}
                </ul>
              </HiddenDetails>
            )}
            <p className="mt-3 text-xs leading-relaxed text-[var(--dim)]">{a.sourceNote}</p>
          </article>
        ))}
      </div>

      <div className="mt-8">
        <HiddenDetails label="通用释义表（139 条，点开）">
          <p className="text-sm leading-8 text-[var(--dim)]">
            {Object.entries(COMMON_GLOSS).map(([k, v]: [string, any]) => `${k}（${v.pos} ${v.zh}）`).join("；")}
          </p>
        </HiddenDetails>
      </div>
      <FeynmanBox refKey="reading" label="分级阅读" pillar="ramp" />
    </div>
  );
}
