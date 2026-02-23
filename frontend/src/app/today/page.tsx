'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Loader2 } from 'lucide-react'
import { DailyTimeline } from '@/components/planner/DailyTimeline'
import { apiUrl } from '@/lib/api'
import { useAuthIdentity } from '@/lib/auth'

export default function TodayPage() {
    const [refreshKey, setRefreshKey] = useState(0)
    const [generating, setGenerating] = useState(false)
    const [message, setMessage] = useState<string | null>(null)
    const { userId, accessToken } = useAuthIdentity()

    const generatePlan = async () => {
        if (!userId) {
            setMessage('로그인 후 플랜을 생성할 수 있습니다.')
            return
        }
        setGenerating(true)
        setMessage(null)
        try {
            const today = new Date().toISOString().split('T')[0]
            const res = await fetch(apiUrl('/api/daily/generate'), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
                },
                body: JSON.stringify({
                    user_id: userId,
                    energy_level: 'normal',
                    plan_date: today,
                }),
            })
            const data = await res.json()
            if (!res.ok) throw new Error(data?.detail || 'Plan generation failed')
            setMessage('오늘 플랜을 생성했습니다.')
            setRefreshKey((prev) => prev + 1)
        } catch (err) {
            console.error(err)
            setMessage('플랜 생성에 실패했습니다.')
        } finally {
            setGenerating(false)
        }
    }

    return (
        <main className="min-h-screen px-8 lg:px-16 py-14 max-w-5xl mx-auto">
            <div className="flex items-center justify-between gap-4 mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-white">Today</h1>
                    <p className="text-sm text-gray-400 mt-2">오늘 실행할 타임블록과 현재 진행 상황입니다.</p>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={generatePlan}
                        disabled={generating}
                        className="px-4 py-2 rounded-xl bg-[#6C5CE7] hover:bg-[#5A4BDB] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
                    >
                        {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : '오늘 플랜 생성'}
                    </button>
                    <Link href="/" className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-sm text-gray-200 transition-colors">
                        대시보드
                    </Link>
                </div>
            </div>

            {message && <p className="text-sm text-gray-400 mb-4">{message}</p>}
            <DailyTimeline refreshKey={refreshKey} />
        </main>
    )
}
