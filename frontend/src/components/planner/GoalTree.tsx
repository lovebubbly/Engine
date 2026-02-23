'use client'

import { motion } from 'framer-motion'
import { Target, ChevronRight } from 'lucide-react'

type GoalNode = {
    id: string
    title: string
    level: string
    progress: number
    children?: GoalNode[]
}

const mockGoalTree: GoalNode = {
    id: 'g1',
    title: '연 수익 $10k 달성 (사이드 프로젝트)',
    level: 'yearly',
    progress: 30,
    children: [
        {
            id: 'g2',
            title: 'MVP 출시 및 첫 결제 유도',
            level: 'monthly',
            progress: 60,
            children: [
                { id: 'g3', title: '프론트엔드 핵심 모듈 개발', level: 'weekly', progress: 100 },
                { id: 'g4', title: '스프라이프 결제 연동', level: 'weekly', progress: 0 },
            ]
        },
        {
            id: 'g5',
            title: '마케팅 채널 확보 (블로그)',
            level: 'monthly',
            progress: 10,
        }
    ]
}

function ProgressRing({ progress }: { progress: number }) {
    const radius = 12
    const stroke = 3
    const normalizedRadius = radius - stroke * 0.5
    const circumference = normalizedRadius * 2 * Math.PI
    const strokeDashoffset = circumference - (progress / 100) * circumference

    return (
        <div className="relative flex items-center justify-center w-8 h-8">
            <svg height={radius * 2} width={radius * 2} className="transform -rotate-90">
                <circle
                    stroke="rgba(255,255,255,0.1)"
                    fill="transparent"
                    strokeWidth={stroke}
                    r={normalizedRadius}
                    cx={radius}
                    cy={radius}
                />
                <circle
                    stroke="#6C5CE7"
                    fill="transparent"
                    strokeWidth={stroke}
                    strokeDasharray={circumference + ' ' + circumference}
                    style={{ strokeDashoffset }}
                    strokeLinecap="round"
                    r={normalizedRadius}
                    cx={radius}
                    cy={radius}
                    className="transition-all duration-1000 ease-in-out"
                />
            </svg>
            <span className="absolute text-[9px] font-bold text-white">{progress}</span>
        </div>
    )
}

function GoalItem({ node, depth = 0 }: { node: GoalNode; depth?: number }) {
    return (
        <div className="flex flex-col w-full">
            <div
                className="flex items-center p-3 rounded-xl hover:bg-white/5 transition-colors group"
                style={{ paddingLeft: `${depth * 24 + 12}px` }}
            >
                {node.children && node.children.length > 0 ? (
                    <ChevronRight className="w-4 h-4 text-gray-500 mr-2 group-hover:text-white transition-colors" />
                ) : (
                    <div className="w-4 h-4 mr-2" />
                )}

                <div className="flex items-center gap-3 flex-1">
                    <ProgressRing progress={node.progress} />
                    <div className="flex flex-col">
                        <span className="text-sm font-semibold text-gray-200">{node.title}</span>
                        <span className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">{node.level}</span>
                    </div>
                </div>
            </div>

            {node.children && (
                <div className="flex flex-col border-l border-white/5 ml-[22px]">
                    {node.children.map(child => (
                        <GoalItem key={child.id} node={child} depth={depth + 1} />
                    ))}
                </div>
            )}
        </div>
    )
}

export function GoalTree() {
    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#141416] border border-white/10 rounded-2xl p-6 shadow-2xl w-full max-w-lg"
        >
            <div className="flex items-center gap-3 mb-6">
                <Target className="w-6 h-6 text-[#6C5CE7]" />
                <h2 className="text-xl font-bold text-white">Goal Tree</h2>
            </div>
            <div className="flex flex-col">
                <GoalItem node={mockGoalTree} />
            </div>
        </motion.div>
    )
}
