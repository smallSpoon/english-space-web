import "./globals.css";
import Nav from "../components/Nav";
import BackToTop from "../components/BackToTop";
import { AuthProvider } from "../lib/auth";
import { CreditLine } from "../components/SourceCredit";
import type { ReactNode } from "react";

export const metadata = {
  title: "英语学习空间",
  description: "从零基础到 C2 的系统英语学习空间：一词一谓、认人法、分级阅读、长难句、写作打卡、48 音标、艾宾浩斯复习。",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        <AuthProvider>
          <Nav />
          <main className="max-w-5xl mx-auto px-4 py-6">{children}</main>
          <footer className="max-w-5xl mx-auto px-4 pb-8 text-xs text-gray-500">
            英语学习空间 · 公开动态版 v0.3.0 · 文本内容已迁移、音频待迁移、每日07:30定时生成已接通（未上线实测）。
            <CreditLine />
            {" "}登录与保存需 Supabase Email 已启用（Dashboard 手动确认，未核实）。
          </footer>
          <BackToTop />
        </AuthProvider>
      </body>
    </html>
  );
}
