'use client'

import React from "react"

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/auth-context'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from 'sonner'

export default function OwnerLogin() {
  const router = useRouter()
  const { signIn, user, loading } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [cafeName, setCafeName] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (!loading && user) {
      router.replace('/owner/dashboard')
    }
  }, [user, loading, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      await signIn(email, password, 'owner', cafeName)
      toast.success('Login successful!')
      router.replace('/owner/dashboard')
    } catch (error: any) {
      toast.error(error.message || 'Failed to login')
    } finally {
      setIsLoading(false)
    }
  }

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>
  }

  return (
    <div className="min-h-screen bg-[#eef2ff] flex items-center justify-center p-4 font-sans">
      <div className="bg-white w-full max-w-[400px] rounded-2xl shadow-[0_15px_40px_rgba(0,0,0,0.08)] p-8">
        <div className="mb-8 text-left">
          <h1 className="text-2xl font-bold text-slate-900 mb-1">Merchant Login</h1>
          <p className="text-slate-500 text-xs">Sign in to your merchant terminal</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="cafeName" className="text-xs font-bold text-slate-900 ml-1">Cafe Identity</Label>
            <Input
              id="cafeName"
              type="text"
              placeholder="e.g. Blueberry Bistro"
              value={cafeName}
              onChange={(e) => setCafeName(e.target.value)}
              className="w-full bg-[#e8f0fe] border-none py-5 px-4 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-orange-500 transition-all"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-xs font-bold text-slate-900 ml-1">Email Address</Label>
            <Input
              id="email"
              type="email"
              placeholder="owner@college.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-[#e8f0fe] border-none py-5 px-4 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-orange-500 transition-all"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-xs font-bold text-slate-900 ml-1">Security Key</Label>
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-[#e8f0fe] border-none py-5 px-4 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-orange-500 transition-all"
              required
            />
          </div>
          <button type="submit" className="w-full bg-[#ff5722] hover:bg-orange-700 text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-orange-500/20 mt-2 text-sm" disabled={isLoading}>
            {isLoading ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-8 text-center">
          <p className="text-xs text-slate-500 font-medium">
            New Merchant?{' '}
            <Link href="/auth/register" className="text-[#ff5722] font-bold hover:underline transition-all">
              Register Cafe
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
