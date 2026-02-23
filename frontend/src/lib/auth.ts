'use client'

import { useEffect, useMemo, useState } from 'react'
import { createClient, type Session } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
const devAuthUserId = process.env.NEXT_PUBLIC_DEV_AUTH_USER_ID ?? null
const devAuthBearerToken = process.env.NEXT_PUBLIC_DEV_AUTH_BEARER_TOKEN ?? null

let supabaseSingleton: ReturnType<typeof createClient> | null = null

function getSupabaseClient() {
    if (!supabaseUrl || !supabaseAnonKey) {
        return null
    }
    if (!supabaseSingleton) {
        supabaseSingleton = createClient(supabaseUrl, supabaseAnonKey)
    }
    return supabaseSingleton
}

export type AuthIdentity = {
    userId: string | null
    accessToken: string | null
    loading: boolean
    isAuthenticated: boolean
    error: string | null
}

function mapSession(session: Session | null): Pick<AuthIdentity, 'userId' | 'accessToken' | 'isAuthenticated'> {
    return {
        userId: session?.user?.id ?? null,
        accessToken: session?.access_token ?? null,
        isAuthenticated: Boolean(session?.user?.id && session?.access_token),
    }
}

export function useAuthIdentity(): AuthIdentity {
    const [identity, setIdentity] = useState<AuthIdentity>({
        userId: null,
        accessToken: null,
        loading: true,
        isAuthenticated: false,
        error: null,
    })

    useEffect(() => {
        if (devAuthUserId) {
            setIdentity({
                userId: devAuthUserId,
                accessToken: devAuthBearerToken,
                loading: false,
                isAuthenticated: true,
                error: null,
            })
            return
        }

        const client = getSupabaseClient()
        if (!client) {
            setIdentity({
                userId: null,
                accessToken: null,
                loading: false,
                isAuthenticated: false,
                error: 'Supabase auth env is missing',
            })
            return
        }

        let isMounted = true

        client.auth
            .getSession()
            .then(({ data, error }) => {
                if (!isMounted) return
                const mapped = mapSession(data.session)
                setIdentity({
                    ...mapped,
                    loading: false,
                    error: error?.message ?? null,
                })
            })
            .catch((err: unknown) => {
                if (!isMounted) return
                setIdentity({
                    userId: null,
                    accessToken: null,
                    loading: false,
                    isAuthenticated: false,
                    error: err instanceof Error ? err.message : 'Failed to load auth session',
                })
            })

        const { data: listener } = client.auth.onAuthStateChange((_event, session) => {
            if (!isMounted) return
            const mapped = mapSession(session)
            setIdentity({
                ...mapped,
                loading: false,
                error: null,
            })
        })

        return () => {
            isMounted = false
            listener.subscription.unsubscribe()
        }
    }, [])

    return identity
}

export function useAuthHeaders(extraHeaders?: HeadersInit): HeadersInit {
    const { accessToken } = useAuthIdentity()
    return useMemo(() => {
        const base: HeadersInit = { ...(extraHeaders ?? {}) }
        if (accessToken) {
            return {
                ...base,
                Authorization: `Bearer ${accessToken}`,
            }
        }
        return base
    }, [accessToken, extraHeaders])
}
