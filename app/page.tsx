'use client'

import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { ChefHat, GraduationCap, Store, ArrowRight, Star, ShieldCheck, Zap } from 'lucide-react'

import { useEffect } from 'react'

export default function Home() {
  return (
    <div className="dark-theme">
      <div className="min-h-screen bg-transparent text-white selection:bg-indigo-500/30">
        <main className="max-w-5xl mx-auto px-6 py-16 text-center">
          {/* Logo/Header */}
          <h1 className="text-5xl md:text-6xl font-black tracking-tight mb-4 text-indigo-300 opacity-90">
            CAMFE
          </h1>
          <p className="text-lg md:text-xl text-slate-300 font-medium mb-12 max-w-xl mx-auto opacity-80">
            Order food from your favorite college cafes with just a few clicks
          </p>

          {/* Portals Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {/* Student Portal */}
            <div className="glass bg-white/5 backdrop-blur-xl border border-white/10 rounded-[2.5rem] p-8 flex flex-col items-center text-center">
              <div className="text-5xl mb-6">🎓</div>
              <h2 className="text-3xl font-black mb-4">Student</h2>
              <p className="text-slate-400 text-sm font-medium mb-8 leading-relaxed">
                Browse cafes, order food, and track your orders in real-time
              </p>
              <Link href="/auth/student-login" className="w-full">
                <button className="btn-student w-full py-4 text-base">
                  Student Login
                </button>
              </Link>
            </div>

            {/* Owner Portal */}
            <div className="glass bg-white/5 backdrop-blur-xl border border-white/10 rounded-[2.5rem] p-8 flex flex-col items-center text-center">
              <div className="text-5xl mb-6">🏪</div>
              <h2 className="text-3xl font-black mb-4">Shop Owner</h2>
              <p className="text-slate-400 text-sm font-medium mb-8 leading-relaxed">
                Manage your cafe menu, view orders, and track sales analytics
              </p>
              <Link href="/auth/owner-login" className="w-full">
                <button className="btn-owner w-full py-4 text-base">
                  Owner Login
                </button>
              </Link>
            </div>
          </div>

          {/* Footer Link */}
          <div className="mt-16">
            <p className="text-slate-500 font-bold mb-3 uppercase tracking-[0.2em] text-xs">New to CAMFE?</p>
            <Link href="/auth/register">
              <button className="px-10 py-3.5 rounded-xl border border-white/10 text-white font-black text-sm hover:bg-white/5 transition-all">
                Create an Account
              </button>
            </Link>
          </div>
        </main>

        <footer className="py-12 text-center text-slate-600 text-sm font-bold uppercase tracking-widest">
          © 2026 CAMFE · Next-Gen Campus Dining
        </footer>
      </div>
    </div>
  )
}
