import { NextResponse } from 'next/server'

export async function POST(req: Request) {
    try {
        const { messages } = await req.json()

        // FastAPI 백엔드의 /api/goals/chat 스트리밍 엔드포인트 호출
        const response = await fetch('http://localhost:8000/api/goals/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                user_id: '00000000-0000-0000-0000-000000000000', // Mock UUID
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

    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 })
    }
}
