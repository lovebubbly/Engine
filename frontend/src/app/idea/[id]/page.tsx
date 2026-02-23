'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { apiUrl } from '@/lib/api'
import { useAuthIdentity } from '@/lib/auth'
import { EnhancedView } from '@/components/capture/EnhancedView'
import { SimilarIdeas } from '@/components/capture/SimilarIdeas'
import { Idea, SimilarIdea } from '@/types/idea'

export default function IdeaDetailPage() {
    const params = useParams<{ id: string }>()
    const ideaId = params?.id
    const { userId, accessToken, loading: authLoading } = useAuthIdentity()

    const [loading, setLoading] = useState(true)
    const [enhancing, setEnhancing] = useState(false)
    const [promoting, setPromoting] = useState(false)
    const [message, setMessage] = useState<string | null>(null)
    const [idea, setIdea] = useState<Idea | null>(null)
    const [similarIdeas, setSimilarIdeas] = useState<SimilarIdea[]>([])

    const loadIdea = useCallback(async () => {
        if (!ideaId) return
        if (!userId) {
            setIdea(null)
            setSimilarIdeas([])
            setMessage('로그인 후 아이디어를 확인할 수 있습니다.')
            setLoading(false)
            return
        }
        setLoading(true)
        setMessage(null)
        try {
            const [ideaRes, similarRes] = await Promise.all([
                fetch(apiUrl(`/api/capture/${ideaId}?user_id=${userId}`), {
                    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
                }),
                fetch(apiUrl(`/api/capture/${ideaId}/similar?user_id=${userId}`), {
                    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
                }),
            ])
            if (!ideaRes.ok) throw new Error('Idea fetch failed')
            const ideaData = await ideaRes.json()
            const similarData = similarRes.ok ? await similarRes.json() : { similar_ideas: [] }
            setIdea(ideaData?.idea ?? null)
            setSimilarIdeas(similarData?.similar_ideas ?? [])
        } catch (err) {
            console.error(err)
            setMessage('아이디어를 불러오지 못했습니다.')
        } finally {
            setLoading(false)
        }
    }, [ideaId, userId, accessToken])

    useEffect(() => {
        if (authLoading) return
        loadIdea()
    }, [authLoading, loadIdea])

    const runEnhance = async () => {
        if (!ideaId || !userId) return
        setEnhancing(true)
        setMessage(null)
        try {
            const res = await fetch(apiUrl('/api/enhance/'), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
                },
                body: JSON.stringify({
                    user_id: userId,
                    idea_id: ideaId,
                    force: true,
                }),
            })
            const data = await res.json()
            if (!res.ok) throw new Error(data?.detail || 'Enhance failed')
            setIdea(data?.idea ?? null)
            setSimilarIdeas(data?.similar_ideas ?? [])
            setMessage('아이디어 고도화를 완료했습니다.')
        } catch (err) {
            console.error(err)
            setMessage('고도화에 실패했습니다.')
        } finally {
            setEnhancing(false)
        }
    }

    const promoteIdea = async () => {
        if (!ideaId || !userId) return
        setPromoting(true)
        setMessage(null)
        try {
            const res = await fetch(apiUrl(`/api/capture/${ideaId}/promote`), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
                },
                body: JSON.stringify({
                    user_id: userId,
                    level: 'monthly',
                }),
            })
            const data = await res.json()
            if (!res.ok) throw new Error(data?.detail || 'Promote failed')
            setIdea(data?.idea ?? idea)
            setMessage('목표로 승격했습니다. Goals 페이지에서 확인할 수 있습니다.')
        } catch (err) {
            console.error(err)
            setMessage('목표 승격에 실패했습니다.')
        } finally {
            setPromoting(false)
        }
    }

    return (
        <main className="min-h-screen px-8 lg:px-16 py-14 max-w-6xl mx-auto">
            <div className="flex items-center justify-between gap-4 mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-white">Idea Detail</h1>
                    <p className="text-sm text-gray-400 mt-2">고도화 결과와 유사 아이디어를 확인하고 목표로 승격합니다.</p>
                </div>
                <div className="flex items-center gap-2">
                    <Link href="/capture" className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-sm text-gray-200 transition-colors">
                        캡처 목록
                    </Link>
                    <Link href="/goals" className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-sm text-gray-200 transition-colors">
                        Goals
                    </Link>
                </div>
            </div>

            {message && <p className="text-sm text-gray-400 mb-4">{message}</p>}

            {loading ? (
                <div className="py-20 flex items-center justify-center text-gray-400">
                    <Loader2 className="w-6 h-6 animate-spin" />
                </div>
            ) : !idea ? (
                <p className="text-sm text-gray-500">아이디어를 찾을 수 없습니다.</p>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <section className="lg:col-span-2 bg-[#141416]/60 border border-white/10 rounded-2xl p-6 space-y-5">
                        <div>
                            <p className="text-xs uppercase tracking-wider text-gray-500">Raw Input</p>
                            <p className="text-white mt-2 leading-relaxed whitespace-pre-wrap">{idea.raw_input}</p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            {idea.tags?.map((tag, idx) => (
                                <span key={idx} className="text-xs text-gray-400">#{tag}</span>
                            ))}
                        </div>

                        <div className="flex flex-wrap gap-2">
                            <button
                                onClick={runEnhance}
                                disabled={enhancing}
                                className="px-4 py-2 rounded-xl bg-[#6C5CE7] hover:bg-[#5A4BDB] disabled:opacity-60 text-sm font-semibold text-white"
                            >
                                {enhancing ? '고도화 중...' : '고도화 실행'}
                            </button>
                            <button
                                onClick={promoteIdea}
                                disabled={promoting || idea.is_promoted}
                                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-60 text-sm font-semibold text-white"
                            >
                                {idea.is_promoted ? '이미 승격됨' : promoting ? '승격 중...' : '목표로 승격'}
                            </button>
                        </div>

                        <div className="pt-4 border-t border-white/10">
                            <EnhancedView enhanced={idea.enhanced_content} />
                        </div>
                    </section>

                    <section className="bg-[#141416]/60 border border-white/10 rounded-2xl p-6">
                        <h2 className="text-lg font-semibold text-white mb-4">Similar Ideas</h2>
                        <SimilarIdeas ideas={similarIdeas} />
                    </section>
                </div>
            )}
        </main>
    )
}
