import SpeakButton from "../../components/SpeakButton";

export default function ListeningPage() {
  const text = "Attention is a garden. You choose what grows there.";
  return (
    <div>
      <h1 className="text-2xl font-bold">听说篇</h1>
      <p className="mt-2 text-gray-700">听力理解 + 跟读评估。听力原文逐句翻译，写作范文全文翻译。整句跟读、慢速跟读、全文朗读。</p>
      <article className="rounded border bg-white p-4 mt-4">
        <h2 className="font-bold">示例听力 · Attention Is a Garden（C1）</h2>
        <p className="mt-2">{text}</p>
        <div className="flex gap-2 mt-3">
          <SpeakButton text={text} label="🔊 点读整句" />
          <SpeakButton text={text} label="🔊 全文朗读" />
        </div>
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer font-bold">逐句翻译 ↓</summary>
          <p className="mt-2">注意力是一座花园，你选择让什么在里面生长。</p>
        </details>
      </article>
      <p className="mt-4 text-sm text-gray-500">完整 6 篇分级听力材料待从原空间迁移；跟读评分依赖浏览器语音识别，暂未接入。</p>
    </div>
  );
}
