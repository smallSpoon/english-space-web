"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/auth";

// Home-page closed-loop badge: how many review items are due today.
// Logged out (or Supabase unconfigured) it shows the loop entry instead
// of a fake count.
export default function DueTodayBadge() {
  const { user } = useAuth();
  const [due, setDue] = useState<number | null>(null);

  useEffect(() => {
    if (!supabase || !user) { setDue(null); return; }
    const today = new Date();
    const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    supabase
      .from("review_items")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .lte("due_at", iso)
      .then(({ count, error }) => {
        if (!error) setDue(count ?? 0);
      });
  }, [user]);

  if (!user) {
    return (
      <p className="text-sm text-gray-600">
        复习闭环：<Link href="/login" className="underline">登录后</Link>按艾宾浩斯 1/2/4/7/15/30 天排今日到期复习，错题两连对出本。{" "}
        <Link href="/review" className="underline">去复习·错题 →</Link>
      </p>
    );
  }
  return (
    <p className="text-sm text-gray-600">
      复习闭环：今日到期 <Link href="/review" className="underline font-bold text-black">{due === null ? "…" : `${due} 项`}</Link>
      {" "}（艾宾浩斯 1/2/4/7/15/30 天，错题两连对出本）。{" "}
      <Link href="/review" className="underline">开始复习 →</Link>
    </p>
  );
}
