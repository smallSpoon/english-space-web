"use client";

import { useCallback, useEffect, useState} from "react";
import { supabase} from "../lib/supabase";
import { useAuth} from "../lib/auth";
import { VoiceInput, VoiceTextarea} from "./VoiceInput";
import { FEYNMAN_CRITERIA, PILLAR_EXTRAS, TOPIC_EXTRAS} from "../lib/content";

const APP_MARK = "";
const REF_MARK = "";

function composeBody(body: string, application: string, reference: string, stuck: string, score: number) {
let out = body.trim();
if (application.trim()) out += `\n\n${APP_MARK}\n${application.trim()}`;
if (reference.trim()) out += `\n\n${REF_MARK}\n${reference.trim()}`;
if (stuck.trim()) out += `\n${stuck.trim()}`;
out += `\n${score}/4`;
return out;
}

function parseBody(composed: string) {
const appIdx = composed.indexOf(APP_MARK);
const refIdx = composed.indexOf(REF_MARK);
let body = composed;
let application = "";
let reference = "";
if (appIdx >= 0 && (refIdx < 0 || appIdx < refIdx)) {
body = composed.slice(0, appIdx).trim();
const appEnd = refIdx >= 0? refIdx: composed.length;
application = composed.slice(appIdx + APP_MARK.length, appEnd).trim();
}
if (refIdx >= 0) {
if (appIdx < 0) body = composed.slice(0, refIdx).trim();
reference = composed.slice(refIdx + REF_MARK.length).trim();
}
return { body, application, reference};
}

type Saved = {
id: string;
title: string;
body: string;
application: string;
reference: string;
rating: number | null;
created_at: string;
};

