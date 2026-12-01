"use client";

import { useState } from "react";
import { supabase, isSupabaseConfigured } from "../../lib/supabase";
import { useAuth } from "../../lib/auth";

export default function LoginPage() {
  const { user, loading, signOut } = useAuth();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError("");
    setMsg("");
    if (!supabase) {
      setError("Supabase 未配置：本地没有 .env.local，无法登录。Vercel 上已配环境变量，上线后可用。");
      return;
    }
    if (!email.includes("@") || password.length < 6) {
      setError("请输入有效邮箱，密码至少 6 位。");
      return;
    }
    setBusy(true);
    if (mode === "signup") {
      const { data, error: e } = await supabase.auth.signUp({ email, password });
      if (e) {
        setError(`注册失败：${e.message}。若提示邮件未确认或 Provider 未启用，请检查 Supabase Dashboard → Authentication → Providers 是否启用了 Email（需手动开启，未核实）。`);
      } else if (data.user) {
        const { error: pErr } = await supabase
          .from("profiles")
          .upsert({ id: data.user.id, display_name: email.split("@")[0] });
        if (pErr) setError(`注册成功，但创建 profiles 行失败：${pErr.message}`);
        else setMsg("注册成功。已为你创建 profiles 行；若 Supabase 开启了邮箱确认，请先去邮箱确认后再登录。");
      } else {
        setMsg("注册请求已提交。若开启了邮箱确认，请去邮箱确认后再登录。");
      }
    } else {
      const { data, error: e } = await supabase.auth.signInWithPassword({ email, password });
      if (e) {
        setError(`登录失败：${e.message}。若提示 Email provider 未启用，请在 Supabase Dashboard → Authentication → Providers 手动开启 Email（未核实是否已启用）。`);
      } else if (data.user) {
        const { error: pErr } = await supabase
          .from("profiles")
          .upsert({ id: data.user.id, display_name: email.split("@")[0] });
        if (pErr) setError(`登录成功，但同步 profiles 行失败：${pErr.message}`);
        else setMsg("登录成功，profiles 已同步。");
      }
    }
    setBusy(false);
  };

  return (
    <div>
      <h1 className="text-2xl font-bold">登录 / 注册</h1>
      <p className="mt-2 text-sm text-gray-700">
        用邮箱 + 密码登录后，单词进度、复习、错题、笔记与费曼输出才会真正保存到 Supabase（你的账号下）。
        Supabase 状态：{isSupabaseConfigured ? "已配置" : "未配置（本地）"}。
      </p>
      <p className="mt-1 text-sm text-gray-500">
        注意：Email 登录需在 Supabase Dashboard → Authentication → Providers 确认 Email 已启用；如未启用请手动开启，否则登录会失败。本站无法访问 Dashboard，未核实 Email 是否已启用。
      </p>

      {loading ? (
        <p className="mt-4 text-sm">加载登录状态…</p>
      ) : user ? (
        <div className="rounded border bg-white p-4 mt-4">
          <p className="text-sm">已登录：{user.email}</p>
          <p className="text-sm text-gray-500 mt-1">用户 ID：{user.id}</p>
          <button onClick={signOut} className="mt-3 rounded bg-black text-white px-4 py-2 text-sm">
            退出登录
          </button>
        </div>
      ) : (
        <div className="rounded border bg-white p-4 mt-4 space-y-2 max-w-md">
          <div className="flex gap-2 text-sm">
            <button onClick={() => setMode("login")} className={`rounded-full border px-3 py-1 ${mode === "login" ? "bg-black text-white" : "bg-white"}`}>登录</button>
            <button onClick={() => setMode("signup")} className={`rounded-full border px-3 py-1 ${mode === "signup" ? "bg-black text-white" : "bg-white"}`}>注册</button>
          </div>
          <input className="w-full rounded border px-3 py-2 text-sm" type="email" placeholder="邮箱" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className="w-full rounded border px-3 py-2 text-sm" type="password" placeholder="密码（至少 6 位）" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button onClick={submit} disabled={busy} className="rounded bg-black text-white px-4 py-2 text-sm disabled:opacity-50">
            {busy ? "处理中…" : mode === "login" ? "登录" : "注册"}
          </button>
          {msg && <p className="text-sm text-green-700">{msg}</p>}
          {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
        </div>
      )}
    </div>
  );
}
