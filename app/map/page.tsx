import { FRAMEWORK_LAYERS } from "../../lib/data";

export default function MapPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold">框架地图</h1>
      <p className="mt-2 text-gray-700">从零基础概念逐层到进阶，每个节点有大白话解释、例子、易混点和自测。</p>
      <div className="mt-4 space-y-3">
        {FRAMEWORK_LAYERS.map((l) => (
          <div key={l.level} className="rounded border bg-white p-4">
            <div className="text-sm text-gray-500">{l.level}</div>
            <div className="font-bold">{l.title}</div>
            <p className="text-sm text-gray-600 mt-1">{l.desc}</p>
          </div>
        ))}
      </div>
      <p className="mt-4 text-sm text-gray-500">完整 12 个节点与跨层链接待从原空间迁移（见 README）。</p>
    </div>
  );
}