/**
* Feynman output box — the original space's OutputBox, kept as-is:
* template (大白话 → 例子 → 易错 → 连接）, "回头补" stuck field,
* 4-point self-check (FEYNMAN_CRITERIA), save to notes (kind=feynman)
* AND outputs. 实际运用 / 参考学习答案 are part of the saved output
* but shown only inside a collapsed <details> — hidden by default.
* Below the box, the pillar/topic reference material (PILLAR_EXTRAS /
* TOPIC_EXTRAS) is also collapsed by default: open it only after you
* have explained it yourself.
*/
export default function FeynmanBox({
refKey,
label,
pillar,
idKey,
}: {
refKey: string;
label: string;
pillar?: string;
idKey?: string;
}) {
const { user} = useAuth();
const [title, setTitle] = useState("");
const [body, setBody] = useState("");
const [application, setApplication] = useState("");
const [reference, setReference] = useState("");
const [stuck, setStuck] = useState("");
const [checks, setChecks] = useState<boolean[]>([false, false, false, false]);
const [saved, setSaved] = useState<Saved[]>([]);
const [msg, setMsg] = useState("");
const [error, setError] = useState("");
const [busy, setBusy] = useState(false);

const extra = (idKey? TOPIC_EXTRAS[idKey]: undefined)?? PILLAR_EXTRAS[pillar?? refKey]?? PILLAR_EXTRAS.grammar;
const score = checks.filter(Boolean).length;

const load = useCallback(async () => {
if (!supabase ||!user) { setSaved([]); return;}
const { data: notes, error: nErr} = await supabase
.from("notes")
.select("id,title,body,created_at")
.eq("user_id", user.id)
.eq("kind", "feynman")
.eq("ref_key", refKey)
.order("created_at", { ascending: false});
if (nErr) { setError(`读取已保存输出失败：${nErr.message}`); return;}
const { data: outs} = await supabase
.from("outputs")
.select("body,self_rating")
.eq("user_id", user.id)
.eq("kind", "feynman")
.eq("ref_key", refKey);
const byBody = new Map((outs?? []).map((o: any) => [o.body as string, o.self_rating as number | null]));
setSaved(
(notes?? []).map((n: any) => {
const p = parseBody(n.body?? "");
return {
id: n.id,
title: n.title?? "",
body: p.body,
application: p.application,
reference: p.reference,
rating: byBody.get(n.body?? "")?? null,
created_at: n.created_at,
};
})
);
}, [user, refKey]);

useEffect(() => { load();}, [load]);

const save = async () => {
setError("");
setMsg("");
if (!supabase) { setError("Supabase 未配置，无法保存。请先按 README 接通 Supabase。"); return;}
if (!user) { setError("请先登录再保存费曼输出。"); return;}
if (!title.trim() ||!body.trim()) { setError("先照模板写：①大白话 ②例子 ③易错 ④连接，哪怕每项只有一句。"); return;}
setBusy(true);
const composed = composeBody(body, application, reference, stuck, score);
const { error: nErr} = await supabase.from("notes").insert({
user_id: user.id, kind: "feynman", title: title.trim(), body: composed, ref_key: refKey,
});
if (nErr) { setError(`保存到 notes 失败：${nErr.message}`); setBusy(false); return;}
const { error: oErr} = await supabase.from("outputs").insert({
user_id: user.id, kind: "feynman", ref_key: refKey, body: composed, self_rating: score >= 1 ? score : null,
});
if (oErr) { setError(`已存入 notes，但保存到 outputs 失败：${oErr.message}`); setBusy(false); return;}
setMsg("已保存到 notes 与 outputs。");
setTitle(""); setBody(""); setApplication(""); setReference(""); setStuck("");
setChecks([false, false, false, false]);
setBusy(false);
load();
};

return (
<section className="rounded border bg-white p-4 mt-6">
<h2 className="font-bold">费曼输出 · {label}</h2>
<p className="mt-1 text-sm text-gray-600">
模板：①它到底在解决什么问题（一句大白话）→ ②打个比方或举个例子 → ③最容易搞错的地方 → ④它和前面哪一课连上了。
先自己讲给零基础的人听，再对照。实际运用与参考学习答案填在下面，保存后默认折叠、点开才显示。
</p>
{!user && (
<p className="mt-2 text-sm text-gray-600">
未登录：费曼输出不会被保存。<a href="/login" className="underline">去登录 →</a>
</p>
)}
<div className="mt-3 space-y-2">
<VoiceInput
value={title}
onValueChange={setTitle}
ariaLabel="费曼输出标题"
placeholder="标题：这篇我讲清了什么？"
className="w-full rounded border px-3 py-2 text-sm"
/>
<VoiceTextarea
value={body}
onValueChange={setBody}
ariaLabel="费曼输出正文"
rows={4}
placeholder="正文：用大白话讲给零基础的人听，讲不清处标出来回头补。"
className="w-full rounded border px-3 py-2 text-sm"
/>
<VoiceTextarea
value={application}
onValueChange={setApplication}
ariaLabel="实际运用"
rows={2}
placeholder="实际运用（可选）：这个知识在真实场景里怎么用？"
className="w-full rounded border px-3 py-2 text-sm"
/>
<VoiceTextarea
value={reference}
onValueChange={setReference}
ariaLabel="参考学习答案"
rows={2}
placeholder="参考学习答案（可选）：自己讲完后用来对照的参考讲法，先写、保存后默认隐藏。"
className="w-full rounded border px-3 py-2 text-sm"
/>
<VoiceInput
value={stuck}
onValueChange={setStuck}
ariaLabel="回头补"
placeholder="回头补（可选）：哪一点讲不清，留给以后补？"
className="w-full rounded border px-3 py-2 text-sm"
/>
<div className="rounded border border-dashed p-3">
<p className="text-sm font-bold">自评（四关）：</p>
<div className="mt-1 space-y-1">
{FEYNMAN_CRITERIA.map((c, i) => (
<label key={c} className="flex items-center gap-2 text-sm">
<input
type="checkbox"
aria-label={`自评：${c}`}
checked={checks[i]?? false}
onChange={(e) => { const n = [...checks]; n[i] = e.target.checked; setChecks(n);}}
className="h-4 w-4 accent-[#C8432B]"
/>
{c}
</label>
))}
</div>
<p className="mt-1 text-sm font-bold">
自评：{score} / 4{" "}
{score === 4? "· 四关全过，可以教别人了": score >= 2? "· 过半，补上没勾的那关再保存": "· 先别急着保存，回到逻辑再看一遍"}
</p>
</div>
<button onClick={save} disabled={busy} className="rounded bg-black text-white px-4 py-2 text-sm disabled:opacity-50">
{busy? "保存中…": "保存费曼输出"}
</button>
{msg && <p className="text-sm text-green-700">{msg}</p>}
{error && <p className="text-sm text-red-700" role="alert">{error}</p>}
</div>
{extra && (
<div className="mt-4 space-y-2">
<div className="rounded-lg border border-dashed">
<details>
<summary className="cursor-pointer px-3 py-2 text-left text-[13px] font-bold">🛠 实际运用（先自己讲完再点开）</summary>
<ul className="list-disc space-y-1 px-5 pb-3 text-[13px] leading-relaxed text-gray-600">
{(extra.apply?? []).map((a: string) => (
<li key={a}>{a}</li>
))}
</ul>
</details>
</div>
<div className="rounded-lg border border-dashed border-[#9A7414]">
<details>
<summary className="cursor-pointer px-3 py-2 text-left text-[13px] font-bold text-[#9A7414]">📖 参考学习答案（对照找差距，默认隐藏）</summary>
<p className="px-3 pb-3 text-[13px] leading-relaxed text-gray-600">{extra.reference}</p>
</details>
</div>
</div>
)}
{saved.length > 0 && (
<div className="mt-4">
<h3 className="font-bold text-sm">已保存的输出（{saved.length}）</h3>
<div className="mt-2 space-y-3">
{saved.map((s) => (
<article key={s.id} className="rounded border p-3 text-sm">
<p>
<span className="font-bold">{s.title}</span>
{s.rating!== null && <span className="text-gray-500"> · 自评 {s.rating}/4</span>}
<span className="text-gray-400"> · {new Date(s.created_at).toLocaleString("zh-CN")}</span>
</p>
<p className="mt-1 whitespace-pre-wrap">{s.body}</p>
{(s.application || s.reference) && (
<details className="mt-2">
<summary className="cursor-pointer text-gray-400">
实际运用与参考学习答案（默认隐藏，点开对照）
</summary>
{s.application && <p className="mt-2 whitespace-pre-wrap">实际运用：{s.application}</p>}
{s.reference && <p className="mt-1 whitespace-pre-wrap">参考学习答案：{s.reference}</p>}
</details>
)}
</article>
))}
</div>
</div>
)}
</section>
);
}
