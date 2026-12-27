import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Savers — Perencanaan Tabungan & Asisten Keuangan AI",
  description:
    "Web UI & Vercel Middleware Gateway untuk Savers RESTful Web Service (UCP 2 Pengembangan Web Service).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased font-sans">
        {children}
      </body>
    </html>
  );
}
