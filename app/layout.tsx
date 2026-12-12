import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI 早报 · 每天值得一试",
  description: "把 AI 新消息，变成今天能试的新方法。视频制作、办公提效，每天只看值得的。",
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
