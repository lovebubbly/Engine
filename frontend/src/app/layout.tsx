import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { GlobalCaptureModal } from "@/components/capture/GlobalCaptureModal";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Engine - 풀스택 실행 시스템",
  description: "아이디어 캡처, 목표 분해, 실행을 하나로 연결합니다.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className="dark">
      <body className={`${inter.className} bg-[#0A0A0B] text-white min-h-screen antialiased`}>
        {children}
        <GlobalCaptureModal />
      </body>
    </html>
  );
}
