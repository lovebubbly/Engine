'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Sparkles } from 'lucide-react'
import { apiUrl } from '@/lib/api'
import { useAuthIdentity } from '@/lib/auth'
import { Button } from '@/components/ui/button'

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

        setInput('')
        setIsOpen(false)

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
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="fixed inset-0 bg-background/60 backdrop-blur-sm"
                        onClick={() => setIsOpen(false)}
                    />

                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: -20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: -20 }}
                        transition={{ type: "spring", stiffness: 320, damping: 26 }}
                        className="relative z-50 w-full max-w-xl mx-4 bg-card/95 border border-border/50 rounded-[24px] sm:rounded-[32px] shadow-2xl backdrop-blur-xl overflow-hidden"
                    >
                        <form onSubmit={handleSubmit} className="flex items-center px-5 py-4">
                            <Search className="w-6 h-6 text-muted-foreground mr-3" />
                            <input
                                autoFocus
                                type="text"
                                placeholder="어떤 아이디어가 떠올랐나요?"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                className="flex-1 bg-transparent border-none outline-none text-foreground text-lg placeholder:text-muted-foreground"
                            />
                            <Button
                                type="submit"
                                disabled={!input.trim()}
                                variant="default"
                                size="icon"
                                className="ml-3 shrink-0 rounded-full"
                                aria-label="캡처하기"
                            >
                                <Sparkles className="w-5 h-5" />
                            </Button>
                        </form>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    )
}
