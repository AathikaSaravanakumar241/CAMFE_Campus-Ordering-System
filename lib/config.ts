'use client'

export const getSupabaseConfig = () => {
  if (typeof window === 'undefined') {
    // Server-side
    return {
      url: process.env.NEXT_PUBLIC_SUPABASE_URL,
      key: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    }
  }

  // Client-side - check if available
  return {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    key: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  }
}

export const isSupabaseConfigured = (): boolean => {
  const config = getSupabaseConfig()
  return !!(config.url && config.key && config.url.includes('https://'))
}
