'use client'

import { useEffect, useState, useMemo, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'
import { getSupabaseClient } from '@/lib/supabase-client'
import { Button } from '@/components/ui/button'
import { ArrowLeft, ArrowRight, Loader2, Clock, ShoppingBag, Banknote, Tag, CreditCard, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { getSmartItemImage } from '@/lib/auto-image'
import { MOCK_ITEMS, MOCK_SHOPS } from '@/lib/mock-data'
import { orderStorage } from '@/lib/order-storage'

interface CartItem {
  [key: string]: number
}

interface MenuItem {
  id: string
  name: string
  price: number
  image_url: string
  category: string
}

function CheckoutContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, loading } = useAuth()

  const shopId = searchParams.get('shopId') || 'shop-college-cafe'
  const cartParam = searchParams.get('cart') || '{}'
  const [cart, setCart] = useState<CartItem>({})
  const [items, setItems] = useState<MenuItem[]>([])
  const [isProcessing, setIsProcessing] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [shopName, setShopName] = useState('Your Cafe')

  useEffect(() => {
    if (!loading && !user) router.push('/')
  }, [user, loading, router])

  useEffect(() => {
    try {
      if (!cartParam || cartParam === '{}') {
        // Fallback for testing
        setCart({})
        return
      }
      
      const decodedCart = decodeURIComponent(cartParam)
      const parsedCart = JSON.parse(decodedCart)
      setCart(parsedCart)
    } catch (error) {
      console.error('[Checkout] Cart parsing error:', error)
      setCart({})
    }
  }, [cartParam])

  useEffect(() => {
    if (!shopId) return
    
    // Set shop name
    const shop = MOCK_SHOPS.find(s => s.id === shopId)
    if (shop) setShopName(shop.name)

    const fetchItems = async () => {
      setIsLoading(true)
      try {
        // 1. Try Supabase
        const supabase = getSupabaseClient()
        if (supabase) {
          const { data, error } = await supabase.from('items').select('id, name, price, image_url, category').eq('shop_id', shopId)
          if (!error && data && data.length > 0) {
            setItems(data)
            setIsLoading(false)
            return
          }
        }
        
        // 2. Fallback to MOCK_ITEMS
        const mockItems = MOCK_ITEMS[shopId as keyof typeof MOCK_ITEMS] || []
        if (mockItems.length > 0) {
          setItems(mockItems)
        } else {
          // Flatten all mock items as last resort
          const allItems = Object.values(MOCK_ITEMS).flat()
          setItems(allItems as MenuItem[])
        }
      } catch (error) {
        console.error('[Checkout] Error fetching items:', error)
      } finally {
        setIsLoading(false)
      }
    }
    
    fetchItems()
  }, [shopId])

  const cartItemsList = useMemo(() => {
    if (!cart || Object.keys(cart).length === 0) return []
    
    return Object.entries(cart)
      .map(([itemId, quantity]) => {
        const item = items.find((i: MenuItem) => i.id === itemId)
        if (!item) return null
        return {
          itemId,
          name: item.name,
          price: item.price,
          quantity,
          subtotal: item.price * quantity
        }
      })
      .filter((i): i is any => i !== null && i.quantity > 0)
  }, [cart, items])

  const total = useMemo(() => {
    return cartItemsList.reduce((sum, i) => sum + i.subtotal, 0)
  }, [cartItemsList])

  const processPayment = async () => {
    if (!user || !shopId || cartItemsList.length === 0) {
      toast.error('Manifest is empty. Please select items.')
      return
    }
    
    setIsProcessing(true)

    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shopId,
          cartItems: cartItemsList,
          total,
          user
        }),
      })

      const data = await response.json()
      
      // Sync to local order storage for real-time demo mode
      if (user.id.startsWith('mock') || shopId.startsWith('shop-')) {
        orderStorage.addOrder(data.order)
      }

      if (!response.ok) throw new Error(data.error || 'Terminal rejection')

      toast.success(`Access Token Generated: ${data.billNumber}`)
      router.push(`/student/order/${data.order.id}`)
    } catch (error: any) {
      toast.error(error.message || 'System error during checkout')
    } finally {
      setIsProcessing(false)
    }
  }

  if (loading || isLoading) return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="flex flex-col items-center gap-6">
        <div className="w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-slate-400 font-black uppercase tracking-[0.2em] text-[10px]">Processing Manifest...</p>
      </div>
    </div>
  )

  if (cartItemsList.length === 0) return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-8 px-6 text-center">
      <div className="w-24 h-24 bg-white/5 rounded-[2.5rem] flex items-center justify-center text-slate-500">
        <ShoppingBag size={48} />
      </div>
      <div>
        <p className="text-2xl font-black text-white uppercase tracking-tight">Empty Data Packet</p>
        <p className="text-slate-500 mt-2 font-medium">Your selection manifest is currently empty.</p>
      </div>
      <Button onClick={() => router.back()} className="btn-premium px-12 py-6">Return to Hub</Button>
    </div>
  )

  return (
    <div className="min-h-screen text-slate-900 bg-transparent">
      {/* Header */}
      <div className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-slate-200">
        <div className="max-w-2xl mx-auto px-6 h-20 flex items-center gap-6">
          <button onClick={() => router.back()} className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-900 transition-all">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-xl font-black text-slate-900 uppercase tracking-tight">Checkout</h1>
            <p className="text-[10px] font-black text-[#0062ff] uppercase tracking-widest leading-none mt-1">{shopName}</p>
          </div>
        </div>
      </div>

      <main className="max-w-2xl mx-auto px-6 py-12 space-y-8 pb-32">
        {/* Progress Indication */}
        <div className="flex items-center justify-between px-4">
           <div className="flex flex-col items-center gap-2">
             <div className="w-10 h-10 rounded-full bg-[#0062ff] flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
               <ShoppingBag size={18} />
             </div>
             <span className="text-[9px] font-black text-[#0062ff] uppercase tracking-widest">Cart</span>
           </div>
           <div className="h-px flex-1 bg-slate-200 mx-4" />
           <div className="flex flex-col items-center gap-2">
             <div className="w-10 h-10 rounded-full bg-white border border-slate-100 flex items-center justify-center text-slate-400">
               <CreditCard size={18} />
             </div>
             <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Payment</span>
           </div>
           <div className="h-px flex-1 bg-slate-200 mx-4" />
           <div className="flex flex-col items-center gap-2">
             <div className="w-10 h-10 rounded-full bg-white border border-slate-100 flex items-center justify-center text-slate-400">
               <ShieldCheck size={18} />
             </div>
             <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Secure</span>
           </div>
        </div>

        {/* Order Manifest */}
        <div className="glass-card overflow-hidden">
          <div className="p-8 border-b border-slate-50 flex items-center justify-between">
            <h2 className="font-black text-slate-900 uppercase tracking-tight flex items-center gap-3">
              <ShoppingBag size={20} className="text-[#0062ff]" />
              Manifest Items
            </h2>
            <span className="text-[10px] font-black text-[#0062ff] bg-blue-50 px-3 py-1 rounded-full uppercase tracking-widest">
              {cartItemsList.length} Units
            </span>
          </div>
          <div className="divide-y divide-slate-50">
            {cartItemsList.map((item) => (
              <div key={item.itemId} className="p-8 flex items-center gap-6 group hover:bg-slate-50 transition-all">
                <div className="w-16 h-16 rounded-2xl bg-[#eff4ff] flex items-center justify-center text-3xl shrink-0">
                  {item.name.toLowerCase().includes('biriyani') ? '🍛' : 
                   item.name.toLowerCase().includes('tea') || item.name.toLowerCase().includes('coffee') ? '☕' : 
                   item.name.toLowerCase().includes('juice') ? '🥤' : 
                   item.name.toLowerCase().includes('ice cream') ? '🍦' : '🥡'}
                </div>
                <div className="flex-1">
                  <p className="font-black text-slate-900 text-lg leading-none mb-1">{item.name}</p>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    ₹{item.price} <span className="mx-2 opacity-50">×</span> {item.quantity} Unit{item.quantity > 1 ? 's' : ''}
                  </p>
                </div>
                <p className="text-xl font-black text-[#0062ff]">₹{item.subtotal}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Payment Configuration */}
        <div className="glass-card p-10">
          <h2 className="font-black text-slate-900 uppercase tracking-tight mb-8 flex items-center gap-3">
            <Banknote size={20} className="text-[#0062ff]" />
            Transaction Mode
          </h2>
          <div className="relative group p-6 rounded-3xl bg-blue-50/50 border border-blue-100 flex items-center gap-6">
            <div className="w-14 h-14 bg-[#0062ff] rounded-2xl flex items-center justify-center shadow-xl shadow-blue-500/20 shrink-0">
              <Banknote size={28} className="text-white" />
            </div>
            <div>
              <p className="font-black text-slate-900 uppercase tracking-tight text-lg">Cash on Collection</p>
              <p className="text-[10px] font-black text-[#0062ff]/60 uppercase tracking-widest mt-1">Settle account at counter</p>
            </div>
            <div className="ml-auto w-8 h-8 rounded-full border-2 border-[#0062ff] flex items-center justify-center">
               <div className="w-4 h-4 bg-[#0062ff] rounded-full" />
            </div>
          </div>
        </div>

        {/* Critical Notice */}
        <div className="flex items-start gap-4 p-6 rounded-[1.5rem] bg-blue-50 border border-blue-100 text-slate-500">
          <Clock size={20} className="text-[#0062ff] shrink-0 mt-1" />
          <div className="space-y-1">
            <p className="text-[10px] font-black text-[#0062ff] uppercase tracking-[0.2em]">Security Protocol</p>
            <p className="text-xs font-medium leading-relaxed">Generated tokens expire strictly after 15 minutes. Uncollected units will be auto-purged from the queue.</p>
          </div>
        </div>
      </main>

      {/* Floating Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 p-6 bg-white/80 backdrop-blur-2xl border-t border-slate-100">
        <div className="max-w-2xl mx-auto flex items-center gap-6">
          <div className="hidden sm:block text-slate-900">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Manifest</p>
            <p className="text-3xl font-black">₹{total.toFixed(0)}</p>
          </div>
          <button
            onClick={processPayment}
            disabled={isProcessing}
            className="flex-1 btn-student py-6 flex items-center justify-center gap-4 group"
          >
            {isProcessing ? (
              <>
                <Loader2 className="animate-spin" size={20} />
                <span className="font-black uppercase tracking-widest text-sm">Authorizing...</span>
              </>
            ) : (
              <>
                <span className="font-black uppercase tracking-widest text-sm">Finalize Order · ₹{total.toFixed(0)}</span>
                <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Checkout() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <CheckoutContent />
    </Suspense>
  )
}
