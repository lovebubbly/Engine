import Link from 'next/link'
import { ChatInterface } from '@/components/planner/ChatInterface'

export default function ChatPage() {
    return (
        <main className="min-h-screen px-8 lg:px-16 py-14 max-w-5xl mx-auto">
            <div className="flex items-center justify-between gap-4 mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-white">Goal Architect Chat</h1>
                    <p className="text-sm text-gray-400 mt-2">대화로 목표를 구체화하고 계획을 확정합니다.</p>
                </div>
                <Link href="/" className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-sm text-gray-200 transition-colors">
                    대시보드
                </Link>
            </div>

            <ChatInterface />
        </main>
    )
}
