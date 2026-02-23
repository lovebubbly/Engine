'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { Send, Bot } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useAuthIdentity } from '@/lib/auth'

export function ChatInterface() {
    const [messages, setMessages] = useState<{ id: string, role: string, content: string }[]>([])
    const [input, setInput] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const shouldReduceMotion = useReducedMotion()
    const messagesEndRef = useRef<HTMLDivElement>(null)
    const textareaRef = useRef<HTMLTextAreaElement>(null)
    const { userId, accessToken, loading: authLoading } = useAuthIdentity()

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages])

    const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setInput(e.target.value)
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto'
            textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 150)}px`
        }
    }

    const doSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!input || !input.trim() || isLoading || !userId) return

        const userText = input.trim()
        const userMsg = { id: Date.now().toString(), role: 'user', content: userText }
        setMessages(prev => [...prev, userMsg])
        setInput('')
        setIsLoading(true)

        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto'
        }

        try {
            const res = await fetch('/api/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
                },
                body: JSON.stringify({ user_id: userId, messages: [...messages, userMsg] })
            })

            if (!res.body) throw new Error('No body returned from stream')

            const reader = res.body.getReader()
            const decoder = new TextDecoder()

            const assistantMsg = { id: (Date.now() + 1).toString(), role: 'assistant', content: '' }
            setMessages(prev => [...prev, assistantMsg])

            while (true) {
                const { done, value } = await reader.read()
                if (done) break
                const chunk = decoder.decode(value, { stream: true })
                assistantMsg.content += chunk
                setMessages(prev => {
                    const newArr = [...prev]
                    newArr[newArr.length - 1] = { ...assistantMsg }
                    return newArr
                })
            }
        } catch (error) {
            console.error('[Engine] Streaming Error:', error)
        } finally {
            setIsLoading(false)
        }
    }

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            doSubmit(e as unknown as React.FormEvent)
        }
    }

    return (
        <div className="flex flex-col h-[68vh] min-h-[520px] sm:h-[700px] sm:min-h-0 w-full bg-[#141416] border border-white/10 rounded-2xl overflow-hidden shadow-2xl">
            {/* Header */}
            <div className="px-4 sm:px-5 py-4 border-b border-white/5 bg-black/20 flex items-center gap-3">
                <Bot className="w-5 h-5 text-[#6C5CE7]" />
                <h3 className="font-semibold text-white">Goal Architect</h3>
                <span className="ml-auto text-xs px-2 py-1 bg-white/5 rounded-full text-gray-400">
                    목표 구체화
                </span>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5 sm:space-y-6">
                {messages.length === 0 && (
                    <div className="text-center text-gray-500 mt-20">
                        <Bot className="w-10 h-10 mx-auto mb-3 opacity-20" />
                        <p>{authLoading ? '세션 확인 중...' : userId ? '어떤 목표를 이루고 싶으신가요?' : '로그인 후 목표 대화를 시작할 수 있습니다.'}</p>
                        <p className="text-sm mt-1">대화를 통해 구체적인 계획으로 분해해 드립니다.</p>
                    </div>
                )}

                {messages.map(m => (
                    <motion.div
                        key={m.id}
                        initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: shouldReduceMotion ? 0 : 0.2 }}
                        className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                        <div
                            className={`max-w-[92%] sm:max-w-[80%] rounded-2xl px-4 sm:px-5 py-3 ${m.role === 'user'
                                ? 'bg-[#6C5CE7] text-white rounded-br-none'
                                : 'bg-white/5 text-gray-200 border border-white/5 rounded-bl-none'
                                }`}
                        >
                            <p className="whitespace-pre-wrap leading-relaxed text-sm">
                                {m.content}
                            </p>
                        </div>
                    </motion.div>
                ))}
                {isLoading && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
                        <div className="bg-white/5 text-gray-400 px-5 py-3 rounded-2xl rounded-bl-none border border-white/5 flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-white/20 animate-bounce" />
                            <span className="w-2 h-2 rounded-full bg-white/40 animate-bounce" style={{ animationDelay: '0.1s' }} />
                            <span className="w-2 h-2 rounded-full bg-white/60 animate-bounce" style={{ animationDelay: '0.2s' }} />
                        </div>
                    </motion.div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <form onSubmit={doSubmit} className="p-3 sm:p-4 bg-black/20 border-t border-white/5 flex items-end gap-2 sm:gap-3">
                <textarea
                    ref={textareaRef}
                    value={input}
                    onChange={handleInput}
                    onKeyDown={handleKeyDown}
                    placeholder="점수는 80점 목표고 3달 남았어... (Shift+Enter로 줄바꿈)"
                    className="flex-1 bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-500 outline-none focus:border-[#6C5CE7]/50 transition-colors resize-none overflow-y-auto"
                    rows={1}
                />
                <button
                    type="submit"
                    aria-label="메시지 전송"
                    disabled={!userId || !input || input.trim().length === 0 || isLoading}
                    className="p-3 mb-1 bg-[#6C5CE7] hover:bg-[#5A4BDB] disabled:opacity-50 disabled:bg-white/10 disabled:text-gray-500 rounded-xl text-white transition-all flex-shrink-0"
                >
                    <Send className="w-4 h-4" />
                </button>
            </form>
        </div>
    )
}
