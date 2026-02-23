export type IdeaStatus = 'seed' | 'sprout' | 'tree' | 'rocket'
export type Idea = {
    id: string
    raw_input: string
    title: string | null
    tags: string[]
    maturity: IdeaStatus
    enhanced_content?: { summary?: string }
    created_at: string
}
