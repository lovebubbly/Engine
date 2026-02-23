'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { MessageSquareWarning, Loader2 } from 'lucide-react'
import { apiUrl } from '@/lib/api'
import { useAuthIdentity } from '@/lib/auth'

type NagLog = {
    id: string
    time: string
    intensity: string
    text: string
    isRead: boolean
}

function formatTime(iso: string | null): string {
    if (!iso) return '--:--'
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return '--:--'
    return d.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false })
}

export function NagFeed() {
    const [logs, setLogs] = useState<NagLog[]>([])
    const [loading, setLoading] = useState(true)
    const { userId, accessToken, loading: authLoading } = useAuthIdentity()

    useEffect(() => {
        if (authLoading) return
        if (!userId) {
            setLogs([])
            setLoading(false)
            return
        }
        const loadLogs = async () => {
            try {
                const res = await fetch(apiUrl(`/api/push/nag-logs?user_id=${userId}&limit=30`), {
                    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
                })
                if (!res.ok) throw new Error('Failed to fetch nag logs')
                const data = await res.json()
                const normalized = Array.isArray(data?.logs)
                    ? data.logs.map((entry: unknown): NagLog => {
                        const log = entry as Record<string, unknown>
                        return {
                            id: String(log.id),
                            time: formatTime((log.sent_at as string | null | undefined) ?? null),
                            intensity: String(log.intensity ?? 'coach'),
                            text: String(log.message ?? ''),
                            isRead: Boolean(log.is_read ?? false),
                        }
                    })
                    : []
                setLogs(normalized)
            } catch (err) {
                console.error('[Engine] Nag logs fetch failed:', err)
            } finally {
                setLoading(false)
            }
        }
        loadLogs()
    }, [authLoading, userId, accessToken])

    return (
        <div className="flex flex-col h-[400px] w-full bg-card/80 backdrop-blur-md border border-border/50 rounded-[24px] overflow-hidden shadow-lg transition-all">
            <div className="px-5 py-4 border-b border-border/50 bg-card/80 flex items-center gap-3">
                <MessageSquareWarning className="w-5 h-5 text-destructive" />
                <h3 className="font-semibold text-foreground">Push Live Feed</h3>
                <span className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="w-2 h-2 rounded-full bg-destructive animate-pulse" />
                    Monitoring
                </span>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar">
                {loading ? (
                    <div className="flex items-center justify-center h-full text-muted-foreground">
                        <Loader2 className="w-5 h-5 animate-spin" />
                    </div>
                ) : logs.length === 0 ? (
                    <div className="text-sm text-muted-foreground/80">아직 발송된 푸시 로그가 없습니다.</div>
                ) : (
                    logs.map((nag, idx) => (
                        <motion.div
                            key={nag.id}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ type: 'spring', stiffness: 320, damping: 26, delay: idx * 0.05 }}
                            className={`p-4 rounded-[16px] text-[14px] leading-relaxed border ${!nag.isRead ? 'bg-destructive/10 border-destructive/20 text-destructive-foreground' : 'bg-muted/30 border-border/40 text-foreground/80'
                                }`}
                        >
                            <div className="flex justify-between items-center mb-2">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-foreground/50">{nag.intensity}</span>
                                <span className="text-[11px] text-foreground/40">{nag.time}</span>
                            </div>
                            <p>{nag.text}</p>
                        </motion.div>
                    ))
                )}
            </div>
        </div>
    )
}
