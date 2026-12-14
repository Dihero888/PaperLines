import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "拾句 · 论文摘录库",
  description: "收藏论文里的好句，随时回顾、检索和导出。",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">{children}</body>
    </html>
  );
}
