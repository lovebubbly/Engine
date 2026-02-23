'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Sparkles } from 'lucide-react'
import { apiUrl } from '@/lib/api'
import { useAuthIdentity } from '@/lib/auth'

export function GlobalCaptureModal() {
    const [isOpen, setIsOpen] = useState(false)
    const [input, setInput] = useState('')
    const { userId, accessToken } = useAuthIdentity()

    useEffect(() => {
        const down = (e: KeyboardEvent) => {
            if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
                e.preventDefault()
                setIsOpen((open) => !open)
            }
            if (e.key === 'Escape') {
                setIsOpen(false)
            }
        }
        document.addEventListener('keydown', down)
        return () => document.removeEventListener('keydown', down)
    }, [])

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        if (!input.trim() || !userId) return

        const rawInput = input

        // 1. 즉각적인 UI 피드백 (Fire-and-Forget UX) -> 스피너 없이 즉시 닫힘
        setInput('')
        setIsOpen(false)

        // 2. 백그라운드 API 호출 (await 하지 않음)
        fetch(apiUrl('/api/capture/'), {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
            },
            body: JSON.stringify({
                user_id: userId,
                raw_input: rawInput
            })
        })
            .then(() => window.dispatchEvent(new CustomEvent('engine:capture-created')))
            .catch(err => console.error("[Engine] Capture API Error:", err))
    }

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-50 flex items-start justify-center pt-[20vh] sm:pt-[30vh]">
                    {/* Backdrop with Glassmorphism */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="fixed inset-0 bg-black/40 backdrop-blur-sm"
                        onClick={() => setIsOpen(false)}
                    />

                    {/* Modal Content */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: -20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: -20 }}
                        transition={{ type: "spring", bounce: 0, duration: 0.3 }}
                        className="relative z-50 w-full max-w-xl mx-4 bg-[#141416] border border-white/10 rounded-2xl shadow-2xl overflow-hidden"
                    >
                        <form onSubmit={handleSubmit} className="flex items-center px-5 py-4">
                            <Search className="w-5 h-5 text-gray-400 mr-3" />
                            <input
                                autoFocus
                                type="text"
                                placeholder="어떤 아이디어가 떠올랐나요?"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                className="flex-1 bg-transparent border-none outline-none text-white text-lg placeholder:text-gray-500"
                            />
                            <button
                                type="submit"
                                disabled={!input.trim()}
                                className="ml-3 p-2 rounded-xl bg-[#6C5CE7]/20 text-[#6C5CE7] hover:bg-[#6C5CE7]/30 disabled:opacity-50 disabled:bg-white/5 disabled:text-gray-500 transition-colors"
                                aria-label="캡처하기"
                            >
                                <Sparkles className="w-5 h-5" />
                            </button>
                        </form>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    )
}
