import type { Metadata } from "next";
import Script from "next/script";

export const metadata: Metadata = {
  title: "關西，沿途收藏｜四人旅行手帖・範例",
  description: "四位旅伴的 2037 關西旅行。出發準備、九天行程、照片回憶與共同旅費帳本。",
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-Hant">
      <head><link rel="stylesheet" href="/styles.css" /><link rel="stylesheet" href="/prep.css" /><link rel="stylesheet" href="/ledger.css" /><link rel="stylesheet" href="/journal.css" /><link rel="stylesheet" href="/restaurant-votes.css" /></head>
      <body>
        {children}
        <Script src="/data.js" strategy="beforeInteractive" />
        <Script src="/prep.js" strategy="beforeInteractive" />
        <Script src="/ledger-math.js" strategy="beforeInteractive" />
        <Script src="/app.js" strategy="afterInteractive" />
        <Script src="/ledger.js" strategy="afterInteractive" />
        <Script src="/journal.js" strategy="afterInteractive" />
        <Script src="/restaurant-votes.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
