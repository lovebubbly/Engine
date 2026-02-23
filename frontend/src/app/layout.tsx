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
      <body className="min-h-screen font-sans bg-[#09090b] text-foreground overflow-x-hidden antialiased selection:bg-primary/30">
        {/* Animated Mesh Gradient Background */}
        <div className="fixed inset-0 min-h-screen w-full -z-10 overflow-hidden pointer-events-none">
          <div className="absolute top-[-20%] left-[-10%] w-[70vw] h-[70vw] max-w-[1000px] max-h-[1000px] bg-primary/20 rounded-full blur-[120px] mix-blend-screen animate-pulse" style={{ animationDuration: '12s' }} />
          <div className="absolute bottom-[-20%] right-[-10%] w-[60vw] h-[60vw] max-w-[800px] max-h-[800px] bg-purple-500/15 rounded-full blur-[140px] mix-blend-screen" />
        </div>
        <div className="min-h-screen transition-colors duration-500 flex flex-col pt-24 bg-transparent z-0 relative">
          <NavBar />
          {children}
        </div>
        <GlobalCaptureModal />
      </body>
    </html>
  );
}
