'use client'

export function SupabaseChecker() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()
  const isConfigured = Boolean(supabaseUrl && supabaseKey)

  if (!isConfigured) {
    return (
      <div className="fixed bottom-4 right-4 z-50 max-w-sm rounded-lg border border-amber-300 bg-amber-50 p-4 shadow-lg">
        <h2 className="mb-2 text-sm font-semibold text-amber-900">Configuration Missing</h2>
        <p className="text-xs text-amber-800">
          Set <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in
          <code> .env.local</code> for auth to work.
        </p>
        <div className="mt-2 text-xs text-amber-900">
          <p>NEXT_PUBLIC_SUPABASE_URL: {supabaseUrl ? 'SET' : 'MISSING'}</p>
          <p>NEXT_PUBLIC_SUPABASE_ANON_KEY: {supabaseKey ? 'SET' : 'MISSING'}</p>
        </div>
      </div>
    )
  }

  return null
}
