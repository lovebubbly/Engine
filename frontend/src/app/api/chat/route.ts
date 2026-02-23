import { NextResponse } from 'next/server'
import { apiUrl } from '@/lib/api'

export async function POST(req: Request) {
    try {
        const { messages, user_id } = await req.json()
        if (!user_id) {
            return NextResponse.json({ error: 'Missing user_id' }, { status: 400 })
        }
        const authHeader = req.headers.get('authorization')

        // FastAPI 백엔드의 /api/goals/chat 스트리밍 엔드포인트 호출
        const response = await fetch(apiUrl('/api/goals/chat'), {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...(authHeader ? { Authorization: authHeader } : {}),
            },
            body: JSON.stringify({
                user_id,
                messages: messages,
            }),
        })

        if (!response.ok) {
            throw new Error(`Backend streaming failed: ${response.statusText}`)
        }

        // Vercel AI SDK useChat와 호환되게끔 ReadableStream 그대로 반환
        return new Response(response.body, {
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        })

    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Unknown error'
        return NextResponse.json({ error: message }, { status: 500 })
    }
}
