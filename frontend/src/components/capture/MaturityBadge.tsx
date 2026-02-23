import { IdeaStatus } from '@/types/idea'

const maturityConfig: Record<IdeaStatus, { icon: string; label: string; color: string }> = {
    seed: { icon: '💎', label: '씨앗', color: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' },
    sprout: { icon: '🌱', label: '새싹', color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
    tree: { icon: '🌳', label: '나무', color: 'bg-amber-500/10 text-amber-400 border-amber-500/20' },
    rocket: { icon: '🚀', label: '로켓', color: 'bg-rose-500/10 text-rose-400 border-rose-500/20' }
}

export function MaturityBadge({ status }: { status: IdeaStatus }) {
    const config = maturityConfig[status]
    return (
        <div className={`inline-flex items-center px-2 py-1 rounded-md border text-xs font-medium space-x-1 ${config.color}`}>
            <span>{config.icon}</span>
            <span>{config.label}</span>
            {status === 'rocket' && <span className="ml-1 text-[10px] uppercase font-bold text-rose-300">목표 승격가능</span>}
        </div>
    )
}
