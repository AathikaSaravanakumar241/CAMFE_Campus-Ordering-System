'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'
import { getSupabaseClient } from '@/lib/supabase-client'
import { ArrowLeft, CheckCircle2, Clock, Package, ChefHat, Bell, XCircle, ShoppingBag, Receipt, MapPin } from 'lucide-react'
import { toast } from 'sonner'
import { getSmartItemImage } from '@/lib/auto-image'
import { MOCK_SHOPS } from '@/lib/mock-data'
import { orderStorage } from '@/lib/order-storage'

interface OrderItem {
  item_id: string
  quantity: number
  price_at_order: number
  name?: string
  image_url?: string
}

interface Order {
  id: string
  bill_number: string
  final_amount: number
  order_status: 'pending' | 'preparing' | 'ready' | 'collected' | 'cancelled'
  payment_status: 'pending' | 'completed' | 'failed'
  created_at: string
  shop_id: string
}

const STEPS = [
  { key: 'pending', label: 'Order Placed', icon: Package, color: 'bg-amber-500' },
  { key: 'preparing', label: 'Preparing', icon: ChefHat, color: 'bg-indigo-500' },
  { key: 'ready', label: 'Ready!', icon: Bell, color: 'bg-emerald-500' },
  { key: 'collected', label: 'Collected', icon: CheckCircle2, color: 'bg-violet-500' },
]

