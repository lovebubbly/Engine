'use client'

import { motion } from 'framer-motion'
import { Idea } from '@/types/idea'
import { MaturityBadge } from './MaturityBadge'

export function IdeaCard({ idea }: { idea: Idea }) {
    return (
        <motion.div
            variants={{
                hidden: { opacity: 0, y: 20 },
                visible: { opacity: 1, y: 0, transition: { type: 'spring', bounce: 0.2, duration: 0.6 } }
            }}
            whileHover={{ y: -4, transition: { type: 'spring', duration: 0.3 } }}
            className="bg-[#141416] border border-white/5 hover:border-white/15 rounded-2xl p-5 shadow-sm hover:shadow-2xl hover:shadow-[#6C5CE7]/10 transition-colors flex flex-col gap-3 group"
        >
            <div className="flex items-start justify-between gap-4">
                <h3 className="font-semibold text-lg text-white leading-tight">
                    {idea.title || idea.raw_input}
                </h3>
                <MaturityBadge status={idea.maturity} />
            </div>

            {idea.enhanced_content?.summary && (
                <p className="text-sm text-gray-400 line-clamp-2 leading-relaxed">
                    {idea.enhanced_content.summary}
                </p>
            )}

            {idea.tags && idea.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-auto pt-4">
                    {idea.tags.map((tag, i) => (
                        <span key={i} className="px-2.5 py-1 bg-white/5 rounded-lg text-xs font-medium text-gray-300 group-hover:bg-white/10 transition-colors">
                            #{tag}
                        </span>
                    ))}
                </div>
            )}
        </motion.div>
    )
}
