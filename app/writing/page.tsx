import SpeakButton from "../../components/SpeakButton";

export default function WritingPage() {
  const model = "In the morning, I wake up at seven. I eat breakfast at home. I like bread and milk.";
  return (
    <div>
      <h1 className="text-2xl font-bold">写作篇</h1>
      <p className="mt-2 text-gray-700">每日写作打卡：给出当天重复运用的单词并附音标读音，7 篇按 A1–C2 分层。写作五步支架 + 费曼输出，参考范文默认隐藏。</p>
      <article className="rounded border bg-white p-4 mt-4">
        <h2 className="font-bold">示例范文 · My Morning（A1）</h2>
        <p className="mt-2">{model}</p>
        <div className="flex gap-2 mt-3">
          <SpeakButton text={model} label="🔊 全文朗读" />
        </div>
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer font-bold">参考范文与批改要点（默认隐藏）↓</summary>
          <p className="mt-2">必用词：morning /ˈmɔːnɪŋ/、wake、breakfast、bread、milk。句式：一般现在时 + 简单句。</p>
        </details>
      </article>
      <p className="mt-4 text-sm text-gray-500">完整 7 篇打卡与范文待从原空间迁移；整句读音后续接内置男声录音，当前为浏览器语音。</p>
    </div>
  );
}
