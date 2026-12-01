import { LONG_SENTENCES_FULL, LONG_DAYS } from "../../lib/content";
import { PlainReader, HiddenDetails } from "../../components/reader";
import AudioButton from "../../components/AudioButton";
import { SourceCredit } from "../../components/SourceCredit";

function LongItem({ s }: { s: any }) {
  const analysisParts: string[] = s.analysis?.parts ?? [];
  return (
    <article className="rounded border bg-white p-4">
      <PlainReader
        text={s.text}
        words={[{ w: s.targetWord?.w, pos: s.targetWord?.pos, zh: s.targetWord?.zh, f: s.targetWord?.f }]}
        cardNote={s.grammar?.backbone}
      />
      <div className="flex gap-2 mt-2">
        <AudioButton text={s.text} label="🔊 点读整句" />
        <AudioButton text={s.text} label="🐢 慢速跟读" rate={0.55} />
      </div>
      <HiddenDetails label="先自己拆，再点开对照：翻译 / 主干 / 拆解 / 追问">
        <p className="text-sm">翻译：{s.translation}</p>
        <p className="text-sm mt-1">主干：{s.grammar?.backbone}</p>
        {analysisParts.length > 0 && (
          <ul className="text-sm mt-1 list-disc pl-5 space-y-1">
            {analysisParts.map((a, i) => (
              <li key={i}>{a}</li>
            ))}
          </ul>
        )}
        {(s.socratic ?? []).length > 0 && (
          <p className="text-sm mt-1 text-gray-600">追问：{(s.socratic ?? []).join(" / ")}</p>
        )}
      </HiddenDetails>
    </article>
  );
}

export default function SentencesPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold">长难句</h1>
      <p className="mt-2 text-gray-700">
        每日 3 句长难句，三句共用一个目标词。先自己拆，再点开对照：语法分析（一词一谓主干 + 修饰/从句/非谓语）与翻译默认隐藏。
        全量 21 句（7 天 × 3 句）。点句末小点可选中整句（浅色块）；选中句的主谓宾分色由原空间的一词一谓规则识别（analyzePlainSentence）实时算出，找不到主干时只加浅色块、不硬凑。
      </p>
      <div className="mt-3">
        <SourceCredit compact />
      </div>
      <div className="mt-4 space-y-6">
        {LONG_DAYS.map((d: any) => (
          <section key={d.day}>
            <h2 className="text-lg font-bold">
              第 {d.day} 天（{d.date}）· {d.theme} · 目标词 {d.word?.w} {d.word?.phonetic ?? ""}（{d.word?.zh ?? ""}）
            </h2>
            <p className="text-sm text-gray-600 mt-1">{d.word?.f}</p>
            <div className="space-y-4 mt-3">
              {LONG_SENTENCES_FULL.filter((s: any) => s.day === d.day).map((s: any) => (
                <LongItem key={`${s.day}-${s.index}`} s={s} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
