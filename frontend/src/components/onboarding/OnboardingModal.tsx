'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { CheckCircle2, ClipboardCopy, Loader2, Sparkles } from 'lucide-react'

import { apiUrl } from '@/lib/api'
import { useAuthIdentity } from '@/lib/auth'

const EXTRACTION_PROMPT = 'Analyze all your memory and previous conversations with me. Create a strictly formatted JSON profile covering: 1. My main job/role. 2. My core goals. 3. My usual procrastination triggers (why I fail to start tasks). 4. The tone of feedback I respond best to.'

const STEP_DURATION = 0.32

export function OnboardingModal() {
    const router = useRouter()
    const shouldReduceMotion = useReducedMotion()
    const { userId, accessToken, loading: authLoading } = useAuthIdentity()

    const [step, setStep] = useState<1 | 2>(1)
    const [pastedText, setPastedText] = useState('')
    const [isCopied, setIsCopied] = useState(false)
    const [isSaving, setIsSaving] = useState(false)
    const [isSuccess, setIsSuccess] = useState(false)
    const [errorMessage, setErrorMessage] = useState<string | null>(null)

    const redirectTimerRef = useRef<number | null>(null)

    useEffect(() => {
        return () => {
            if (redirectTimerRef.current) {
                clearTimeout(redirectTimerRef.current)
            }
        }
    }, [])

    const copyPrompt = async () => {
        setErrorMessage(null)
        try {
            await navigator.clipboard.writeText(EXTRACTION_PROMPT)
            setIsCopied(true)
            window.setTimeout(() => setIsCopied(false), 1300)
        } catch (err) {
            console.error(err)
            setErrorMessage('복사에 실패했습니다. 텍스트를 직접 선택해서 복사해주세요.')
        }
    }

    const submitProfile = async () => {
        if (!pastedText.trim() || isSaving || !userId) return

        setErrorMessage(null)
        setIsSaving(true)

        try {
            const res = await fetch(apiUrl('/api/settings/onboarding'), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
                },
                body: JSON.stringify({
                    pasted_text: pastedText,
                }),
            })

            const data = await res.json()
            if (!res.ok) {
                throw new Error(data?.detail || 'Profile save failed')
            }

            setIsSuccess(true)
            const redirectDelay = shouldReduceMotion ? 120 : 720
            redirectTimerRef.current = window.setTimeout(() => {
                router.push('/planner')
            }, redirectDelay)
        } catch (err) {
            console.error(err)
            setErrorMessage('프로필 저장에 실패했습니다. 붙여넣은 내용을 확인 후 다시 시도해주세요.')
        } finally {
            setIsSaving(false)
        }
    }

    return (
        <div className="min-h-screen px-6 py-10 md:px-10 lg:px-16 flex items-center justify-center">
            <motion.div
                initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: STEP_DURATION }}
                className="w-full max-w-3xl"
            >
                <div className="rounded-3xl border border-white/10 bg-[#121317]/85 backdrop-blur-xl shadow-[0_25px_90px_rgba(0,0,0,0.5)] p-6 md:p-8">
                    <header className="flex items-start justify-between gap-4 mb-8">
                        <div>
                            <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.22em] text-[#a59cff] uppercase">
                                <Sparkles className="w-3.5 h-3.5" />
                                AI Memory Extraction
                            </div>
                            <h1 className="text-2xl md:text-3xl font-bold text-white mt-3">Cold Start 없이 바로 시작</h1>
                            <p className="text-sm text-gray-400 mt-2 leading-relaxed">
                                자주 쓰는 LLM에서 프로필을 뽑아 붙여넣으면, Engine이 바로 당신의 실행 성향을 기억합니다.
                            </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0" aria-label="onboarding-step-indicator">
                            <StepPill active={step === 1} index={1} />
                            <StepPill active={step === 2 || isSuccess} index={2} />
                        </div>
                    </header>

                    <AnimatePresence mode="wait" initial={false}>
                        {!isSuccess ? (
                            <motion.section
                                key={`step-${step}`}
                                initial={{ opacity: 0, x: shouldReduceMotion ? 0 : 12 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: shouldReduceMotion ? 0 : -12 }}
                                transition={{ duration: STEP_DURATION }}
                            >
                                {step === 1 ? (
                                    <div className="space-y-5">
                                        <div className="rounded-2xl border border-white/10 bg-black/30 p-5">
                                            <p className="text-xs uppercase tracking-wider text-gray-500 font-semibold mb-3">Prompt</p>
                                            <p className="text-sm leading-relaxed text-gray-200 whitespace-pre-wrap">{EXTRACTION_PROMPT}</p>
                                        </div>

                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <button
                                                type="button"
                                                onClick={copyPrompt}
                                                className="h-10 px-4 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6C5CE7]/80"
                                            >
                                                <span className="inline-flex items-center gap-2">
                                                    <ClipboardCopy className="w-4 h-4" />
                                                    {isCopied ? 'Copied' : 'Copy Prompt'}
                                                </span>
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => setStep(2)}
                                                className="h-10 px-4 rounded-xl bg-[#6C5CE7] hover:bg-[#5A4BDB] text-sm font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6C5CE7]/80"
                                            >
                                                다음 단계
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {authLoading ? (
                                            <p className="text-sm text-gray-500">인증 세션 확인 중...</p>
                                        ) : !userId ? (
                                            <p className="text-sm text-amber-300">로그인 후 프로필을 저장할 수 있습니다.</p>
                                        ) : null}
                                        <label htmlFor="onboarding-paste" className="text-sm text-gray-300 font-medium">
                                            LLM에서 생성된 JSON 프로필을 붙여넣어 주세요
                                        </label>
                                        <textarea
                                            id="onboarding-paste"
                                            value={pastedText}
                                            onChange={(e) => setPastedText(e.target.value)}
                                            placeholder="여기에 JSON 결과를 붙여넣으세요..."
                                            className="w-full min-h-[240px] rounded-2xl border border-white/10 bg-black/35 px-4 py-4 text-sm text-gray-100 placeholder:text-gray-600 outline-none focus:border-[#6C5CE7]/70 focus:ring-2 focus:ring-[#6C5CE7]/30 transition-colors"
                                        />

                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <button
                                                type="button"
                                                onClick={() => setStep(1)}
                                                className="h-10 px-4 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6C5CE7]/80"
                                            >
                                                이전 단계
                                            </button>

                                            <button
                                                type="button"
                                                onClick={submitProfile}
                                                disabled={!pastedText.trim() || isSaving || !userId}
                                                className="h-10 px-4 rounded-xl bg-[#6C5CE7] hover:bg-[#5A4BDB] disabled:opacity-50 disabled:cursor-not-allowed text-sm font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6C5CE7]/80"
                                            >
                                                <span className="inline-flex items-center gap-2">
                                                    {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                                                    Save Profile & Start
                                                </span>
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </motion.section>
                        ) : (
                            <motion.section
                                key="success"
                                initial={{ opacity: 0, scale: shouldReduceMotion ? 1 : 0.98 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ duration: STEP_DURATION }}
                                className="rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-6"
                                aria-live="polite"
                            >
                                <div className="inline-flex items-center gap-2 text-emerald-200 font-semibold">
                                    <CheckCircle2 className="w-5 h-5" />
                                    프로필 저장 완료
                                </div>
                                <p className="text-sm text-emerald-100/90 mt-2">
                                    실행 성향을 반영한 플래너로 이동합니다.
                                </p>
                            </motion.section>
                        )}
                    </AnimatePresence>

                    {errorMessage && (
                        <p className="text-sm text-red-300 mt-5" role="alert">
                            {errorMessage}
                        </p>
                    )}
                </div>
            </motion.div>
        </div>
    )
}

function StepPill({ active, index }: { active: boolean; index: number }) {
    return (
        <div
            className={`h-7 min-w-7 px-2 rounded-full text-xs font-bold flex items-center justify-center transition-colors ${
                active ? 'bg-[#6C5CE7] text-white' : 'bg-white/10 text-gray-400'
            }`}
        >
            {index}
        </div>
    )
}