export default function OrderPage() {
  const router = useRouter()
  const params = useParams()
  const orderId = params.id as string
  const { user, loading } = useAuth()
  const [order, setOrder] = useState<Order | null>(null)
  const [orderItems, setOrderItems] = useState<OrderItem[]>([])
  const [shopName, setShopName] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [timeLeft, setTimeLeft] = useState('')
  const [isExpired, setIsExpired] = useState(false)
  const cancelledRef = useRef(false)

  useEffect(() => {
    if (!loading && !user) router.push('/')
  }, [user, loading, router])

  useEffect(() => {
    if (!orderId) return
    fetchOrder()

    const supabase = getSupabaseClient()
    const channel = supabase?.channel(`order_${orderId}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'orders',
        filter: `id=eq.${orderId}`,
      }, (payload) => {
        const updated = payload.new as Order
        setOrder(prev => prev ? { ...prev, ...updated } : updated)

        if (updated.order_status === 'preparing') {
          toast.success('Your order is being prepared!')
        } else if (updated.order_status === 'ready') {
          toast.success('Order ready! Please collect at counter.', { duration: 8000 })
        } else if (updated.order_status === 'cancelled') {
          toast.error('Order cancelled by cafe.')
        }
      })
      .subscribe()

    const orderSubscription = orderStorage.subscribe(() => {
      fetchOrder()
    })

    return () => { 
      supabase?.removeChannel(channel!)
      orderSubscription()
    }
  }, [orderId])

  const fetchOrder = async () => {
    setIsLoading(true)
    try {
      const response = await fetch(`/api/orders`)
      if (response.ok) {
        const data = await response.json()
        const orders = data.orders || []
        const foundOrder = orders.find((o: any) => o.id === orderId)
        if (foundOrder) {
          setOrder(foundOrder)
          const shop = MOCK_SHOPS.find(s => s.id === foundOrder.shop_id)
          setShopName(shop?.name || 'Your Cafe')
          if (foundOrder.items) setOrderItems(foundOrder.items)
          setIsLoading(false)
          return
        }
      }
    } catch (apiError) {
      console.warn('[Order] API fetch failed:', apiError)
    }

    const supabase = getSupabaseClient()
    if (supabase) {
      try {
        const { data: orderData, error: orderErr } = await supabase
          .from('orders').select('*').eq('id', orderId).maybeSingle()
        if (orderData) {
          setOrder(orderData)
          const { data: shopData } = await supabase
            .from('shops').select('name').eq('id', orderData.shop_id).maybeSingle()
          setShopName(shopData?.name || '')
          const { data: itemsData } = await supabase
            .from('order_items').select('*').eq('order_id', orderId)
          if (itemsData && itemsData.length > 0) {
            const itemIds = itemsData.map((i: any) => i.item_id)
            const { data: menuData } = await supabase
              .from('items').select('id, name').in('id', itemIds)
            setOrderItems(itemsData.map((i: any) => {
              const menu = menuData?.find((m: any) => m.id === i.item_id)
              return { ...i, name: menu?.name || 'Item' }
            }))
          }
          setIsLoading(false)
          return
        }
      } catch (err) {}
    }

    // Ultimate fallback
    const mockOrder: Order = {
      id: orderId,
      bill_number: `TKN-${orderId.slice(-4).toUpperCase()}`,
      final_amount: 150,
      order_status: 'pending',
      payment_status: 'pending',
      created_at: new Date().toISOString(),
      shop_id: 'shop-college-cafe'
    }
    setOrder(mockOrder)
    setShopName('College Cafe')
    setIsLoading(false)
  }

  useEffect(() => {
    if (!order) return
    if (['collected', 'cancelled'].includes(order.order_status)) {
      setTimeLeft('')
      return
    }

    const tick = () => {
      const created = new Date(order.created_at).getTime()
      const expiresAt = created + 15 * 60 * 1000
      const diff = expiresAt - Date.now()

      if (diff <= 0 && !cancelledRef.current) {
        cancelledRef.current = true
        setIsExpired(true)
        setTimeLeft('Expired')
        if (['pending', 'ready'].includes(order.order_status)) {
          fetch('/api/orders', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ orderId: order.id, status: 'cancelled' })
          }).then(() => {
             setOrder(prev => prev ? { ...prev, order_status: 'cancelled' } : prev)
          })
        }
        return
      }

      const mins = Math.floor(diff / 60000)
      const secs = Math.floor((diff % 60000) / 1000)
      setTimeLeft(`${mins}:${secs < 10 ? '0' : ''}${secs}`)
    }

    tick()
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [order?.id, order?.order_status])

  const currentStepIndex = STEPS.findIndex(s => s.key === order?.order_status)

  if (loading || isLoading) return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  if (!order) return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-6 px-6 text-center">
      <div className="w-20 h-20 bg-white/5 rounded-3xl flex items-center justify-center text-slate-500">
        <XCircle size={40} />
      </div>
      <p className="text-xl font-bold text-white">Order missing from system</p>
      <button onClick={() => router.push('/student/home')} className="btn-premium px-10">Return to Hub</button>
    </div>
  )

  const isCancelled = order.order_status === 'cancelled'
  const isCollected = order.order_status === 'collected'

  return (
    <div className="min-h-screen text-slate-900 bg-transparent">
      {/* Header */}
      <div className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-slate-200">
        <div className="max-w-2xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={() => router.push('/student/home')} className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-900 transition-all">
              <ArrowLeft size={20} />
            </button>
            <h1 className="font-bold text-slate-900 text-lg">Order Status</h1>
          </div>
          {timeLeft && !isCancelled && !isCollected && (
             <div className="flex items-center gap-2 bg-blue-50 text-[#0062ff] px-4 py-2 rounded-2xl text-xs font-black uppercase tracking-widest border border-blue-100">
               <Clock size={14} />
               {timeLeft}
             </div>
          )}
        </div>
      </div>

      <main className="max-w-2xl mx-auto px-6 py-10 space-y-8 pb-32">
        {/* Status Card */}
        <div className="glass-card p-10">
          <div className="text-center mb-10">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-4">Token Number</p>
            <div className="relative inline-block">
              <div className="absolute -inset-4 bg-blue-500/10 blur-2xl rounded-full" />
              <h2 className="relative text-6xl font-black text-slate-900 tracking-tighter">
                {order.bill_number.split('-')[1] || 'TOKEN'}
              </h2>
            </div>
            <div className="mt-8 flex items-center justify-center gap-2 text-slate-400">
               <MapPin size={14} className="text-[#0062ff]" />
               <span className="text-xs font-bold uppercase tracking-widest">{shopName}</span>
            </div>
          </div>

          {/* Stepper */}
          {!isCancelled && (
            <div className="relative pt-4">
              <div className="absolute top-10 left-10 right-10 h-px bg-slate-100" />
              <div className="flex justify-between relative">
                {STEPS.map((step, idx) => {
                  const isCompleted = currentStepIndex >= idx
                  const isCurrent = currentStepIndex === idx
                  const Icon = step.icon
                  return (
                    <div key={step.key} className="flex flex-col items-center gap-4 z-10">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-500 ${isCompleted ? 'bg-[#0062ff] text-white shadow-lg shadow-blue-500/20' : 'bg-slate-100 text-slate-400'} ${isCurrent ? 'ring-4 ring-blue-500/10 scale-110' : ''}`}>
                        <Icon size={20} />
                      </div>
                      <span className={`text-[9px] font-black uppercase tracking-widest ${isCompleted ? 'text-[#0062ff]' : 'text-slate-400'}`}>{step.label}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {isCancelled && (
            <div className="flex flex-col items-center gap-3 p-6 bg-red-50 border border-red-100 rounded-3xl text-red-500">
              <XCircle size={32} />
              <p className="font-black uppercase tracking-widest text-xs">Order Cancelled</p>
            </div>
          )}
        </div>

        {/* Receipt Section */}
        <div className="glass-card overflow-hidden">
          <div className="p-8 border-b border-slate-50 flex items-center gap-3">
            <Receipt size={20} className="text-[#0062ff]" />
            <h3 className="font-black text-slate-900 uppercase tracking-tight">Order Receipt</h3>
          </div>
          <div className="divide-y divide-slate-50">
            {orderItems.map((item, idx) => (
              <div key={idx} className="p-8 flex items-center justify-between group hover:bg-slate-50 transition-all">
                <div className="flex items-center gap-6">
                   <div className="w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center text-2xl">
                     {item.name?.toLowerCase().includes('biriyani') ? '🍛' : 
                      item.name?.toLowerCase().includes('tea') || item.name?.toLowerCase().includes('coffee') ? '☕' : 
                      item.name?.toLowerCase().includes('juice') ? '🥤' : 
                      item.name?.toLowerCase().includes('ice cream') ? '🍦' : '🥡'}
                   </div>
                   <div>
                     <p className="font-black text-slate-900 uppercase tracking-tight">{item.name}</p>
                     <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Qty: {item.quantity}</p>
                   </div>
                </div>
                <p className="font-black text-slate-900">₹{(item.price_at_order * item.quantity).toFixed(0)}</p>
              </div>
            ))}
          </div>
          <div className="p-10 bg-[#eff4ff] border-t border-slate-50 flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Amount</p>
              <p className="text-sm font-bold text-[#0062ff] uppercase tracking-widest">Paid via Cash</p>
            </div>
            <p className="text-4xl font-black text-slate-900">₹{order.final_amount.toFixed(0)}</p>
          </div>
        </div>

        {/* Action Button */}
        <button onClick={() => router.push('/student/home')} className="btn-student w-full py-6 flex items-center justify-center gap-3 group">
          <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
          <span className="text-sm font-black uppercase tracking-widest">Back to Hub</span>
        </button>
      </main>
    </div>
  )
}
