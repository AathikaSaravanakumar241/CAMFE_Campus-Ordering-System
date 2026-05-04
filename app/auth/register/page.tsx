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
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { toast } from 'sonner'

export default function Register() {
  const router = useRouter()
  const { signUp, user, loading } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [cafeName, setCafeName] = useState('')
  const [userType, setUserType] = useState<'student' | 'owner'>('student')
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (!loading && user) {
      if (userType === 'student') {
        router.push('/student/home')
      } else {
        router.push('/owner/dashboard')
      }
    }
  }, [user, loading, router, userType])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (userType === 'owner' && !cafeName.trim()) {
      toast.error('Cafe Name is required for shop owners.')
      return
    }

    setIsLoading(true)

    try {
      // Pass cafeName via a custom extended signup or pass it into phone/backend trick, but the best way is to modify auth-context
      // We will update auth-context to accept cafeName
      await signUp(email, password, fullName, phone, userType, cafeName)
      toast.success('Registration successful! Please check your email to verify your account.')
      router.push('/')
    } catch (error: any) {
      toast.error(error.message || 'Failed to register')
    } finally {
      setIsLoading(false)
    }
  }

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>
  }

  return (
    <div className="min-h-screen bg-[#eef2ff] flex items-center justify-center p-4 font-sans">
      <div className="bg-white w-full max-w-[420px] rounded-2xl shadow-[0_15px_40px_rgba(0,0,0,0.08)] p-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-slate-900 mb-1">Join CAMFE</h1>
          <p className="text-slate-500 text-xs">Create your ecosystem account</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label className="text-xs font-bold text-slate-900 ml-1">User Category</Label>
            <RadioGroup value={userType} onValueChange={(value) => setUserType(value as 'student' | 'owner')} className="flex gap-3">
              <div className="flex items-center space-x-2 bg-[#e8f0fe] px-3 py-2 rounded-xl border border-transparent hover:bg-blue-50 transition-colors">
                <RadioGroupItem value="student" id="student" />
                <Label htmlFor="student" className="font-bold text-xs text-slate-700">Student</Label>
              </div>
              <div className="flex items-center space-x-2 bg-[#e8f0fe] px-3 py-2 rounded-xl border border-transparent hover:bg-orange-50 transition-colors">
                <RadioGroupItem value="owner" id="owner" />
                <Label htmlFor="owner" className="font-bold text-xs text-slate-700">Owner</Label>
              </div>
            </RadioGroup>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="fullName" className="text-xs font-bold text-slate-900 ml-1">Full Name</Label>
            <Input
              id="fullName"
              placeholder="John Doe"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full bg-[#e8f0fe] border-none py-5 px-4 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500 transition-all"
              required
            />
          </div>

          {userType === 'owner' && (
            <div className="space-y-1.5">
              <Label htmlFor="cafeName" className="text-xs font-bold text-slate-900 ml-1">Cafe Name</Label>
              <Input
                id="cafeName"
                placeholder="e.g. Campus Bites"
                value={cafeName}
                onChange={(e) => setCafeName(e.target.value)}
                className="w-full bg-[#e8f0fe] border-none py-5 px-4 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-orange-500 transition-all"
                required={userType === 'owner'}
              />
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-xs font-bold text-slate-900 ml-1">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="name@college.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-[#e8f0fe] border-none py-5 px-4 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500 transition-all"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="phone" className="text-xs font-bold text-slate-900 ml-1">Phone</Label>
            <Input
              id="phone"
              type="tel"
              placeholder="+91 9876543210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full bg-[#e8f0fe] border-none py-5 px-4 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500 transition-all"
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
              className="w-full bg-[#e8f0fe] border-none py-5 px-4 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500 transition-all"
              required
            />
          </div>

          <button 
            type="submit" 
            className={`w-full font-bold py-3.5 rounded-xl transition-all shadow-lg mt-4 text-white text-sm ${
              userType === 'student' ? 'bg-[#0062ff] hover:bg-blue-700 shadow-blue-500/20' : 'bg-[#ff5722] hover:bg-orange-700 shadow-orange-500/20'
            }`} 
            disabled={isLoading}
          >
            {isLoading ? 'Creating...' : 'Initialize Account'}
          </button>
        </form>

        <div className="mt-8 text-center">
          <p className="text-xs text-slate-500 font-medium">
            Have an account?{' '}
            <Link href="/" className="text-[#0062ff] font-bold hover:underline transition-all">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
