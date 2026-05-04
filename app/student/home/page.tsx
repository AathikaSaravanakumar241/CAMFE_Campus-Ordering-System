'use client'

import { useEffect, useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'
import { getSupabaseClient } from '@/lib/supabase-client'
import { useDebounce } from '@/lib/performance-hooks'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import Link from 'next/link'
import { LogOut, Search, Clock, ChefHat, ShoppingBag, Star, ArrowRight, Bell } from 'lucide-react'
import { toast } from 'sonner'
import { getSmartShopImage } from '@/lib/auto-image'
import { MOCK_SHOPS } from '@/lib/mock-data'
import { getMockShops } from '@/lib/mock-persistence'
import { orderStorage } from '@/lib/order-storage'

interface Shop {
  id: string
  name: string
  description: string
  image_url: string
  rating: number
}

interface ActiveOrder {
  id: string
  bill_number: string
  final_amount: number
  order_status: 'pending' | 'preparing' | 'ready' | 'collected' | 'cancelled'
  shop_id: string
  created_at: string
}

export default function StudentHome() {
  const router = useRouter()
  const { user, signOut, loading } = useAuth()
  const [shops, setShops] = useState<Shop[]>([])
  const [activeOrders, setActiveOrders] = useState<ActiveOrder[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/')
    }
  }, [user, loading, router])

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true)
      await Promise.allSettled([
        fetchShops(),
        fetchActiveOrders()
      ])
      setIsLoading(false)
    }
    
    if (user) {
      loadData()
      
      // Subscribe to real-time order changes (Demo Mode)
      const orderSubscription = orderStorage.subscribe(() => {
        fetchActiveOrders()
      })
      
      return () => orderSubscription()
    }
  }, [user])

  const fetchShops = async () => {
    const supabase = getSupabaseClient()
    const mockShops = getMockShops()
    try {
      if (supabase) {
        const { data, error } = await supabase.from('shops').select('*').eq('is_active', true)
        if (data && data.length > 0) {
          setShops(data.map(s => ({ ...s, image_url: s.image_url || getSmartShopImage(s.name, s.description) })))
          return
        }
      }
      setShops(mockShops.map((s: any) => ({ 
        ...s, 
        image_url: s.image_url && s.image_url !== '' ? s.image_url : getSmartShopImage(s.name, s.description) 
      })))
    } catch (e) {
      setShops(mockShops.map((s: any) => ({ 
        ...s, 
        image_url: s.image_url && s.image_url !== '' ? s.image_url : getSmartShopImage(s.name, s.description) 
      })))
    }
  }

  const fetchActiveOrders = async () => {
    // 1. Try local storage (Demo Mode)
    if (user) {
      const localOrders = orderStorage.getOrdersByStudent(user.id)
      const activeLocal = localOrders.filter(o => ['pending', 'preparing', 'ready'].includes(o.order_status))
      
      const supabase = getSupabaseClient()
      if (!supabase || user.id.startsWith('mock')) {
        setActiveOrders(activeLocal as any)
        return
      }

      // 2. Try Supabase
      const { data } = await supabase
        .from('orders')
        .select('*')
        .eq('student_id', user.id)
        .in('order_status', ['pending', 'preparing', 'ready'])
        .order('created_at', { ascending: false })
      
      if (data) {
        // Merge with local for best results
        const merged = [...activeLocal]
        data.forEach((o: any) => {
          if (!merged.find(m => m.id === o.id)) merged.push(o)
        })
        setActiveOrders(merged as any)
      } else {
        setActiveOrders(activeLocal as any)
      }
    }
  }

  const filteredShops = useMemo(() => {
    return shops.filter(shop => 
      shop.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      shop.description.toLowerCase().includes(searchQuery.toLowerCase())
    )
  }, [shops, searchQuery])

  if (loading || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#f8faff]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-[#0062ff] border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-500 font-medium text-sm">Synchronizing dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen text-slate-900 bg-[#f8faff] font-sans">
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-slate-100 px-6 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#0062ff] rounded-xl flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
              <ChefHat size={22} />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight text-slate-900 leading-none block">CAMFE</span>
              <span className="text-[9px] font-bold uppercase tracking-wider text-[#0062ff]">Next-Gen Dining</span>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-bold text-slate-900 leading-none mb-1 uppercase tracking-wider">{user?.email?.split('@')[0] || 'Student'}</p>
              <div className="flex items-center justify-end gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Verified</span>
              </div>
            </div>
            <Button variant="ghost" size="icon" className="rounded-xl hover:bg-red-50 hover:text-red-500 transition-all" onClick={signOut}>
              <LogOut size={20} />
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-3 space-y-6">
            <div className="flex items-center justify-between px-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Your Hub</span>
              <Button variant="ghost" size="icon" className="w-8 h-8 rounded-full text-slate-400"><Bell size={16} /></Button>
            </div>
            
            <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-[#0062ff]">
                  <ShoppingBag size={20} />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Status</p>
                  <p className="text-sm font-bold text-slate-700">Ready to order</p>
                </div>
              </div>
              <div className="h-1.5 w-full bg-slate-50 rounded-full overflow-hidden">
                <div className="h-full w-1/3 bg-[#0062ff] rounded-full" />
              </div>
            </div>

            <div className="space-y-4">
              {activeOrders.map((order) => (
                <Link key={order.id} href={`/student/order/${order.id}`}>
                  <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm hover:border-blue-200 transition-all group">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">#{order.bill_number.split('-')[1] || 'ORDER'}</span>
                      <Badge className="bg-blue-50 text-[#0062ff] border-none text-[9px] font-bold uppercase tracking-wider">
                        {order.order_status}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 text-sm">₹{order.final_amount}</span>
                      <div className="w-8 h-8 bg-slate-50 rounded-lg flex items-center justify-center text-slate-400 group-hover:bg-[#0062ff] group-hover:text-white transition-all">
                        <ArrowRight size={14} />
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="lg:col-span-9 space-y-8">
            <div className="bg-white rounded-3xl p-8 md:p-12 border border-slate-100 shadow-sm relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/5 rounded-full -mr-20 -mt-20 blur-3xl" />
              <div className="relative z-10 max-w-xl">
                <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-slate-900 mb-3">
                  Hungry for <span className="text-[#0062ff]">Campus Favorites?</span>
                </h1>
                <p className="text-slate-500 font-medium text-sm mb-6">
                  Experience the fastest food delivery and pickup on campus.
                </p>
                <div className="relative group/search max-w-lg">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within/search:text-[#0062ff] transition-colors" size={18} />
                  <Input 
                    placeholder="Find cafes, snacks, or drinks..."
                    className="w-full bg-slate-50 border-none py-6 pl-12 pr-4 rounded-xl text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500 transition-all text-sm font-medium"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="flex items-center justify-between px-4">
                <div className="flex items-center gap-3">
                  <div className="w-1.5 h-6 bg-[#0062ff] rounded-full" />
                  <h3 className="text-xl font-bold tracking-tight text-slate-900">Popular Cafes</h3>
                </div>
                <Badge variant="secondary" className="bg-white text-[#0062ff] border-slate-200 px-3 py-1 shadow-sm text-xs">
                  {filteredShops.length} AVAILABLE
                </Badge>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {filteredShops.map((shop) => (
                  <Link key={shop.id} href={`/student/shop/${shop.id}`}>
                    <div className="bg-white rounded-[2rem] overflow-hidden border border-slate-100 shadow-sm group hover:-translate-y-1 transition-all duration-300">
                      <div className="relative h-48 overflow-hidden">
                        <img src={shop.image_url} alt={shop.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                        <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-md px-2.5 py-1 rounded-lg flex items-center gap-1 shadow-sm">
                          <Star size={12} className="text-amber-400" fill="currentColor" />
                          <span className="text-[10px] font-bold text-slate-900">{(shop.rating ?? 5).toFixed(1)}</span>
                        </div>
                      </div>
                      <div className="p-6">
                        <h4 className="text-lg font-bold text-slate-900 mb-1 group-hover:text-[#0062ff] transition-colors">{shop.name}</h4>
                        <p className="text-slate-500 text-xs line-clamp-1 mb-4">{shop.description}</p>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            <span className="flex items-center gap-1"><Clock size={12} /> 15-20m</span>
                          </div>
                          <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-[#0062ff] group-hover:bg-[#0062ff] group-hover:text-white transition-colors">
                            <ArrowRight size={14} />
                          </div>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
