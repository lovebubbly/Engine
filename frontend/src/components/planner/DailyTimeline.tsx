'use client'

import { motion } from 'framer-motion'
import { CheckCircle2, Circle, Clock } from 'lucide-react'

type Task = {
    id: string
    title: string
    estimated_minutes: int
    status: 'todo' | 'in_progress' | 'done'
}

type TimeBlock = {
    id: string
    start: string
    end: string
    task_title: string
    type: 'focus' | 'break' | 'fixed'
    status: 'past' | 'current' | 'future'
}

// 목업 데이터
const mockBlocks: TimeBlock[] = [
    { id: '1', start: '10:00', end: '11:00', task_title: 'API 설계 문서 작성', type: 'focus', status: 'past' },
    { id: '2', start: '11:00', end: '11:15', task_title: '휴식 (눈 감고 있기)', type: 'break', status: 'past' },
    { id: '3', start: '11:15', end: '13:00', task_title: 'Supabase DB 스키마 마이그레이션 적용 및 테스트', type: 'focus', status: 'current' },
    { id: '4', start: '14:00', end: '15:30', task_title: '프론트엔드 DailyTimeline.tsx 컴포넌트 개발', type: 'focus', status: 'future' },
    { id: '5', start: '15:30', end: '16:00', task_title: '리팩토링 및 코드 퀄리티 점검', type: 'focus', status: 'future' },
]

export function DailyTimeline() {
    return (
        <div className="w-full max-w-lg mx-auto">
            <div className="mb-8">
                <h2 className="text-2xl font-bold text-white mb-2">Today&apos;s The One Thing</h2>
                <p className="text-gray-400 text-sm">지금 당장 집중해야 할 단 하나의 태스크입니다.</p>
            </div>

            <div className="relative border-l-2 border-white/5 pl-8 space-y-2 py-4">
                {mockBlocks.map((block) => {
                    const isCurrent = block.status === 'current'
                    const isPast = block.status === 'past'
                    const isFuture = block.status === 'future'

                    // Progressive Disclosure 로직
                    // Current(현재) 태스크만 완벽히 선명하게 보이고
                    // Past는 완료 처리, Future는 흐리게(Blur) 처리

                    return (
                        <motion.div
                            key={block.id}
                            initial={false}
                            animate={{
                                opacity: isCurrent ? 1 : isPast ? 0.4 : 0.3,
                                filter: isFuture ? 'blur(2px)' : 'blur(0px)',
                                scale: isCurrent ? 1 : 0.98,
                                y: 0
                            }}
                            whileHover={{
                                filter: 'blur(0px)',
                                opacity: isCurrent ? 1 : 0.8,
                                scale: 1,
                                transition: { type: 'spring', duration: 0.4 }
                            }}
                            className={`relative p-5 rounded-2xl border transition-colors ${isCurrent
                                    ? 'bg-[#141416] border-[#6C5CE7]/50 shadow-[0_0_30px_rgba(108,92,231,0.15)] shadow-[#6C5CE7]/10 z-10'
                                    : 'bg-transparent border-transparent hover:bg-white/5'
                                }`}
                        >
                            {/* 타임라인 노드 마커 */}
                            <div className="absolute -left-[41px] top-1/2 -translate-y-1/2 flex items-center justify-center bg-[#0A0A0B] py-2">
                                {isPast ? (
                                    <CheckCircle2 className="w-5 h-5 text-gray-500" />
                                ) : isCurrent ? (
                                    <motion.div
                                        animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
                                        transition={{ repeat: Infinity, duration: 2 }}
                                    >
                                        <Circle className="w-5 h-5 text-[#6C5CE7] fill-[#6C5CE7]" />
                                    </motion.div>
                                ) : (
                                    <Circle className="w-5 h-5 text-gray-600" />
                                )}
                            </div>

                            <div className="flex flex-col gap-1">
                                <div className="flex items-center gap-2 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">
                                    <Clock className="w-3.5 h-3.5" />
                                    <span>{block.start} - {block.end}</span>
                                    {block.type === 'break' && <span className="text-emerald-400 ml-2">휴식 시간</span>}
                                </div>

                                <h4 className={`text-lg font-bold leading-tight ${isCurrent ? 'text-white' : isPast ? 'text-gray-500 line-through' : 'text-gray-300'}`}>
                                    {block.task_title}
                                </h4>

                                {isCurrent && (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        className="mt-4 pt-4 border-t border-white/5 flex gap-3"
                                    >
                                        <button className="flex-1 bg-[#6C5CE7] hover:bg-[#5A4BDB] text-white py-2 rounded-xl text-sm font-semibold transition-colors">
                                            시작하기
                                        </button>
                                        <button className="px-4 bg-white/5 hover:bg-white/10 text-white rounded-xl text-sm font-medium transition-colors">
                                            미루기
                                        </button>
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
