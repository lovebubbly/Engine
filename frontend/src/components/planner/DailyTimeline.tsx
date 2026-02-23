'use client'

import { useEffect, useMemo, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { CheckCircle2, Circle, Clock, Loader2 } from 'lucide-react'
import { apiUrl } from '@/lib/api'
import { useAuthIdentity } from '@/lib/auth'
import { Button } from '@/components/ui/button'

type TimeBlock = {
    id: string
    start: string
    end: string
    task_title: string
    type: 'focus' | 'break' | 'fixed'
    status: 'past' | 'current' | 'future'
}

function parseMinutes(hhmm: string): number | null {
    const [h, m] = hhmm.split(':').map((v) => Number(v))
    if (Number.isNaN(h) || Number.isNaN(m)) return null
    return h * 60 + m
}

export function DailyTimeline({ refreshKey = 0 }: { refreshKey?: number }) {
    const [blocks, setBlocks] = useState<TimeBlock[]>([])
    const [loading, setLoading] = useState(true)
    const shouldReduceMotion = useReducedMotion()
    const { userId, accessToken, loading: authLoading } = useAuthIdentity()

    const today = useMemo(() => new Date().toISOString().split('T')[0], [])

    useEffect(() => {
        if (authLoading) return
        if (!userId) {
            setBlocks([])
            setLoading(false)
            return
        }
        const loadDailyPlan = async () => {
            try {
                const res = await fetch(apiUrl(`/api/daily?user_id=${userId}&plan_date=${today}`), {
                    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
                })
                if (!res.ok) throw new Error('Failed to fetch daily plan')
                const data = await res.json()
                const plan = data?.plan
                const timeBlocks = Array.isArray(plan?.time_blocks) ? plan.time_blocks : []
                const now = new Date()
                const nowMinutes = now.getHours() * 60 + now.getMinutes()

                const normalized = timeBlocks.map((raw: unknown, idx: number): TimeBlock => {
                    const block = raw as Record<string, unknown>
                    const start = String(block.start ?? '00:00')
                    const end = String(block.end ?? '00:00')
                    const startMinutes = parseMinutes(start)
                    const endMinutes = parseMinutes(end)

                    let status: TimeBlock['status'] = 'future'
                    if (startMinutes !== null && endMinutes !== null) {
                        if (nowMinutes > endMinutes) status = 'past'
                        else if (nowMinutes >= startMinutes && nowMinutes <= endMinutes) status = 'current'
                    }

                    return {
                        id: String(block.task_id ?? idx),
                        start,
                        end,
                        task_title: String(block.task_title ?? 'Untitled task'),
                        type: (block.type ?? 'focus') as TimeBlock['type'],
                        status,
                    }
                })
                setBlocks(normalized)
            } catch (err) {
                console.error('[Engine] Daily plan fetch failed:', err)
            } finally {
                setLoading(false)
            }
        }
        loadDailyPlan()
    }, [authLoading, userId, accessToken, today, refreshKey])

    if (loading) {
        return (
            <div className="w-full py-16 sm:py-20 flex items-center justify-center text-muted-foreground">
                <Loader2 className="w-6 h-6 animate-spin" />
            </div>
        )
    }

    if (blocks.length === 0) {
        return (
            <div className="w-full py-6">
                <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-2">Today&apos;s The One Thing</h2>
                <p className="text-muted-foreground text-sm">오늘 생성된 플랜이 없습니다.</p>
            </div>
        )
    }

    return (
        <div className="w-full">
            <div className="mb-6 sm:mb-8">
                <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground mb-2">Today&apos;s The One Thing</h2>
                <p className="text-muted-foreground text-[14px] sm:text-[15px]">지금 당장 집중해야 할 단 하나의 태스크입니다.</p>
            </div>

            <div className="relative border-l-2 border-border/60 pl-6 sm:pl-8 space-y-3 py-2 sm:py-4">
                {blocks.map((block) => {
                    const isCurrent = block.status === 'current'
                    const isPast = block.status === 'past'
                    const isFuture = block.status === 'future'

                    return (
                        <motion.div
                            key={block.id + block.start}
                            initial={false}
                            animate={{
                                opacity: isCurrent ? 1 : isPast ? 0.45 : 0.38,
                                filter: shouldReduceMotion ? 'blur(0px)' : isFuture ? 'blur(1px)' : 'blur(0px)',
                                scale: shouldReduceMotion ? 1 : isCurrent ? 1 : 0.985,
                                y: 0,
                            }}
                            whileHover={
                                shouldReduceMotion
                                    ? undefined
                                    : {
                                        filter: 'blur(0px)',
                                        opacity: isCurrent ? 1 : 0.82,
                                        scale: 1,
                                        transition: { type: 'spring', stiffness: 320, damping: 24 },
                                    }
                            }
                            className={`relative p-4 sm:p-5 rounded-[24px] border transition-all duration-300 ${isCurrent
                                ? 'bg-card border-primary/30 shadow-lg shadow-primary/5 z-10'
                                : 'bg-card/40 border-border/40 hover:bg-card/60 hover:border-border/60 backdrop-blur-sm'
                                }`}
                        >
                            <div className="absolute -left-[33px] sm:-left-[41px] top-1/2 -translate-y-1/2 flex items-center justify-center bg-background py-2">
                                {isPast ? (
                                    <CheckCircle2 className="w-5 h-5 text-muted-foreground" />
                                ) : isCurrent ? (
                                    shouldReduceMotion ? (
                                        <Circle className="w-5 h-5 text-primary fill-primary" />
                                    ) : (
                                        <motion.div
                                            animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
                                            transition={{ repeat: Infinity, duration: 2 }}
                                        >
                                            <Circle className="w-5 h-5 text-primary fill-primary" />
                                        </motion.div>
                                    )
                                ) : (
                                    <Circle className="w-5 h-5 text-muted-foreground/60" />
                                )}
                            </div>

                            <div className="flex flex-col gap-1">
                                <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                                    <Clock className="w-3.5 h-3.5" />
                                    <span>{block.start} - {block.end}</span>
                                    {block.type === 'break' && <span className="text-emerald-500 ml-2">휴식 시간</span>}
                                </div>

                                <h4 className={`text-[17px] sm:text-lg font-bold leading-tight ${isCurrent ? 'text-foreground' : isPast ? 'text-muted-foreground line-through' : 'text-foreground/70'}`}>
                                    {block.task_title}
                                </h4>

                                {isCurrent && (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        transition={{ duration: shouldReduceMotion ? 0 : 0.24 }}
                                        className="mt-4 pt-4 border-t border-border/50 flex flex-col sm:flex-row gap-2 sm:gap-3 overflow-hidden"
                                    >
                                        <Button className="flex-1">진행 중</Button>
                                        <Button variant="secondary" className="px-5">다음으로</Button>
                                    </motion.div>
                                )}
                            </div>
                        </motion.div>
                    )
                })}
            </div>
        </div>
    )
}
