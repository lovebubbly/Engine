import { ChatInterface } from '@/components/planner/ChatInterface'
import { GoalTree } from '@/components/planner/GoalTree'
import { DailyTimeline } from '@/components/planner/DailyTimeline'

export default function PlannerPage() {
    return (
        <main className="min-h-screen px-4 py-6 sm:px-6 sm:py-8 lg:px-12 lg:py-12 flex flex-col gap-8 lg:gap-12 max-w-7xl mx-auto overflow-x-hidden">
            <div className="text-center mb-2 sm:mb-4">
                <h1 className="text-3xl sm:text-4xl font-bold text-white mb-3">Engine Planner</h1>
                <p className="text-sm sm:text-base text-gray-400">목표를 구체화하고 오늘 당장 해야 할 일로 분해합니다.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
                {/* Left Column: Chat & Goals */}
                <div className="flex flex-col gap-8 lg:gap-12 min-w-0">
                    <section>
                        <h2 className="text-lg sm:text-xl font-bold text-white mb-4 sm:mb-6">1. Goal Architect</h2>
                        <ChatInterface />
                    </section>

                    <section>
                        <h2 className="text-lg sm:text-xl font-bold text-white mb-4 sm:mb-6">2. Goal Hierarchy</h2>
                        <GoalTree />
                    </section>
                </div>

                {/* Right Column: execution Timeline */}
                <div className="flex flex-col min-w-0">
                    <section className="lg:sticky lg:top-8">
                        <DailyTimeline />
                    </section>
                </div>
            </div>
        </main>
    )
}
