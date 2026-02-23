import { Sparkles, Settings } from "lucide-react";
import Link from 'next/link';
import { IdeaList } from "@/components/capture/IdeaList";
import { ChatInterface } from "@/components/planner/ChatInterface";
import { GoalTree } from "@/components/planner/GoalTree";
import { DailyTimeline } from "@/components/planner/DailyTimeline";
import { NagFeed } from "@/components/push/NagFeed";
import { StreakBoard } from "@/components/push/StreakBoard";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col pt-16 pb-24 px-8 lg:px-16 w-full max-w-[1700px] mx-auto">

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12 border-b border-white/10 pb-8">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-[#6C5CE7]/10 rounded-xl border border-[#6C5CE7]/20">
            <Sparkles className="w-8 h-8 text-[#6C5CE7]" />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white leading-tight">Engine Dashboard</h1>
            <p className="text-gray-400 text-sm mt-1">
              아이디어 캡처, 목표 분해, 실행을 하나로 연결하는 AI 풀스택 시스템
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <Link href="/onboarding" className="px-3 py-2 bg-[#141416]/50 hover:bg-white/10 border border-white/10 rounded-xl text-sm text-gray-200 transition-colors">
            Onboarding
          </Link>
          <Link href="/capture" className="px-3 py-2 bg-[#141416]/50 hover:bg-white/10 border border-white/10 rounded-xl text-sm text-gray-200 transition-colors">
            Capture
          </Link>
          <Link href="/today" className="px-3 py-2 bg-[#141416]/50 hover:bg-white/10 border border-white/10 rounded-xl text-sm text-gray-200 transition-colors">
            Today
          </Link>
          <Link href="/analytics" className="px-3 py-2 bg-[#141416]/50 hover:bg-white/10 border border-white/10 rounded-xl text-sm text-gray-200 transition-colors">
            Analytics
          </Link>
          <div className="flex items-center gap-2 bg-[#141416]/50 border border-white/5 py-3 px-5 rounded-2xl shadow-xl backdrop-blur-md">
            <span className="text-sm font-medium text-gray-300">💡 캡처:</span>
            <kbd className="px-2.5 py-1 bg-white/10 rounded-lg text-sm font-bold tracking-widest text-white shadow-sm border border-white/10">⌘</kbd>
            <span className="text-gray-500 font-medium">+</span>
            <kbd className="px-2.5 py-1 bg-white/10 rounded-lg text-sm font-bold tracking-widest text-white shadow-sm border border-white/10">K</kbd>
          </div>
          <Link href="/settings" className="p-3 bg-[#141416]/50 hover:bg-[#6C5CE7]/20 border border-white/5 hover:border-[#6C5CE7]/50 rounded-2xl transition-all group">
            <Settings className="w-5 h-5 text-gray-400 group-hover:text-[#6C5CE7]" />
          </Link>
        </div>
      </div>

      {/* 4-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 xl:gap-6">

        {/* C1: Capture Feed (3 cols) */}
        <div className="lg:col-span-3 xl:col-span-3 flex flex-col gap-6 h-full">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#6C5CE7]" /> Raw Ideas
            </h2>
          </div>
          <div className="flex-1 bg-[#141416]/30 rounded-2xl border border-white/5 p-4 overflow-hidden flex flex-col">
            <div className="h-[750px] overflow-y-auto pr-2 custom-scrollbar">
              <IdeaList />
            </div>
          </div>
        </div>

        {/* C2: Goal Architect (4 cols) */}
        <div className="lg:col-span-4 xl:col-span-4 flex flex-col gap-8">
          <section className="flex flex-col h-full">
            <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#00b894]" /> Goal Architect
            </h2>
            <ChatInterface />
          </section>
        </div>

        {/* C3: Hierarchy (2 cols) & Execution (3 cols) -> merged horizontally or stacked. Let's stack them for C3 */}
        <div className="lg:col-span-3 xl:col-span-3 flex flex-col gap-8">
          <section>
            <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#fdcb6e]" /> Hierarchy
            </h2>
            <GoalTree />
          </section>
          <section className="flex-1 mt-4">
            <DailyTimeline />
          </section>
        </div>

        {/* C4: Engine Push Dashboard (2 cols) */}
        <div className="lg:col-span-2 xl:col-span-2 flex flex-col gap-8">
          <section>
            <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse" /> Engine Push
            </h2>
            <div className="flex flex-col gap-6">
              <StreakBoard />
              <NagFeed />
            </div>
          </section>
        </div>

      </div>
    </main>
  );
}
