import { ChatInterface } from '@/components/planner/ChatInterface'
import { GoalTree } from '@/components/planner/GoalTree'
import { DailyTimeline } from '@/components/planner/DailyTimeline'

export default function PlannerPage() {
    return (
        <main className="min-h-screen p-8 lg:p-16 flex flex-col gap-16 max-w-7xl mx-auto">
            <div className="text-center mb-8">
                <h1 className="text-4xl font-bold text-white mb-4">Engine Planner</h1>
                <p className="text-gray-400">목표를 구체화하고 오늘 당장 해야 할 일로 분해합니다.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                {/* Left Column: Chat & Goals */}
                <div className="flex flex-col gap-12">
                    <section>
                        <h2 className="text-xl font-bold text-white mb-6">1. Goal Architect</h2>
                        <ChatInterface />
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-white mb-6">2. Goal Hierarchy</h2>
                        <GoalTree />
                    </section>
                </div>

                {/* Right Column: execution Timeline */}
                <div className="flex flex-col">
                    <section className="sticky top-8">
                        <DailyTimeline />
                    </section>
                </div>
            </div>
        </main>
    )
}
