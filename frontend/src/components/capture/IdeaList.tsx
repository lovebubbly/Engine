'use client'

import { useCallback, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Idea } from '@/types/idea'
import { IdeaCard } from './IdeaCard'
import { Loader2 } from 'lucide-react'
import { apiUrl } from '@/lib/api'
import { useAuthIdentity } from '@/lib/auth'

export function IdeaList() {
    const [ideas, setIdeas] = useState<Idea[]>([])
    const [loading, setLoading] = useState(true)
    const { userId, accessToken, loading: authLoading } = useAuthIdentity()

    const fetchIdeas = useCallback(async () => {
        if (!userId) {
            setIdeas([])
            setLoading(false)
            return
        }
        try {
            const res = await fetch(apiUrl(`/api/capture/active-ideas?user_id=${userId}`), {
                headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
            })
            if (!res.ok) throw new Error('API fetching active ideas failed')
            const data = await res.json()
            setIdeas(data.ideas || [])
        } catch (err) {
            console.error(err)
        } finally {
            setLoading(false)
        }
    }, [userId, accessToken])

    useEffect(() => {
        if (authLoading) return
        fetchIdeas()

        const onCreated = () => {
            setLoading(true)
            fetchIdeas()
        }
        window.addEventListener('engine:capture-created', onCreated)
        return () => window.removeEventListener('engine:capture-created', onCreated)
    }, [authLoading, fetchIdeas])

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
            className="flex flex-col gap-4 w-full pb-10"
        >
            {ideas.map((idea) => (
                <IdeaCard key={idea.id} idea={idea} />
            ))}
        </motion.div>
    )
}
