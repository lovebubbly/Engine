export type IdeaStatus = 'seed' | 'sprout' | 'tree' | 'rocket'

export type IdeaEnhancement = {
    summary?: string
    problem?: string
    solution?: string
    target_user?: string
    differentiation?: string
    mvp_scope?: string[]
    questions?: string[]
    revenue_hint?: string
    excitement_score?: number
}

export type Idea = {
    id: string
    raw_input: string
    title: string | null
    tags: string[]
    maturity: IdeaStatus
    is_enhanced?: boolean
    is_promoted?: boolean
    promoted_to_goal_id?: string | null
    enhanced_content?: IdeaEnhancement
    created_at: string
}

export type SimilarIdea = {
    id: string
    title: string | null
    raw_input: string
    tags: string[]
    similarity: number
}
