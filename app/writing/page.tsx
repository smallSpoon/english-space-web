import { WRITING_CHECKINS } from "../../lib/content";
import { weekCycleDay } from "../../lib/week-cycle";
import { PlainReader, HiddenDetails } from "../../components/reader";
import AudioButton from "../../components/AudioButton";
import FeynmanBox from "../../components/FeynmanBox";
import PastFold from "../../components/PastFold";
import { SourceCredit } from "../../components/SourceCredit";

function CheckinArticle({ c }: { c: any }) {
  return (
    <article className="rounded border bg-white p-4">
      <h2 className="font-bold text-lg">
        第 {c.day} 天
        <span className="text-sm font-normal text-[var(--dim)]">（{c.date}）</span>· {c.title}（{c.level}）
      </h2>
      <p className="aux mt-1">{c.mapLayer}</p>
      <p className="mt-2 text-sm"><span className="text-gray-500">任务：</span>{c.task}</p>
      <p className="mt-1 text-sm"><span className="text-gray-500">要求：</span>{c.requirement}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {(c.words ?? []).map((w: any) => (
          <span key={w.w} className="text-sm bg-[#f7e9b8] px-2 py-0.5 rounded-sm">
            {w.w} {w.phonetic ?? ""} {w.pos} {w.zh}
          </span>
        ))}
      </div>
      <HiddenDetails label="苏格拉底追问">
        <ul className="text-sm list-disc pl-5 space-y-1">
          {(c.socratic ?? []).map((q: string, i: number) => (
            <li key={i}>{q}</li>
          ))}
        </ul>
      </HiddenDetails>
      <HiddenDetails label="五步支架">
        <ol className="text-sm list-decimal pl-5 space-y-1">
          {(c.steps ?? []).map((s: string, i: number) => (
            <li key={i}>{s}</li>
          ))}
        </ol>
      </HiddenDetails>
      <h3 className="font-bold mt-4">参考范文</h3>
      <div className="mt-2">
        <PlainReader
          text={c.sample}
          words={(c.words ?? []).map((w: any) => ({ w: w.w, pos: w.pos, zh: w.zh, phonetic: w.phonetic }))}
          showSpeakAll
        />
      </div>
      <HiddenDetails label="范文全文翻译">
        <p className="text-sm leading-7">{c.sampleZh}</p>
      </HiddenDetails>
      <HiddenDetails label="批改要点">
        <ul className="text-sm list-disc pl-5 space-y-1">
          {(c.points ?? []).map((p: string, i: number) => (
            <li key={i}>{p}</li>
          ))}
        </ul>
      </HiddenDetails>
    </article>
  );
}

export default function WritingPage() {
  // 7 天一周循环：今天是第几天（2026-12-02 是第 2 天）。
  // 当天那篇默认展开在首屏；其他 6 篇默认折叠，复习或超前学习时自己点开。
  const today = weekCycleDay();
  return (
    <div>
      <h1 className="text-3xl font-bold">写作篇</h1>
      <p className="lede mt-2">
        第三篇 · 写作：先立主干，再挂修饰。写作的底层逻辑和读长句是同一件事的正反面：读的时候拆到主干，写的时候从主干长出来。句子写不长、写不对，病根几乎都在主干还没立稳。
      </p>
      <div className="mt-3">
        <SourceCredit compact />
      </div>
      <p className="mt-3 text-gray-700">
        每日写作打卡：7 篇，按 A1–C2 分层。范文共 39 句（1 句为切分口径差，正文无缺失）。
      </p>
      <div className="space-y-6 mt-4">
        {WRITING_CHECKINS.map((c: any) =>
          c.day === today ? (
            <div key={c.day}>
              <p className="text-xs font-black tracking-[0.18em] text-[var(--accent)]">今天 · 第 {c.day} 天</p>
              <div className="mt-1">
                <CheckinArticle c={c} />
              </div>
            </div>
          ) : (
            <PastFold
              key={c.day}
              title={`第 ${c.day} 天（${c.date}）· ${c.title}（${c.level}）`}
              note="复习或超前学习：点“展开 ↓”看这篇打卡与范文，默认折叠。"
              headingClassName="font-bold text-base"
            >
              <CheckinArticle c={c} />
            </PastFold>
          )
        )}
      </div>
      <FeynmanBox refKey="writing" label="写作篇" />
    </div>
  );
}
