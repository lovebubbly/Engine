import { Sparkles } from "lucide-react";
import { IdeaList } from "@/components/capture/IdeaList";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center pt-24 text-center">
      <div className="z-10 max-w-5xl w-full items-center justify-center text-sm flex flex-col gap-6 mb-16 px-4">
        <div className="flex items-center justify-center gap-3">
          <Sparkles className="w-8 h-8 text-[#6C5CE7]" />
          <h1 className="text-4xl font-bold tracking-tight">Engine</h1>
        </div>
        <p className="text-gray-400 text-lg max-w-lg">
          아이디어 캡처, 목표 분해, 실행을 하나로 연결하는 AI 풀스택 실행 시스템
        </p>

        <div className="mt-8 p-6 bg-[#141416]/50 border border-white/5 rounded-2xl w-full max-w-md shadow-2xl backdrop-blur-sm mx-auto">
          <h2 className="text-lg font-medium mb-4 text-left text-gray-200">💡 캡처를 시작하려면</h2>
          <div className="flex items-center gap-3 justify-center py-4 bg-black/40 rounded-xl border border-white/5">
            <kbd className="px-3 py-1.5 bg-white/10 rounded-lg text-sm font-semibold tracking-widest">⌘</kbd>
            <span className="text-gray-500 font-medium">+</span>
            <kbd className="px-3 py-1.5 bg-white/10 rounded-lg text-sm font-semibold">K</kbd>
          </div>
        </div>
      </div>

      {/* 캡처된 아이디어 피드 */}
      <IdeaList />
    </main>
  );
}
