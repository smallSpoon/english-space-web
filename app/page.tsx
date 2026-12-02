// 首页图就是玩一玩（2026-12-02 用户要求）：打开网站第一眼就是词团，
// 往下翻才是总纲介绍。词团本身还是 /words/graph 那一页（导航栏
// “玩一玩”照常进），这里直接复用同一组件，两处是同一份代码。
import { SourceCredit } from "../components/SourceCredit";
import DueTodayBadge from "../components/DueTodayBadge";
import WordGraphPage from "./words/graph/page";

export default function Home() {
  return (
    <div>
      <WordGraphPage />

      <h1 className="text-3xl font-bold">英语学习空间</h1>
      <div className="mt-3">
        <SourceCredit />
      </div>
      <div className="mt-3">
        <DueTodayBadge />
      </div>
    </div>
  );
}
