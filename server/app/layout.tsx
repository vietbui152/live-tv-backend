import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Bun Cha TV - Live Sports",
  description: "Xem truc tiep the thao",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className="h-full">
      <body className="min-h-full bg-[#0f0f23] text-white">{children}</body>
    </html>
  );
}
