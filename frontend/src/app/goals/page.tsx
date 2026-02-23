import Link from 'next/link'
import { GoalTree } from '@/components/planner/GoalTree'

export default function GoalsPage() {
    return (
        <main className="min-h-screen px-8 lg:px-16 py-14 max-w-6xl mx-auto">
            <div className="flex items-center justify-between gap-4 mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-white">Goals</h1>
                    <p className="text-sm text-gray-400 mt-2">아이디어에서 승격된 목표 트리를 한눈에 확인합니다.</p>
                </div>
                <Link href="/" className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-sm text-gray-200 transition-colors">
                    대시보드
                </Link>
            </div>

            <GoalTree />
        </main>
    )
}
