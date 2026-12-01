import ListeningClient from "../../components/ListeningClient";
import { SourceCredit } from "../../components/SourceCredit";

export default function ListeningPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold">听说篇</h1>
      <p className="mt-2 text-gray-700">
        第八篇 · 听说：听说不是读写的附属品：耳朵有耳朵的关（连读、弱读、尾音），嘴有嘴的关（重音、停顿、时态尾音）。本篇和读写共用同一批材料——听力文本来自日常场景与研究报道体裁，长难句既拆给眼睛看，也读给嘴练；发音篇 48 个音素的单音录音是这里的底层工具。
      </p>
      <div className="mt-3">
        <SourceCredit compact />
      </div>
      <div className="mt-4">
        <ListeningClient />
      </div>
    </div>
  );
}
