import { LONG_SENTENCES_FULL, LONG_DAYS } from "../../lib/content";
import { weekCycleDay } from "../../lib/week-cycle";
import { longSegmentsFor } from "../../lib/long-segments";
import { PlainReader, HiddenDetails, RoleLegendCompact } from "../../components/reader";
import AudioButton from "../../components/AudioButton";
import LongDayHeader from "../../components/LongDayHeader";
import PastFold from "../../components/PastFold";
import { SourceCredit } from "../../components/SourceCredit";

function LongItem({ s }: { s: any }) {
  const analysisParts: string[] = s.analysis?.parts ?? [];
  return (
    <article className="rounded border bg-white p-4">
      <PlainReader
        text={s.text}
        words={[{ w: s.targetWord?.w, pos: s.targetWord?.pos, zh: s.targetWord?.zh, f: s.targetWord?.f }]}
        cardNote={s.grammar?.backbone}
        alwaysSegments={longSegmentsFor(s.day, s.index)}
      />
      <div className="flex gap-2 mt-2">
        <AudioButton text={s.text} label="🔊 点读整句" />
        <AudioButton text={s.text} label="🐢 慢速跟读" rate={0.55} />
      </div>
      <HiddenDetails label="翻译 / 主干 / 拆解 / 追问">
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
  // 7 天一周循环：今天是第几天（2026-12-02 是第 2 天，12-08 新一周是第 1 天）。
  // 当天那天默认展开在首屏；其他 6 天默认折叠，复习或超前学习时自己点开。
  const today = weekCycleDay();
  return (
    <div>
      <h1 className="text-3xl font-bold">长难句</h1>
      <p className="lede mt-2">
        每日 3 句长难句，三句共用一个目标词。语法分析（一词一谓主干 + 修饰/从句/非谓语）与翻译默认隐藏。
        全量 21 句（7 天 × 3 句）。
      </p>
      <RoleLegendCompact />
      <div className="mt-3">
        <SourceCredit compact />
      </div>
      <div className="mt-4 space-y-6">
        {LONG_DAYS.map((d: any) =>
          d.day === today ? (
            <section key={d.day}>
              <p className="text-xs font-black tracking-[0.18em] text-[var(--accent)]">今天 · 第 {d.day} 天</p>
              <LongDayHeader day={d.day} date={d.date} theme={d.theme} word={d.word} />
              <div className="space-y-4 mt-3">
                {LONG_SENTENCES_FULL.filter((s: any) => s.day === d.day).map((s: any) => (
                  <LongItem key={`${s.day}-${s.index}`} s={s} />
                ))}
              </div>
            </section>
          ) : (
            <PastFold
              key={d.day}
              title={`第 ${d.day} 天 · ${d.date} · ${d.theme}`}
              note="复习或超前学习：点“展开 ↓”看这天的 3 句，默认折叠。"
              headingClassName="font-bold text-base"
            >
              <LongDayHeader day={d.day} date={d.date} theme={d.theme} word={d.word} />
              <div className="space-y-4 mt-3">
                {LONG_SENTENCES_FULL.filter((s: any) => s.day === d.day).map((s: any) => (
                  <LongItem key={`${s.day}-${s.index}`} s={s} />
                ))}
              </div>
            </PastFold>
          )
        )}
      </div>
    </div>
  );
}
