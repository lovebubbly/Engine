'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Idea } from '@/types/idea'
import { IdeaCard } from './IdeaCard'
import { Loader2 } from 'lucide-react'

export function IdeaList() {
    const [ideas, setIdeas] = useState<Idea[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const fetchIdeas = async () => {
            try {
                const res = await fetch('http://localhost:8000/api/capture/active-ideas')
                if (!res.ok) throw new Error('API fetching active ideas failed')
                const data = await res.json()
                setIdeas(data.ideas || [])
            } catch (err) {
                console.error(err)
            } finally {
                setLoading(false)
            }
        }
        fetchIdeas()
    }, [])

    if (loading) {
        return (
            <div className="flex justify-center items-center py-20 text-gray-400">
                <Loader2 className="w-8 h-8 animate-spin text-[#6C5CE7]" />
            </div>
        )
    }

    if (ideas.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-32 opacity-60 text-center">
                <p className="text-xl font-semibold mb-2">캡처된 아이디어가 없습니다</p>
                <p className="text-sm">어떤 생각이 떠오르셨나요? 지금 바로 언제 어디서든 캡처해보세요.</p>
            </div>
        )
    }

    return (
        <motion.div
            initial="hidden"
            animate="visible"
            variants={{
                visible: {
                    transition: {
                        staggerChildren: 0.1 // Staggered Entrance
                    }
                }
            }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full max-w-7xl mx-auto px-6 pb-20"
        >
            {ideas.map((idea) => (
                <IdeaCard key={idea.id} idea={idea} />
            ))}
        </motion.div>
    )
}
