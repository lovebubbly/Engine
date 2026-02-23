'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Flame, Loader2 } from 'lucide-react'
import { apiUrl } from '@/lib/api'
import { useAuthIdentity } from '@/lib/auth'

type StreakDay = {
    date: string
    level: number
    count: number
}

type StreakResponse = {
    current_streak: number
    best_streak: number
    history: StreakDay[]
}

function emptyHistory(): StreakDay[] {
    const days: StreakDay[] = []
    const today = new Date()
    for (let i = 29; i >= 0; i--) {
        const d = new Date(today)
        d.setDate(today.getDate() - i)
        days.push({
            date: d.toISOString().split('T')[0],
            level: 0,
            count: 0,
        })
    }
    return days
}

export function StreakBoard() {
    const [loading, setLoading] = useState(true)
    const { userId, accessToken, loading: authLoading } = useAuthIdentity()
    const [streak, setStreak] = useState<StreakResponse>({
        current_streak: 0,
        best_streak: 0,
        history: emptyHistory(),
    })

    useEffect(() => {
        if (authLoading) return
        if (!userId) {
            setLoading(false)
            setStreak({
                current_streak: 0,
                best_streak: 0,
                history: emptyHistory(),
            })
            return
        }
        const loadStreak = async () => {
            try {
                const res = await fetch(apiUrl(`/api/push/streak?user_id=${userId}`), {
                    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
                })
                if (!res.ok) throw new Error('Failed to fetch streak')
                const data = await res.json()
                const history = Array.isArray(data?.history) && data.history.length > 0 ? data.history : emptyHistory()
                setStreak({
                    current_streak: Number(data?.current_streak ?? 0),
                    best_streak: Number(data?.best_streak ?? 0),
                    history,
                })
            } catch (err) {
                console.error('[Engine] Streak fetch failed:', err)
            } finally {
                setLoading(false)
            }
        }
        loadStreak()
    }, [authLoading, userId, accessToken])

    const getColor = (level: number) => {
        if (level === 0) return 'bg-muted/30 border-border/40'
        if (level === 1) return 'bg-primary/30 border-primary/20'
        if (level === 2) return 'bg-primary/60 border-primary/40'
        return 'bg-primary border-primary'
    }

    return (
        <div className="flex flex-col w-full bg-card/80 backdrop-blur-md border border-border/50 rounded-[24px] overflow-hidden shadow-lg transition-all">
            <div className="px-5 py-4 border-b border-border/50 bg-card/80 flex items-center gap-3">
                <Flame className="w-5 h-5 text-orange-400" />
                <h3 className="font-semibold text-foreground">Execution Streak</h3>
                <span className="ml-auto text-xs font-bold text-orange-400 bg-orange-400/10 px-2 py-1 rounded-lg">
                    {streak.current_streak} Days
                </span>
            </div>

            <div className="p-5">
                {loading ? (
                    <div className="flex items-center justify-center py-6 text-muted-foreground">
                        <Loader2 className="w-5 h-5 animate-spin" />
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-10 gap-2 mb-4">
                            {streak.history.map((day, idx) => (
                                <motion.div
                                    key={day.date}
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    transition={{ type: "spring", stiffness: 320, damping: 26, delay: idx * 0.02 }}
                                    title={`${day.date}: ${day.count} completed`}
                                    className={`w-full aspect-square rounded-md border ${getColor(day.level)}`}
                                />
                            ))}
                        </div>
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>30 Days History</span>
                            <span>Best: {streak.best_streak} days</span>
                        </div>
                    </>
                )}
            </div>
        </div>
    )
}
