import Link from 'next/link'
import { IdeaList } from '@/components/capture/IdeaList'

export default function CapturePage() {
    return (
        <main className="min-h-screen px-8 lg:px-16 py-14 max-w-6xl mx-auto">
            <div className="flex items-center justify-between gap-4 mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-white">Capture</h1>
                    <p className="text-sm text-gray-400 mt-2">떠오르는 아이디어를 빠르게 모으고 고도화로 연결합니다.</p>
                </div>
                <Link href="/" className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-sm text-gray-200 transition-colors">
                    대시보드
                </Link>
            </div>

            <div className="bg-[#141416]/40 border border-white/10 rounded-2xl p-4">
                <IdeaList />
            </div>
        </main>
    )
}
