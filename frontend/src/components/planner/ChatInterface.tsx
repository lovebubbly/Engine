'use client'

import { useChat } from 'ai/react'
import { motion } from 'framer-motion'
import { Send, Bot } from 'lucide-react'
import { useEffect, useRef } from 'react'

export function ChatInterface() {
    const { messages, input, handleInputChange, handleSubmit, isLoading } = useChat()
    const messagesEndRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages])

    return (
        <div className="flex flex-col h-[600px] w-full max-w-2xl bg-[#141416] border border-white/10 rounded-2xl overflow-hidden shadow-2xl">
            {/* Header */}
            <div className="px-5 py-4 border-b border-white/5 bg-black/20 flex items-center gap-3">
                <Bot className="w-5 h-5 text-[#6C5CE7]" />
                <h3 className="font-semibold text-white">Goal Architect</h3>
                <span className="ml-auto text-xs px-2 py-1 bg-white/5 rounded-full text-gray-400">
                    목표 구체화
                </span>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-5 space-y-6">
                {messages.length === 0 && (
                    <div className="text-center text-gray-500 mt-20">
                        <Bot className="w-10 h-10 mx-auto mb-3 opacity-20" />
                        <p>어떤 목표를 이루고 싶으신가요?</p>
                        <p className="text-sm mt-1">대화를 통해 구체적인 계획으로 분해해 드립니다.</p>
                    </div>
                )}

                {messages.map(m => (
                    <motion.div
                        key={m.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                        <div
                            className={`max-w-[80%] rounded-2xl px-5 py-3 ${m.role === 'user'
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
                        <div className="bg-white/5 text-gray-400 px-5 py-3 rounded-2xl rounded-bl-none border border-white/5">
                            <span className="animate-pulse">입력 중...</span>
                        </div>
                    </motion.div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <form onSubmit={handleSubmit} className="p-4 bg-black/20 border-t border-white/5 flex items-center gap-3">
                <input
                    value={input}
                    onChange={handleInputChange}
                    placeholder="점수는 80점 목표고 3달 남았어..."
                    className="flex-1 bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-500 outline-none focus:border-[#6C5CE7]/50 transition-colors"
                />
                <button
                    type="submit"
                    disabled={!input.trim() || isLoading}
                    className="p-3 bg-[#6C5CE7] hover:bg-[#5A4BDB] disabled:bg-white/10 disabled:text-gray-500 rounded-xl text-white transition-colors"
                >
                    <Send className="w-4 h-4" />
                </button>
            </form>
        </div>
    )
}
