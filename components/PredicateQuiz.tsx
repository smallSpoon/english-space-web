"use client";

import { useState } from "react";
import { QUIZZES } from "../lib/content";
import AudioButton from "./AudioButton";
import { TappableText } from "./reader";

// 谓语自测：原空间语法篇的 QUIZZES（4 题），找一句话里唯一的谓语。
export default function PredicateQuiz() {
  const [picks, setPicks] = useState<Record<number, number>>({});
  return (
    <div className="space-y-3">
      {QUIZZES.map((q: any, qi: number) => (
        <article key={qi} className="rounded border bg-white p-4">
          <p className="en text-sm leading-relaxed"><TappableText text={q.sentence} /></p>
          <div className="flex gap-2 mt-2">
            <AudioButton text={q.sentence} label="🔊 点读整句" />
          </div>
          <p className="mt-1 text-sm font-bold">这句的谓语是哪个？</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {q.options.map((op: string, oi: number) => {
              const picked = picks[qi] === oi;
              return (
                <button
                  key={oi}
                  type="button"
                  onClick={() => setPicks({ ...picks, [qi]: oi })}
                  className={`en rounded-full px-3 py-1.5 text-xs font-bold ${picked && oi === q.answer ? "bg-green-700 text-white" : picked ? "bg-[#C8432B] text-white" : "border border-gray-300 bg-white"}`}
                >
                  {op}
                </button>
              );
            })}
          </div>
          {picks[qi] !== undefined && (
            <p className="mt-2 text-sm text-gray-700">
              {picks[qi] === q.answer ? "✓ 对了。" : "✗ 不对，再想想：哪个词带时态、能变否定和疑问？"}
              {q.explain}
            </p>
          )}
        </article>
      ))}
    </div>
  );
}
