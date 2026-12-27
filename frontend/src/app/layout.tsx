import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Savers — Platform Perencanaan Tabungan & Asisten Keuangan AI",
  description:
    "Aplikasi Web Resmi dan Vercel Middleware Gateway untuk Savers RESTful Web Service dengan integrasi PostgreSQL Supabase dan OpenRouter.ai.",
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
