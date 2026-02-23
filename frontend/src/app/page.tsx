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

      {/* 4-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 xl:gap-8">

        {/* C1: Capture Feed (3 cols) */}
        <div className="lg:col-span-3 xl:col-span-3 flex flex-col gap-6 h-full">
          <div className="flex items-center justify-between pl-2">
            <h2 className="text-[17px] font-bold text-foreground flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-primary" /> Raw Ideas
            </h2>
          </div>
          <div className="flex-1 bg-card/60 backdrop-blur-md rounded-[24px] border border-border/50 p-4 sm:p-5 overflow-hidden flex flex-col shadow-sm">
            <div className="h-[750px] overflow-y-auto pr-2 custom-scrollbar">
              <IdeaList />
            </div>
          </div>
        </div>

        {/* C2: Goal Architect (4 cols) */}
        <div className="lg:col-span-4 xl:col-span-4 flex flex-col gap-6">
          <section className="flex flex-col h-full">
            <h2 className="text-[17px] font-bold text-foreground mb-4 flex items-center gap-2.5 pl-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Goal Architect
            </h2>
            <ChatInterface />
          </section>
        </div>

        {/* C3: Hierarchy (2 cols) & Execution (3 cols) -> merged horizontally or stacked. Let's stack them for C3 */}
        <div className="lg:col-span-3 xl:col-span-3 flex flex-col gap-8">
          <section>
            <h2 className="text-[17px] font-bold text-foreground mb-4 flex items-center gap-2.5 pl-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Hierarchy
            </h2>
            <GoalTree />
          </section>
          <section className="flex-1 mt-4">
            <DailyTimeline />
          </section>
        </div>

        {/* C4: Engine Push Dashboard (2 cols) */}
        <div className="lg:col-span-2 xl:col-span-2 flex flex-col gap-6">
          <section>
            <h2 className="text-[17px] font-bold text-foreground mb-4 flex items-center gap-2.5 pl-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" /> Engine Push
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
