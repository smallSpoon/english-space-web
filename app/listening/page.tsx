import ListeningClient from "../../components/ListeningClient";
import { SourceCredit } from "../../components/SourceCredit";

export default function ListeningPage() {
  return (
    <div>
      <h1 className="text-3xl font-bold">听说篇</h1>
      <p className="lede mt-2">
        第八篇 · 听说：听说不是读写的附属品：耳朵有耳朵的关（连读、弱读、尾音），嘴有嘴的关（重音、停顿、时态尾音）。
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
