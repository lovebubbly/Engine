'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Loader2, RefreshCcw } from 'lucide-react'
import { apiUrl } from '@/lib/api'
import { useAuthIdentity } from '@/lib/auth'

type Funnel = {
    ideas_captured: number
    ideas_promoted: number
    goals_active: number
    tasks_created: number
    tasks_completed: number
    avg_estimation_accuracy?: number | null
}

type DigestSummary = {
    week_start: string
    week_end: string
    ideas_captured: number
    goals_created: number
    tasks_completed: number
}

export default function AnalyticsPage() {
    const [loading, setLoading] = useState(true)
    const [snapshotSaving, setSnapshotSaving] = useState(false)
    const [funnel, setFunnel] = useState<Funnel | null>(null)
    const [digest, setDigest] = useState<DigestSummary | null>(null)
    const [message, setMessage] = useState<string | null>(null)
    const { userId, accessToken, loading: authLoading } = useAuthIdentity()

    const completionRate = useMemo(() => {
        if (!funnel || funnel.tasks_created === 0) return 0
        return Math.round((funnel.tasks_completed / funnel.tasks_created) * 100)
    }, [funnel])

    const load = useCallback(async () => {
        if (!userId) {
            setLoading(false)
            setFunnel(null)
            setDigest(null)
            setMessage('로그인 후 분석 데이터를 볼 수 있습니다.')
            return
        }
        setLoading(true)
        setMessage(null)
        try {
            const [funnelRes, digestRes] = await Promise.all([
                fetch(apiUrl(`/api/analytics/funnel?user_id=${userId}`), {
                    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
                }),
                fetch(apiUrl(`/api/digest/weekly?user_id=${userId}`), {
                    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
                }),
            ])

            if (!funnelRes.ok) throw new Error('Failed to fetch funnel')
            if (!digestRes.ok) throw new Error('Failed to fetch digest')

            const funnelData = await funnelRes.json()
            const digestData = await digestRes.json()
            setFunnel(funnelData)
            setDigest(digestData?.digest?.summary ?? null)
        } catch (err) {
            console.error(err)
            setMessage('분석 데이터를 불러오지 못했습니다.')
        } finally {
            setLoading(false)
        }
    }, [userId, accessToken])

    useEffect(() => {
        if (authLoading) return
        load()
    }, [authLoading, load])

    const createSnapshot = async () => {
        if (!userId) {
            setMessage('로그인 후 스냅샷을 저장할 수 있습니다.')
            return
        }
        setSnapshotSaving(true)
        setMessage(null)
        try {
            const res = await fetch(apiUrl(`/api/analytics/funnel/snapshot?user_id=${userId}`), {
                method: 'POST',
                headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
            })
            if (!res.ok) throw new Error('Snapshot failed')
            setMessage('오늘 퍼널 스냅샷을 저장했습니다.')
            await load()
        } catch (err) {
            console.error(err)
            setMessage('스냅샷 저장에 실패했습니다.')
        } finally {
            setSnapshotSaving(false)
        }
    }

    return (
        <main className="min-h-screen px-8 lg:px-16 py-14 max-w-6xl mx-auto">
            <div className="flex items-center justify-between gap-4 mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-white">Analytics</h1>
                    <p className="text-sm text-gray-400 mt-2">Capture → Goal → Task 퍼널과 주간 다이제스트를 확인합니다.</p>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={load}
                        className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-sm text-gray-200 transition-colors inline-flex items-center gap-2"
                    >
                        <RefreshCcw className="w-4 h-4" />
                        새로고침
                    </button>
                    <Link href="/" className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-sm text-gray-200 transition-colors">
                        대시보드
                    </Link>
                </div>
            </div>

            {message && <p className="text-sm text-gray-400 mb-4">{message}</p>}

            {loading ? (
                <div className="py-20 flex items-center justify-center text-gray-400">
                    <Loader2 className="w-6 h-6 animate-spin" />
                </div>
            ) : (
                <div className="space-y-8">
                    <section className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
                        <MetricCard label="Ideas" value={funnel?.ideas_captured ?? 0} />
                        <MetricCard label="Promoted" value={funnel?.ideas_promoted ?? 0} />
                        <MetricCard label="Active Goals" value={funnel?.goals_active ?? 0} />
                        <MetricCard label="Tasks" value={funnel?.tasks_created ?? 0} />
                        <MetricCard label="Completed" value={funnel?.tasks_completed ?? 0} />
                        <MetricCard label="Completion" value={`${completionRate}%`} />
                    </section>

                    <section className="bg-[#141416]/60 border border-white/10 rounded-2xl p-6">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-lg font-semibold text-white">Estimation Accuracy</h2>
                            <button
                                onClick={createSnapshot}
                                disabled={snapshotSaving}
                                className="px-3 py-2 rounded-lg bg-[#6C5CE7] hover:bg-[#5A4BDB] disabled:opacity-60 text-sm text-white"
                            >
                                {snapshotSaving ? '저장 중...' : '오늘 스냅샷 저장'}
                            </button>
                        </div>
                        <p className="text-3xl font-bold text-white">
                            {typeof funnel?.avg_estimation_accuracy === 'number'
                                ? `${funnel.avg_estimation_accuracy}%`
                                : 'N/A'}
                        </p>
                        <p className="text-sm text-gray-400 mt-2">완료 태스크의 추정 시간 정확도 평균</p>
                    </section>

                    <section className="bg-[#141416]/60 border border-white/10 rounded-2xl p-6">
                        <h2 className="text-lg font-semibold text-white mb-4">Weekly Digest</h2>
                        {digest ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-300">
                                <p>Week: {digest.week_start} ~ {digest.week_end}</p>
                                <p>Ideas Captured: {digest.ideas_captured}</p>
                                <p>Goals Created: {digest.goals_created}</p>
                                <p>Tasks Completed: {digest.tasks_completed}</p>
                            </div>
                        ) : (
                            <p className="text-sm text-gray-500">주간 다이제스트가 없습니다.</p>
                        )}
                    </section>
                </div>
            )}
        </main>
    )
}

function MetricCard({ label, value }: { label: string; value: string | number }) {
    return (
        <div className="bg-[#141416]/60 border border-white/10 rounded-xl p-4">
            <p className="text-xs uppercase tracking-wider text-gray-500">{label}</p>
            <p className="text-2xl font-semibold text-white mt-2">{value}</p>
        </div>
    )
}
