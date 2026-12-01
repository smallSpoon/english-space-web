import "./globals.css";
import Nav from "../components/Nav";
import type { ReactNode } from "react";

export const metadata = {
  title: "英语学习空间",
  description: "从零基础到 C2 的系统英语学习空间：一词一谓、认人法、分级阅读、长难句、写作打卡、48 音标、艾宾浩斯复习。",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        <Nav />
        <main className="max-w-5xl mx-auto px-4 py-6">{children}</main>
        <footer className="max-w-5xl mx-auto px-4 pb-8 text-xs text-gray-500">
          英语学习空间 · 公开动态版骨架 v0.1.0 · 内容示例来自原 Muse 空间，完整内容待迁移。
        </footer>
      </body>
    </html>
  );
}
