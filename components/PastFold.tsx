// 往期折叠（全站每日更新通用）：默认折叠，刷新后仍默认折叠，
// 不记展开状态、不自动展开、不主动推给用户。复习时用户自己点
// “展开 ↓”才看往期内容，再点“收起 ↑”收回。
//
// 样式标准 = 发音篇本质块 / 复盘页三节折叠（站内已有、已验收的那套）：
// 标题行 flex items-center gap-3 flex-wrap；按钮 ml-auto、圆角药丸
// rounded-full、border、px-3 py-1、text-xs、bg-white，手机 min-h 44px，
// 文字“展开 ↓ / 收起 ↑”（不加粗）；展开内容 mt-3。标题层级 text-lg。
// 不另发明样式，不在标题下堆“点展开看…”之类的说明文字（全站极简规则）。
// 唯一例外：/daily 的 Day 折叠按用户 2026-12-02 定好的红字“Day N”+
// 44px 圆圈按钮（circleButton），只用在那一处。
"use client";

import { useState, type ReactNode } from "react";

export default function PastFold({
  title,
  headingClassName = "font-bold text-lg",
  wrapperClassName = "",
  defaultOpen = false,
  circleButton = false,
  children,
}: {
  title: string;
  headingClassName?: string;
  wrapperClassName?: string;
  /** 默认折叠（false）。周循环里当天那期不走这个组件，直接展开渲染。 */
  defaultOpen?: boolean;
  /** 圆形展开按钮：只显示 ↓ / ↑ 的圆圈，不显示“展开 ↓”文字。 */
  circleButton?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={wrapperClassName}>
      <div className="flex items-center gap-3 flex-wrap">
        <h2 className={headingClassName}>{title}</h2>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-label={open ? "收起" : "展开"}
          className={circleButton
            ? "ml-auto flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full border bg-white text-base font-bold"
            : "ml-auto min-h-[44px] lg:min-h-0 rounded-full border px-3 py-1 text-xs bg-white"}
        >
          {circleButton ? (open ? "↑" : "↓") : (open ? "收起 ↑" : "展开 ↓")}
        </button>
      </div>
      {open && <div className="mt-3">{children}</div>}
    </div>
  );
}
