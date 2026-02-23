'use client'

import { IdeaEnhancement } from '@/types/idea'

function Section({ label, value }: { label: string; value?: string | null }) {
    if (!value || !value.trim()) return null
    return (
        <div className="space-y-1.5">
            <h3 className="text-xs uppercase tracking-wider text-gray-500 font-semibold">{label}</h3>
            <p className="text-sm text-gray-200 leading-relaxed whitespace-pre-wrap">{value}</p>
        </div>
    )
}

export function EnhancedView({ enhanced }: { enhanced?: IdeaEnhancement }) {
    if (!enhanced) {
        return <div className="text-sm text-gray-500">아직 고도화 데이터가 없습니다.</div>
    }

    return (
        <div className="space-y-6">
            <Section label="Summary" value={enhanced.summary} />
            <Section label="Problem" value={enhanced.problem} />
            <Section label="Solution" value={enhanced.solution} />
            <Section label="Target User" value={enhanced.target_user} />
            <Section label="Differentiation" value={enhanced.differentiation} />
            <Section label="Revenue Hint" value={enhanced.revenue_hint} />

            {enhanced.mvp_scope && enhanced.mvp_scope.length > 0 && (
                <div className="space-y-2">
                    <h3 className="text-xs uppercase tracking-wider text-gray-500 font-semibold">MVP Scope</h3>
                    <ul className="space-y-1 text-sm text-gray-200">
                        {enhanced.mvp_scope.map((item, idx) => (
                            <li key={idx} className="pl-2 border-l border-white/10">{item}</li>
                        ))}
                    </ul>
                </div>
            )}

            {enhanced.questions && enhanced.questions.length > 0 && (
                <div className="space-y-2">
                    <h3 className="text-xs uppercase tracking-wider text-gray-500 font-semibold">Open Questions</h3>
                    <ul className="space-y-1 text-sm text-gray-200">
                        {enhanced.questions.map((item, idx) => (
                            <li key={idx} className="pl-2 border-l border-white/10">{item}</li>
                        ))}
                    </ul>
                </div>
            )}

            {typeof enhanced.excitement_score === 'number' && (
                <div className="text-sm text-gray-300">
                    <span className="text-gray-500 mr-2">Excitement Score</span>
                    <span className="font-semibold text-white">{enhanced.excitement_score}/10</span>
                </div>
            )}
        </div>
    )
}
