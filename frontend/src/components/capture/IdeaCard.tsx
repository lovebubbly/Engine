'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowUpRight, Rocket } from 'lucide-react'
import { Idea } from '@/types/idea'
import { MaturityBadge } from './MaturityBadge'

export function IdeaCard({ idea }: { idea: Idea }) {
    return (
        <motion.div
            variants={{
                hidden: { opacity: 0, y: 20 },
                visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 320, damping: 26 } }
            }}
            whileHover={{ y: -4, transition: { type: 'spring', stiffness: 320, damping: 24 } }}
            className="group relative overflow-hidden bg-card hover:bg-muted/30 border border-border/60 hover:border-primary/30 rounded-[24px] p-5 shadow-sm hover:shadow-xl hover:shadow-primary/5 transition-all duration-300 flex flex-col gap-3 will-change-transform"
        >
            <div className="flex items-start justify-between gap-4">
                <h3 className="font-semibold text-[17px] text-foreground leading-snug">
                    {idea.title || idea.raw_input}
                </h3>
                <MaturityBadge status={idea.maturity} />
            </div>

            {idea.enhanced_content?.summary && (
                <p className="text-sm text-foreground/80 line-clamp-2 leading-relaxed bg-muted/30 p-3 rounded-2xl border border-border/40 group-hover:border-primary/10 transition-colors">
                    {idea.enhanced_content.summary}
                </p>
            )}

            {idea.tags && idea.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-auto pt-2">
                    {idea.tags.map((tag, i) => (
                        <span key={i} className="px-2.5 py-1 bg-muted/50 rounded-lg text-[11px] font-semibold text-muted-foreground border border-border/40 group-hover:bg-muted/80 transition-colors">
                            #{tag}
                        </span>
                    ))}
                </div>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-border/40 mt-1">
                <span className="text-xs text-muted-foreground flex items-center gap-1.5 font-medium">
                    <Rocket className="w-3.5 h-3.5" />
                    {idea.is_promoted ? '목표로 승격됨' : '승격 대기'}
                </span>

                <Link
                    href={`/idea/${idea.id}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-muted/50 hover:bg-primary/10 border border-transparent hover:border-primary/20 text-xs text-foreground hover:text-primary font-bold transition-colors"
                >
                    상세
                    <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
            </div>
        </motion.div>
    )
}
