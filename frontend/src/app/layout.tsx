import type { Metadata } from "next";
import "./globals.css";
import { GlobalCaptureModal } from "@/components/capture/GlobalCaptureModal";
import { NavBar } from "@/components/NavBar";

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
    <html lang="ko" className="dark theme-transition">
      <body className="min-h-screen font-sans bg-[url('/background.png')] bg-background bg-cover bg-center md:bg-fixed text-foreground overflow-x-hidden antialiased">
        <div className="min-h-screen bg-background/60 backdrop-blur-[20px] transition-colors duration-500 flex flex-col pt-24">
          <NavBar />
          {children}
        </div>
        <GlobalCaptureModal />
      </body>
    </html>
  );
}
