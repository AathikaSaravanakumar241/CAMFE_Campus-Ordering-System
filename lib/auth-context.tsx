'use client'

import React from "react"
import { createContext, useContext, useEffect, useState } from 'react'
import { getSupabaseClient } from './supabase-client'
import { getSmartShopImage } from './auto-image'
import type { User } from '@supabase/supabase-js'
import { toast } from 'sonner'

interface AuthContextType {
  user: User | null
  userRole: 'student' | 'owner' | null
  loading: boolean
  signUp: (email: string, password: string, fullName: string, phone: string, userType: 'student' | 'owner', cafeName?: string) => Promise<void>
  signIn: (email: string, password: string, expectedRole: 'student' | 'owner', cafeName?: string) => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [userRole, setUserRole] = useState<'student' | 'owner' | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let subscription: { unsubscribe: () => void } | null = null;
    
    const initAuth = async () => {
      try {
        const supabase = getSupabaseClient()
        
        // 1. Check for saved session in localStorage (Demo Mode Persistence)
        if (typeof window !== 'undefined') {
          const savedUser = localStorage.getItem('camfe_demo_user')
          const savedRole = localStorage.getItem('camfe_demo_role')
          if (savedUser && savedRole) {
            setUser(JSON.parse(savedUser))
            setUserRole(savedRole as 'student' | 'owner')
            setLoading(false)
            console.log('[v0] Restored demo session from localStorage')
          }
        }

        if (!supabase) {
          console.warn('[v0] Supabase not configured')
          setLoading(false)
          return
        }

        // 2. If Supabase is available, it takes priority
        const sessionResult = await supabase.auth.getSession()
        let profileResult = null
        
        if (sessionResult.data?.session?.user) {
          profileResult = await supabase
            .from('profiles')
            .select('user_type')
            .eq('id', sessionResult.data.session.user.id)
            .maybeSingle()
        }

        if (sessionResult.data?.session) {
          const session = sessionResult.data.session
          setUser(session.user)
          
          if (profileResult?.data) {
            const role = profileResult.data.user_type as 'student' | 'owner' | null
            setUserRole(role)
            // Clear demo session if real session exists
            localStorage.removeItem('camfe_demo_user')
            localStorage.removeItem('camfe_demo_role')
          }
        }

        // Subscribe to auth changes
        const { data } = supabase.auth.onAuthStateChange(async (event, session) => {
          setUser(session?.user ?? null)
          if (session?.user) {
            try {
              const { data: roleData } = await supabase
                .from('profiles')
                .select('user_type')
                .eq('id', session.user.id)
                .maybeSingle()
              setUserRole(roleData?.user_type as 'student' | 'owner' | null)
            } catch (roleError) {
              console.warn('[v0] Failed to fetch user role:', roleError)
            }
          } else {
            setUserRole(null)
          }
          setLoading(false)
        })
        subscription = data.subscription
      } catch (error) {
        console.error('[v0] Auth initialization error:', error)
        setLoading(false)
      }
    }

    initAuth();

    return () => {
      subscription?.unsubscribe();
    }
  }, [])

  const signUp = async (email: string, password: string, fullName: string, phone: string, userType: 'student' | 'owner', cafeName?: string) => {
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, fullName, phone, userType, cafeName }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Registration failed')
      }

      // Automatically sign in the user after successful registration in demo mode
      const mockUser = {
        id: data.user.id,
        email: data.user.email,
        user_metadata: data.user.user_metadata
      } as any
      
      setUser(mockUser)
      setUserRole(userType)
      
      // Persist for refresh
      localStorage.setItem('camfe_demo_user', JSON.stringify(mockUser))
      localStorage.setItem('camfe_demo_role', userType)
      
      setLoading(false)
      toast.success(data.message || 'Account created successfully!')
    } catch (err: any) {
      console.error('[v0] Sign up error:', err)
      toast.error(err.message || 'Failed to create account')
      throw err
    }
  }

  const signIn = async (email: string, password: string, expectedRole: 'student' | 'owner', cafeName?: string) => {
    try {
      // Use API route for authentication
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password, expectedRole, cafeName }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to login')
      }

      // Set user state from API response
      const mockUser = {
        id: data.user.id,
        email: data.user.email,
        user_metadata: data.user.user_metadata
      } as any
      
      setUser(mockUser)
      const role = data.userType as 'student' | 'owner'
      setUserRole(role)
      
      // Persist for refresh
      localStorage.setItem('camfe_demo_user', JSON.stringify(mockUser))
      localStorage.setItem('camfe_demo_role', role)
      
      setLoading(false)
      toast.success(data.message || 'Login successful!')
    } catch (err: any) {
      console.error('[v0] Sign in error:', err);
      toast.error(err.message || 'Failed to login')
      throw err
    }
  }

  const signOut = async () => {
    const supabase = getSupabaseClient()
    if (supabase) {
      await supabase.auth.signOut()
    }
    setUser(null)
    setUserRole(null)
    localStorage.removeItem('camfe_demo_user')
    localStorage.removeItem('camfe_demo_role')
  }

  return (
    <AuthContext.Provider value={{ user, userRole, loading, signUp, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}
