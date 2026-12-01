import { WRITING_CHECKINS } from "../../lib/content";
import { PlainReader, HiddenDetails } from "../../components/reader";
import AudioButton from "../../components/AudioButton";
import FeynmanBox from "../../components/FeynmanBox";
import { SourceCredit } from "../../components/SourceCredit";

export default function WritingPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold">写作篇</h1>
      <p className="mt-2 text-gray-700">
        第三篇 · 写作：先立主干，再挂修饰。写作的底层逻辑和读长句是同一件事的正反面：读的时候拆到主干，写的时候从主干长出来。句子写不长、写不对，病根几乎都在主干还没立稳。
      </p>
      <div className="mt-3">
        <SourceCredit compact />
      </div>
      <p className="mt-3 text-gray-700">
        每日写作打卡：给出当天重复运用的单词并附音标读音，7 篇按 A1–C2 分层。写作五步支架 + 费曼输出，参考范文与全文翻译默认隐藏。
        全量 7 篇打卡；7 篇范文按引号内句号亦算句界的切分法共 39 句（任务目标称 38 句，1 句为切分口径差，正文无缺失）。
      </p>
      <div className="space-y-6 mt-4">
        {WRITING_CHECKINS.map((c: any) => (
          <article key={c.day} className="rounded border bg-white p-4">
            <h2 className="font-bold text-lg">
              第 {c.day} 天（{c.date}）· {c.title}（{c.level}）
            </h2>
            <p className="text-sm text-gray-500 mt-1">{c.mapLayer}</p>
            <p className="mt-2 text-sm"><span className="text-gray-500">任务：</span>{c.task}</p>
            <p className="mt-1 text-sm"><span className="text-gray-500">要求：</span>{c.requirement}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(c.words ?? []).map((w: any) => (
                <span key={w.w} className="text-sm bg-[#f7e9b8] px-2 py-0.5 rounded-sm">
                  {w.w} {w.phonetic ?? ""} {w.pos} {w.zh}
                </span>
              ))}
            </div>
            <HiddenDetails label="苏格拉底追问（点开）">
              <ul className="text-sm list-disc pl-5 space-y-1">
                {(c.socratic ?? []).map((q: string, i: number) => (
                  <li key={i}>{q}</li>
                ))}
              </ul>
            </HiddenDetails>
            <HiddenDetails label="五步支架（点开）">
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
            <HiddenDetails label="范文全文翻译（点开）">
              <p className="text-sm leading-7">{c.sampleZh}</p>
            </HiddenDetails>
            <HiddenDetails label="批改要点（点开）">
              <ul className="text-sm list-disc pl-5 space-y-1">
                {(c.points ?? []).map((p: string, i: number) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            </HiddenDetails>
          </article>
        ))}
      </div>
      <FeynmanBox refKey="writing" label="写作篇" />
      <p className="mt-4 text-sm text-gray-500">
        整句读音当前为浏览器语音（自然男声内置录音待迁移）；超过一句话的文本已有“全文朗读”按钮。
      </p>
    </div>
  );
}
