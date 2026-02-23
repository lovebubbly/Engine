'use client'

import { useEffect, useState } from 'react'
import { Settings, ShieldAlert, HeartHandshake, Dumbbell, Save, Loader2 } from 'lucide-react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { apiUrl } from '@/lib/api'
import { useAuthIdentity } from '@/lib/auth'

export default function SettingsPage() {
    const [intensity, setIntensity] = useState<'hardcore' | 'coach' | 'support'>('coach')
    const [chatId, setChatId] = useState('')
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [statusMessage, setStatusMessage] = useState<string | null>(null)
    const { userId, accessToken, loading: authLoading } = useAuthIdentity()

    useEffect(() => {
        if (authLoading) return
        if (!userId) {
            setStatusMessage('로그인 후 설정을 불러올 수 있습니다.')
            setLoading(false)
            return
        }
        const loadSettings = async () => {
            try {
                const res = await fetch(apiUrl(`/api/push/settings?user_id=${userId}`), {
                    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
                })
                if (!res.ok) throw new Error('Settings fetch failed')
                const data = await res.json()
                const settings = data?.settings
                if (settings) {
                    if (settings.push_intensity === 'hardcore' || settings.push_intensity === 'coach' || settings.push_intensity === 'support') {
                        setIntensity(settings.push_intensity)
                    }
                    setChatId(settings.telegram_chat_id ?? '')
                }
            } catch (err) {
                console.error('[Engine] Failed to load settings:', err)
                setStatusMessage('설정을 불러오지 못했습니다.')
            } finally {
                setLoading(false)
            }
        }
        loadSettings()
    }, [authLoading, userId, accessToken])

    const saveSettings = async () => {
        if (!userId) {
            setStatusMessage('로그인 후 저장할 수 있습니다.')
            return
        }
        setSaving(true)
        setStatusMessage(null)
        try {
            const res = await fetch(apiUrl('/api/push/settings'), {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
                },
                body: JSON.stringify({
                    user_id: userId,
                    push_intensity: intensity,
                    telegram_chat_id: chatId.trim() ? chatId.trim() : null,
                }),
            })
            if (!res.ok) throw new Error('Settings save failed')
            setStatusMessage('설정이 저장되었습니다.')
        } catch (err) {
            console.error('[Engine] Failed to save settings:', err)
            setStatusMessage('설정 저장에 실패했습니다.')
        } finally {
            setSaving(false)
        }
    }

    return (
        <main className="flex min-h-screen flex-col pt-16 pb-24 px-8 lg:px-16 w-full max-w-[1000px] mx-auto">
            <div className="flex items-center justify-between mb-12 border-b border-white/10 pb-8">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-[#6C5CE7]/10 rounded-xl border border-[#6C5CE7]/20">
                        <Settings className="w-8 h-8 text-[#6C5CE7]" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight text-white leading-tight">Engine Settings</h1>
                        <p className="text-gray-400 text-sm mt-1">
                            Push Engine(잔소리 엔진) 텔레그램 연동 및 페르소나 설정
                        </p>
                    </div>
                </div>
                <Link href="/" className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-sm font-medium transition-colors">
                    대시보드로 돌아가기
                </Link>
            </div>

            {loading ? (
                <div className="flex items-center justify-center py-20 text-gray-400">
                    <Loader2 className="w-6 h-6 animate-spin" />
                </div>
            ) : (
                <div className="space-y-10">
                    <section className="bg-[#141416]/50 border border-white/5 rounded-2xl p-6 shadow-xl backdrop-blur-md">
                        <h2 className="text-xl font-bold text-white mb-4">Telegram 연동</h2>
                        <div className="flex flex-col gap-2 max-w-md">
                            <label className="text-sm text-gray-400">Your Chat ID (봇과의 대화방 ID)</label>
                            <input
                                type="text"
                                value={chatId}
                                onChange={(e) => setChatId(e.target.value)}
                                placeholder="예: 123456789"
                                className="bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-gray-600 outline-none focus:border-[#6C5CE7] transition-colors"
                            />
                            <p className="text-xs text-gray-500 mt-1">@EnginePushBot 을 시작한 뒤 얻은 본인의 고유 숫자를 입력하세요.</p>
                        </div>
                    </section>

                    <section>
                        <h2 className="text-xl font-bold text-white mb-6">Engine Push 강도 (마이크로매니징 모드)</h2>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <motion.button
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => setIntensity('support')}
                                className={`flex flex-col items-start p-6 rounded-2xl border text-left transition-colors ${intensity === 'support'
                                    ? 'bg-green-500/10 border-green-500/50'
                                    : 'bg-[#141416]/50 border-white/5 hover:border-white/20'
                                    }`}
                            >
                                <HeartHandshake className={`w-8 h-8 mb-4 ${intensity === 'support' ? 'text-green-400' : 'text-gray-500'}`} />
                                <h3 className="font-bold text-lg text-white mb-2">Support (서포터)</h3>
                                <p className="text-sm text-gray-400 line-clamp-3">따뜻한 위로와 응원. 일단 작은 것부터 하나만 시작해보자고 격려하는 페르소나입니다.</p>
                            </motion.button>

                            <motion.button
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => setIntensity('coach')}
                                className={`flex flex-col items-start p-6 rounded-2xl border text-left transition-colors ${intensity === 'coach'
                                    ? 'bg-[#6C5CE7]/10 border-[#6C5CE7]/50'
                                    : 'bg-[#141416]/50 border-white/5 hover:border-white/20'
                                    }`}
                            >
                                <Dumbbell className={`w-8 h-8 mb-4 ${intensity === 'coach' ? 'text-[#6C5CE7]' : 'text-gray-500'}`} />
                                <h3 className="font-bold text-lg text-white mb-2">Coach (코치)</h3>
                                <p className="text-sm text-gray-400 line-clamp-3">단호하지만 잠재력을 믿는 열혈 코치. 핑계 대지 말고 바로 키보드부터 잡으라고 푸시합니다.</p>
                            </motion.button>

                            <motion.button
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => setIntensity('hardcore')}
                                className={`flex flex-col items-start p-6 rounded-2xl border text-left transition-colors ${intensity === 'hardcore'
                                    ? 'bg-red-500/10 border-red-500/50'
                                    : 'bg-[#141416]/50 border-white/5 hover:border-white/20'
                                    }`}
                            >
                                <ShieldAlert className={`w-8 h-8 mb-4 ${intensity === 'hardcore' ? 'text-red-400' : 'text-gray-500'}`} />
                                <h3 className="font-bold text-lg text-white mb-2">Hardcore (하드코어)</h3>
                                <p className="text-sm text-gray-400 line-clamp-3">자비 없는 마이크로매니징. 비꼬는 말투와 극한의 쪼개기로 기계처럼 바로 실행하게 강제합니다.</p>
                            </motion.button>
                        </div>
                    </section>

                    <div className="flex items-center justify-between pt-8">
                        <div className="text-sm text-gray-400">{statusMessage}</div>
                        <button
                            onClick={saveSettings}
                            disabled={saving}
                            className="flex items-center gap-2 px-8 py-4 bg-[#6C5CE7] hover:bg-[#5A4BDB] disabled:opacity-60 rounded-xl text-white font-bold transition-colors"
                        >
                            {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                            설정 저장하기
                        </button>
                    </div>
                </div>
            )}
        </main>
    )
}
