'use client'

import Link from 'next/link'
import { SimilarIdea } from '@/types/idea'

function similarityPercent(value: number): string {
    return `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`
}

export function SimilarIdeas({ ideas }: { ideas: SimilarIdea[] }) {
    if (!ideas.length) {
        return <div className="text-sm text-gray-500">유사한 아이디어가 아직 없습니다.</div>
    }

    return (
        <div className="space-y-3">
            {ideas.map((idea) => (
                <Link
                    key={idea.id}
                    href={`/idea/${idea.id}`}
                    className="block p-4 rounded-xl bg-black/30 hover:bg-black/50 border border-white/10 hover:border-[#6C5CE7]/40 transition-colors"
                >
                    <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-medium text-white leading-relaxed line-clamp-2">
                            {idea.title || idea.raw_input}
                        </p>
                        <span className="text-xs font-semibold text-[#6C5CE7] shrink-0">
                            {similarityPercent(idea.similarity)}
                        </span>
                    </div>
                    {idea.tags.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-2">
                            {idea.tags.slice(0, 4).map((tag, idx) => (
                                <span key={idx} className="text-xs text-gray-400">#{tag}</span>
                            ))}
                        </div>
                    )}
                </Link>
            ))}
        </div>
    )
}
