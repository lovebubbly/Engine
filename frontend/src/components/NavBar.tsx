'use client'

import { useState, useEffect } from 'react'
import { motion, useScroll } from 'framer-motion'
import { Sparkles, Settings } from 'lucide-react'
import Link from 'next/link'

export function NavBar() {
    const { scrollY } = useScroll()
    const [scrolled, setScrolled] = useState(false)

    useEffect(() => {
        return scrollY.on('change', (latest) => {
            setScrolled(latest > 20)
        })
    }, [scrollY])

    return (
        <motion.header
            className={`fixed top-0 left-0 right-0 z-40 flex items-center justify-between px-6 sm:px-12 transition-all duration-300 ${scrolled ? 'py-4 bg-background/70 backdrop-blur-xl border-b border-border/60 shadow-sm' : 'py-6 bg-transparent border-transparent'}`}
        >
            <Link href="/" className="flex items-center gap-3 group">
                <div className="p-2 sm:p-2.5 bg-primary/10 rounded-[14px] border border-primary/20 shrink-0 group-hover:bg-primary/20 transition-colors">
                    <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-primary" />
                </div>
                <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground bg-clip-text hidden sm:block">Engine</h1>
            </Link>

            <div className="flex items-center gap-2 sm:gap-3">
                <Link href="/onboarding" className="px-3 py-2 bg-card/60 hover:bg-muted/80 border border-border/50 rounded-xl text-sm font-semibold text-foreground/90 transition-colors backdrop-blur-sm shadow-sm hidden md:block">
                    Onboarding
                </Link>
                <Link href="/capture" className="px-3 py-2 bg-card/60 hover:bg-muted/80 border border-border/50 rounded-xl text-sm font-semibold text-foreground/90 transition-colors backdrop-blur-sm shadow-sm">
                    Capture
                </Link>
                <Link href="/today" className="px-3 py-2 bg-card/60 hover:bg-muted/80 border border-border/50 rounded-xl text-sm font-semibold text-foreground/90 transition-colors backdrop-blur-sm shadow-sm hidden sm:block">
                    Today
                </Link>
                <div className="hidden lg:flex items-center gap-1.5 bg-card/80 border border-border/60 py-2 px-3 rounded-xl shadow-sm backdrop-blur-md ml-1 sm:ml-2">
                    <span className="text-xs font-semibold text-foreground/80">💡 캡처:</span>
                    <kbd className="px-1.5 py-0.5 bg-muted/60 rounded text-[10px] font-bold tracking-widest text-foreground border border-border/50">⌘</kbd>
                    <span className="text-muted-foreground font-medium text-xs">+</span>
                    <kbd className="px-1.5 py-0.5 bg-muted/60 rounded text-[10px] font-bold tracking-widest text-foreground border border-border/50">K</kbd>
                </div>
                <Link href="/settings" className="p-2 sm:p-2.5 bg-card/60 hover:bg-primary/10 border border-border/50 hover:border-primary/30 rounded-xl transition-all group shadow-sm backdrop-blur-sm ml-1 sm:ml-2" aria-label="Settings">
                    <Settings className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground group-hover:text-primary" />
                </Link>
            </div>
        </motion.header>
    )
}
