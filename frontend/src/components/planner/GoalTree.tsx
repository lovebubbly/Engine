'use client'

import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Target, ChevronRight, Loader2 } from 'lucide-react'
import { apiUrl } from '@/lib/api'
import { useAuthIdentity } from '@/lib/auth'

type GoalNode = {
    id: string
    title: string
    level: string
    progress: number
    children?: GoalNode[]
}

function normalizeGoalNode(raw: Record<string, unknown>): GoalNode {
    const rawChildren = Array.isArray(raw.children) ? raw.children : []
    return {
        id: String(raw.id ?? `goal-${Math.random().toString(36).slice(2)}`),
        title: String(raw.title ?? 'Untitled Goal'),
        level: String(raw.level ?? 'monthly'),
        progress: Number(raw.progress ?? 0),
        children: rawChildren.map((child) => normalizeGoalNode(child as Record<string, unknown>)),
    }
}

function ProgressRing({ progress }: { progress: number }) {
    const radius = 12
    const stroke = 3
    const normalizedRadius = radius - stroke * 0.5
    const circumference = normalizedRadius * 2 * Math.PI
    const safeProgress = Math.max(0, Math.min(100, progress))
    const strokeDashoffset = circumference - (safeProgress / 100) * circumference

    return (
        <div className="relative flex items-center justify-center w-8 h-8">
            <svg height={radius * 2} width={radius * 2} className="transform -rotate-90">
                <circle
                    fill="transparent"
                    strokeWidth={stroke}
                    r={normalizedRadius}
                    cx={radius}
                    cy={radius}
                    className="stroke-border/40"
                />
                <circle
                    fill="transparent"
                    strokeWidth={stroke}
                    strokeDasharray={circumference + ' ' + circumference}
                    style={{ strokeDashoffset }}
                    strokeLinecap="round"
                    r={normalizedRadius}
                    cx={radius}
                    cy={radius}
                    className="transition-all duration-1000 ease-in-out stroke-primary"
                />
            </svg>
            <span className="absolute text-[9px] font-bold text-foreground">{safeProgress}</span>
        </div>
    )
}

function GoalItem({ node, depth = 0 }: { node: GoalNode; depth?: number }) {
    const leftPadding = Math.min(depth * 18 + 10, 58)
    return (
        <div className="flex flex-col w-full">
            <div
                className="flex items-center p-3 rounded-xl hover:bg-card/60 transition-colors group min-w-0"
                style={{ paddingLeft: `${leftPadding}px` }}
            >
                {node.children && node.children.length > 0 ? (
                    <ChevronRight className="w-4 h-4 text-muted-foreground mr-2 group-hover:text-foreground transition-colors" />
                ) : (
                    <div className="w-4 h-4 mr-2" />
                )}

                <div className="flex items-center gap-3 flex-1">
                    <ProgressRing progress={node.progress} />
                    <div className="flex flex-col min-w-0">
                        <span className="text-sm font-semibold text-foreground/90 break-words">{node.title}</span>
                        <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">{node.level}</span>
                    </div>
                </div>
            </div>

            {node.children && node.children.length > 0 && (
                <div className="flex flex-col border-l border-border/40 ml-[22px]">
                    {node.children.map((child) => (
                        <GoalItem key={child.id} node={child} depth={depth + 1} />
                    ))}
                </div>
            )}
        </div>
    )
}

export function GoalTree() {
    const [goals, setGoals] = useState<GoalNode[]>([])
    const [loading, setLoading] = useState(true)
    const shouldReduceMotion = useReducedMotion()
    const { userId, accessToken, loading: authLoading } = useAuthIdentity()

    useEffect(() => {
        if (authLoading) return
        if (!userId) {
            setGoals([])
            setLoading(false)
            return
        }
        const loadGoalTree = async () => {
            try {
                const res = await fetch(apiUrl(`/api/goals/tree?user_id=${userId}`), {
                    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
                })
                if (!res.ok) throw new Error('Failed to fetch goal tree')
                const data = await res.json()
                const roots = Array.isArray(data?.goals)
                    ? data.goals.map((goal: unknown) => normalizeGoalNode(goal as Record<string, unknown>))
                    : []
                setGoals(roots)
            } catch (err) {
                console.error('[Engine] Goal tree fetch failed:', err)
            } finally {
                setLoading(false)
            }
        }
        loadGoalTree()
    }, [authLoading, userId, accessToken])

    return (
        <motion.div
            initial={{ opacity: 0, scale: shouldReduceMotion ? 1 : 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 320, damping: 26 }}
            className="bg-card/80 backdrop-blur-md border border-border/50 rounded-[24px] p-5 sm:p-6 shadow-lg w-full transition-all"
        >
            <div className="flex items-center gap-3 mb-6 pl-1">
                <Target className="w-6 h-6 text-primary" />
                <h2 className="text-[17px] font-bold text-foreground">Goal Tree</h2>
            </div>

            {loading ? (
                <div className="flex items-center justify-center py-10 text-muted-foreground">
                    <Loader2 className="w-6 h-6 animate-spin" />
                </div>
            ) : goals.length === 0 ? (
                <div className="py-8 text-sm text-muted-foreground pl-2">생성된 목표가 아직 없습니다.</div>
            ) : (
                <div className="flex flex-col">
                    {goals.map((root) => (
                        <GoalItem key={root.id} node={root} />
                    ))}
                </div>
            )}
        </motion.div>
    )
}
