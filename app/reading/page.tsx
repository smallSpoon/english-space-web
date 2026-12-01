import Link from "next/link";
import { GRADED_ARTICLES, RAZ_LEVELS, ORT_LEVELS, COMMON_GLOSS, RAMP_NOTES, SOCRATIC } from "../../lib/content";
import { ArticleReader, HiddenDetails } from "../../components/reader";
import AudioButton from "../../components/AudioButton";
import FeynmanBox from "../../components/FeynmanBox";
import { SourceCredit } from "../../components/SourceCredit";

const RAMP_NAMES: Record<number, string> = {
  1: "坡道 1：自然拼读 → 分级阅读",
  2: "坡道 2：分级阅读 → 广泛阅读",
  3: "坡道 3：广泛阅读 → 学术英语",
};

export default function ReadingPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold">分级阅读</h1>
      <p className="mt-2 text-gray-700">
        RAZ 分 29 级、牛津阅读树分 20 级对照；三个坡度：自然拼读 → 分级阅读 → 广泛阅读 → 学术英语。
        正文干净：点单词才显示意思、词性、音标和读音；重点词浅金色（未点）、点亮时红色，不加粗；语法分色、单句翻译、整篇翻译都是隐形入口，默认只看到干净文章。
        点句末小点选中整句，原文整句套浅色块（主语金、谓语红底白字、宾语/表语蓝、从句浅紫、修饰浅绿），下方弹出句子卡。
        全量 7 篇。兴趣阅读（AO3 与非虚构）见 <Link href="/interest" className="underline">兴趣阅读页 →</Link>
      </p>
      <div className="mt-3">
        <SourceCredit compact />
      </div>

      <HiddenDetails label="RAZ 29 级对照表（点开）">
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="text-left text-gray-500">
                <th className="border-b py-1 pr-2">级别</th>
                <th className="border-b py-1 pr-2">年级</th>
                <th className="border-b py-1 pr-2">蓝思</th>
                <th className="border-b py-1 pr-2">CEFR</th>
                <th className="border-b py-1 pr-2">词汇量</th>
              </tr>
            </thead>
            <tbody>
              {RAZ_LEVELS.map((r: any, i: number) => (
                <tr key={i}>
                  <td className="py-1 pr-2">{r.lv}</td>
                  <td className="py-1 pr-2">{r.grade}</td>
                  <td className="py-1 pr-2">{r.lexile}</td>
                  <td className="py-1 pr-2">{r.cefr}</td>
                  <td className="py-1 pr-2">{r.vocab}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </HiddenDetails>
      <HiddenDetails label="牛津阅读树 20 级对照表（点开）">
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="text-left text-gray-500">
                <th className="border-b py-1 pr-2">级别</th>
                <th className="border-b py-1 pr-2">色带</th>
                <th className="border-b py-1 pr-2">年龄</th>
                <th className="border-b py-1 pr-2">CEFR</th>
                <th className="border-b py-1 pr-2">词汇量</th>
                <th className="border-b py-1 pr-2">能做到</th>
              </tr>
            </thead>
            <tbody>
              {ORT_LEVELS.map((r: any, i: number) => (
                <tr key={i} className="align-top">
                  <td className="py-1 pr-2">{r.lv}</td>
                  <td className="py-1 pr-2">{r.band}</td>
                  <td className="py-1 pr-2">{r.age}</td>
                  <td className="py-1 pr-2">{r.cefr}</td>
                  <td className="py-1 pr-2">{r.vocab}</td>
                  <td className="py-1 pr-2">{r.can}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </HiddenDetails>

      <div className="space-y-6 mt-4">
        {GRADED_ARTICLES.map((a: any) => (
          <article key={a.id} className="rounded border bg-white p-4">
            <h2 className="font-bold text-lg">
              第 {a.day} 天（{a.date}）· {a.title}
            </h2>
            <p className="text-sm text-gray-600">{a.titleZh}</p>
            <p className="text-sm text-gray-500 mt-1">
              {RAMP_NAMES[a.ramp] ?? `坡道 ${a.ramp}`} · {a.kind} · {a.levelLabel}
            </p>
            <p className="text-sm text-gray-500 mt-1">
              来源：{a.sourceName}（{a.sourceDate}）
              {a.sourceUrl && (
                <>
                  {" · "}
                  <a href={a.sourceUrl} target="_blank" rel="noreferrer" className="underline break-all">
                    原文链接
                  </a>
                </>
              )}
            </p>
            <p className="text-sm mt-2 text-gray-700">{a.intro}</p>
            <div className="mt-3">
              <ArticleReader
                sentences={a.sentences}
                words={(a.words ?? []).map((w: any) => ({ w: w.w, pos: w.pos, zh: w.zh, f: w.f, colloc: w.colloc }))}
                sentenceNotes={RAMP_NOTES[a.id]}
                fullZh={a.fullZh}
                grammar={a.grammar}
                quiz={a.quiz}
                note="点句末小点选中整句；点浅金色重点词看词卡，单词卡与正文同词点击同步。"
              />
            </div>
            <div className="flex gap-2 mt-3">
              <AudioButton text={a.sentences.map((s: any) => s.parts.map((p: any) => p.t).join("")).join(" ")} label="🔊 全文朗读" />
            </div>
            {(SOCRATIC[a.id] ?? []).length > 0 && (
              <HiddenDetails label="苏格拉底追问（点开，自己先猜）">
                <ul className="text-sm list-disc pl-5 space-y-1">
                  {SOCRATIC[a.id].map((q: string, i: number) => (
                    <li key={i}>{q}</li>
                  ))}
                </ul>
              </HiddenDetails>
            )}
            <p className="text-xs text-gray-400 mt-2">{a.sourceNote}</p>
          </article>
        ))}
      </div>

      <HiddenDetails label="通用释义表（139 条，点开）">
        <p className="text-sm text-gray-600">
          {Object.entries(COMMON_GLOSS).map(([k, v]: [string, any]) => `${k}（${v.pos} ${v.zh}）`).join("；")}
        </p>
      </HiddenDetails>
      <FeynmanBox refKey="reading" label="分级阅读" pillar="ramp" />
    </div>
  );
}
