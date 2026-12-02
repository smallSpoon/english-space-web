// 往期折叠（全站每日更新通用）：默认折叠，刷新后仍默认折叠，
// 不记展开状态、不自动展开、不主动推给用户。复习时用户自己点
// “展开 ↓”才看往期内容，再点“收起 ↑”收回。按钮样式照搬发音篇
// 本质块 / 复盘页已有的折叠按钮（手机 44px 点按高）。
"use client";

import { useState, type ReactNode } from "react";

export default function PastFold({
  title,
  note,
  headingClassName = "font-bold text-xl",
  wrapperClassName = "",
  defaultOpen = false,
  circleButton = false,
  children,
}: {
  title: string;
  note?: string;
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
            : "ml-auto min-h-[44px] lg:min-h-0 rounded-full border px-3 py-1 text-xs font-bold bg-white"}
        >
          {circleButton ? (open ? "↑" : "↓") : (open ? "收起 ↑" : "展开 ↓")}
        </button>
      </div>
      {note && <p className="mt-1 text-xs text-[var(--dim)]">{note}</p>}
      {open && <div className="mt-3">{children}</div>}
    </div>
  );
}
