'use client'

import { useEffect, useState, useMemo, useCallback } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'
import { getSupabaseClient } from '@/lib/supabase-client'
import { getSmartItemImage, getSmartShopImage } from '@/lib/auto-image'
import { useDebounce, useImagePreloader } from '@/lib/performance-hooks'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ArrowLeft, ShoppingCart, Star, Clock, Minus, Plus, Package } from 'lucide-react'
import { toast } from 'sonner'
import { MOCK_ITEMS, MOCK_SHOPS } from '@/lib/mock-data'
import { getMockShops, getMockItems } from '@/lib/mock-persistence'

interface MenuItem {
  id: string
  name: string
  description: string
  price: number
  image_url: string
  is_available: boolean
  category: string
}

interface Shop {
  id: string
  name: string
  description: string
  image_url: string
  rating: number
  is_active: boolean
}

export default function ShopDetail() {
  const router = useRouter()
  const params = useParams()
  const shopId = params.id as string
  const { user, loading } = useAuth()
  const [shop, setShop] = useState<Shop | null>(null)
  const [items, setItems] = useState<MenuItem[]>([])
  const [cart, setCart] = useState<{ [key: string]: number }>({})
  const [isLoading, setIsLoading] = useState(true)
  const [activeCategory, setActiveCategory] = useState<string>('All')

  useEffect(() => {
    if (!loading && !user) router.push('/')
  }, [user, loading, router])

  useEffect(() => {
    if (shopId) {
      fetchShopAndItems()
      
      const supabase = getSupabaseClient()
      if (!supabase || (user && user.id.startsWith('mock'))) {
        console.log('[v0] Real-time item updates disabled (Supabase offline or mock user)')
        return
      }

      try {
        // Real-time item availability updates
        const channel = supabase.channel(`shop_items_${shopId}`)
          .on('postgres_changes', {
            event: 'UPDATE',
            schema: 'public',
            table: 'items',
            filter: `shop_id=eq.${shopId}`,
          }, (payload) => {
            setItems(prev => prev.map(item =>
              item.id === payload.new.id
                ? { ...item, is_available: payload.new.is_available }
                : item
            ))
            if (!payload.new.is_available) {
              toast.warning(`"${payload.new.name}" is now out of stock`)
              // Remove from cart if unavailable
              setCart(prev => {
                const newCart = { ...prev }
                delete newCart[payload.new.id]
                return newCart
              })
            }
          })
          .subscribe()

        return () => { supabase.removeChannel(channel) }
      } catch (e) {
        console.warn('[v0] Failed to setup realtime item updates:', e)
      }
    }
  }, [shopId])


  const fetchShopAndItems = async () => {
    const supabase = getSupabaseClient()
    let shopData = null
    let itemsData = []

    try {
      if (supabase) {
        // Fetch shop and items in parallel for faster loading
        const [shopRes, itemsRes] = await Promise.allSettled([
          supabase.from('shops').select('*').eq('id', shopId).maybeSingle(),
          supabase.from('items').select('*').eq('shop_id', shopId).order('category')
        ])
        
        if (shopRes.status === 'fulfilled' && shopRes.value.data) {
          shopData = shopRes.value.data
        }
        if (itemsRes.status === 'fulfilled' && itemsRes.value.data) {
          itemsData = itemsRes.value.data
        }
      }

      // Fallback to persistent mock data if not found or DB failed
      if (!shopData) {
        const mockShops = getMockShops()
        shopData = mockShops.find((s: any) => s.id === shopId) || mockShops[0]
      }
      
      if (itemsData.length === 0) {
        itemsData = getMockItems(shopId)
      }

      setShop({
        ...shopData,
        image_url: shopData.image_url && shopData.image_url !== '' 
          ? shopData.image_url 
          : getSmartShopImage(shopData.name, shopData.description)
      })
      
      setItems(itemsData.map((item: any) => ({
        ...item,
        is_available: item.is_available ?? true,
        category: item.category || 'General',
        image_url: item.image_url && item.image_url !== '' 
          ? item.image_url 
          : getSmartItemImage(item.name, item.description)
      })))
    } catch (error) {
      console.error('Failed to load shop details:', error)
      toast.error('Using offline menu mode')
      
      // Force mock fallback on error
      const mockShops = getMockShops()
      const mockShop = mockShops.find((s: any) => s.id === shopId) || mockShops[0]
      setShop({
        ...mockShop,
        image_url: mockShop.image_url && mockShop.image_url !== '' 
          ? mockShop.image_url 
          : getSmartShopImage(mockShop.name, mockShop.description)
      })
      setItems(getMockItems(shopId).map((item: any) => ({
        ...item,
        is_available: true,
        category: item.category || 'General',
        image_url: item.image_url && item.image_url !== '' 
          ? item.image_url 
          : getSmartItemImage(item.name, item.description)
      })))
    } finally {
      setIsLoading(false)
    }
  }

  const addToCart = (item: MenuItem) => {
    if (!item.is_available) {
      toast.error('This item is out of stock')
      return
    }
    setCart(prev => ({ ...prev, [item.id]: (prev[item.id] || 0) + 1 }))
    toast.success(`${item.name} added!`, { duration: 1500 })
  }

  const removeFromCart = (itemId: string) => {
    setCart(prev => {
      const newCart = { ...prev }
      if (newCart[itemId] > 1) newCart[itemId]--
      else delete newCart[itemId]
      return newCart
    })
  }

  const getCartTotal = useCallback(() => {
    return Object.entries(cart).reduce((total, [itemId, qty]) => {
      const item = items.find(i => i.id === itemId)
      return total + (item?.price || 0) * qty
    }, 0)
  }, [cart, items])

  const handleCheckout = () => {
    if (Object.keys(cart).length === 0) {
      toast.error('Your cart is empty')
      return
    }
    router.push(`/student/checkout?shopId=${shopId}&cart=${encodeURIComponent(JSON.stringify(cart))}`)
  }

  // Preload images for better UX
  const itemImages = useMemo(() => items.map(item => item.image_url), [items])
  useImagePreloader(itemImages)

  // Debounced cart operations to prevent excessive re-renders
  const debouncedCart = useDebounce(cart, 300)

  // Memoized calculations
  const cartTotal = useMemo(() => {
    return Object.entries(debouncedCart).reduce((total, [itemId, qty]) => {
      const item = items.find(i => i.id === itemId)
      return total + (item?.price || 0) * qty
    }, 0)
  }, [debouncedCart, items])

  const itemsInCart = useMemo(() => {
    return Object.values(debouncedCart).reduce((a, b) => a + b, 0)
  }, [debouncedCart])

  // Memoized filtered items
  const filteredItems = useMemo(() => {
    return activeCategory === 'All'
      ? items
      : items.filter(i => (i.category || 'Other') === activeCategory)
  }, [items, activeCategory])

  // Memoized categories
  const categories = useMemo(() => {
    return ['All', ...Array.from(new Set(items.map(i => i.category || 'Other').filter(Boolean)))]
  }, [items])

  if (loading || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-slate-900 to-slate-800">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-white text-lg font-medium">Loading menu...</p>
        </div>
      </div>
    )
  }

  if (!shop) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Package className="mx-auto mb-4 text-slate-400" size={48} />
          <p className="text-xl font-semibold text-slate-600">Shop not found</p>
          <Button className="mt-4" onClick={() => router.back()}>Go Back</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-transparent text-slate-900">
      {/* Immersive Hero Header */}
      <div className="relative h-[45vh] w-full overflow-hidden">
        <img
          src={shop.image_url}
          alt={shop.name}
          className="w-full h-full object-cover scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#f0f4ff] via-transparent to-transparent" />

        {/* Floating Controls */}
        <div className="absolute top-0 left-0 right-0 p-6 flex justify-between items-center z-20">
          <button
            onClick={() => router.back()}
            className="w-12 h-12 bg-white/80 backdrop-blur-md text-slate-900 rounded-2xl flex items-center justify-center hover:bg-white transition-all shadow-xl"
          >
            <ArrowLeft size={24} />
          </button>

          {itemsInCart > 0 && (
            <button
              onClick={handleCheckout}
              className="bg-[#0062ff] text-white rounded-2xl px-6 py-3 flex items-center gap-3 font-black shadow-2xl shadow-blue-500/20 hover:bg-blue-700 transition-all active:scale-95"
            >
              <ShoppingCart size={20} />
              <span>{itemsInCart} ITEMS · ₹{cartTotal.toFixed(0)}</span>
            </button>
          )}
        </div>

        {/* Shop Profile Detail */}
        <div className="absolute bottom-0 left-0 right-0 p-8 md:p-12 z-10">
          <div className="max-w-6xl mx-auto">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="flex-1 min-w-[300px]">
                <div className="flex items-center gap-3 mb-4">
                  <span className="bg-[#0062ff] text-white text-[10px] font-black uppercase tracking-[0.2em] px-3 py-1 rounded-full">
                    Top Rated Cafe
                  </span>
                  <div className="flex items-center gap-1 text-amber-400">
                    <Star size={16} fill="currentColor" />
                    <span className="text-slate-900 font-black">{(shop.rating ?? 5).toFixed(1)}</span>
                  </div>
                </div>
                <h1 className="text-5xl md:text-6xl font-black text-slate-900 tracking-tight mb-4">{shop.name}</h1>
                <p className="text-slate-600 text-lg font-medium max-w-2xl leading-relaxed">{shop.description}</p>
              </div>
              
              <div className="flex items-center gap-6 bg-white/60 backdrop-blur-2xl p-6 rounded-[2rem] border border-white shadow-2xl">
                <div className="text-center">
                  <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-1">Time</p>
                  <div className="text-slate-900 font-black flex items-center gap-1.5">
                    <Clock size={16} className="text-[#0062ff]" /> 15-20m
                  </div>
                </div>
                <div className="w-px h-8 bg-slate-200" />
                <div className="text-center">
                  <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-1">Status</p>
                  <div className={`font-black flex items-center gap-1.5 ${shop.is_active ? 'text-green-600' : 'text-red-600'}`}>
                    <div className={`w-2 h-2 rounded-full ${shop.is_active ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
                    {shop.is_active ? 'OPEN' : 'CLOSED'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Menu Navigation */}
      <div className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl border-b border-slate-100">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <div className="flex items-center gap-3 overflow-x-auto pb-1 no-scrollbar">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`whitespace-nowrap px-6 py-2.5 rounded-2xl text-sm font-black transition-all duration-300 ${
                  activeCategory === cat
                    ? 'bg-[#0062ff] text-white shadow-xl shadow-blue-500/20'
                    : 'bg-slate-50 text-slate-500 hover:bg-slate-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Menu Grid */}
      <div className="max-w-6xl mx-auto px-6 py-12">
        {filteredItems.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className={`group glass-card overflow-hidden transition-all duration-500 ${!item.is_available ? 'grayscale opacity-60' : ''}`}
              >
                <div className="relative h-48 overflow-hidden">
                  <img
                    src={item.image_url}
                    alt={item.name}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                  />
                  {!item.is_available && (
                    <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px] flex items-center justify-center">
                      <span className="bg-slate-900 text-white font-black text-xs px-4 py-2 rounded-xl shadow-xl uppercase tracking-widest">
                        Sold Out
                      </span>
                    </div>
                  )}
                  {item.category && item.is_available && (
                    <span className="absolute top-4 left-4 bg-white/60 backdrop-blur-md text-slate-900 text-[10px] font-black px-3 py-1.5 rounded-lg uppercase tracking-wider">
                      {item.category}
                    </span>
                  )}
                </div>
                
                <div className="p-8">
                  <div className="flex justify-between items-start gap-4 mb-4">
                    <h3 className="font-black text-slate-900 text-xl leading-tight group-hover:text-[#0062ff] transition-colors">{item.name}</h3>
                    <span className="text-2xl font-black text-slate-900">₹{item.price}</span>
                  </div>
                  <p className="text-slate-500 font-medium text-sm leading-relaxed mb-8 line-clamp-2">{item.description}</p>
                  
                  <div className="flex items-center justify-between mt-auto">
                    {item.is_available ? (
                      cart[item.id] ? (
                        <div className="flex items-center gap-4 bg-slate-100 rounded-2xl px-2 py-2 w-full justify-between">
                          <button
                            onClick={() => removeFromCart(item.id)}
                            className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-white transition-all shadow-sm"
                          >
                            <Minus size={18} />
                          </button>
                          <span className="w-6 text-center font-black text-lg text-slate-900">{cart[item.id]}</span>
                          <button
                            onClick={() => addToCart(item)}
                            className="w-10 h-10 bg-[#0062ff] text-white rounded-xl flex items-center justify-center hover:bg-blue-700 transition-colors shadow-lg shadow-blue-500/20"
                          >
                            <Plus size={18} />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => addToCart(item)}
                          className="w-full bg-[#eff4ff] hover:bg-[#0062ff] hover:text-white text-[#0062ff] py-4 rounded-2xl font-black transition-all duration-300 flex items-center justify-center gap-2 group/btn active:scale-95"
                        >
                          <Plus size={18} className="group-hover/btn:rotate-90 transition-transform" />
                          ADD TO ORDER
                        </button>
                      )
                    ) : (
                      <div className="w-full py-4 text-center text-slate-400 font-black text-sm border-2 border-dashed border-slate-100 rounded-2xl">
                        UNAVAILABLE
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-32 bg-white rounded-[3rem] border border-dashed border-slate-200">
            <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6 shadow-xl">
              <Package size={40} className="text-slate-200" />
            </div>
            <p className="text-2xl font-black text-slate-900">Menu is empty</p>
            <p className="text-slate-500 font-medium mt-2">The chef is preparing something special!</p>
          </div>
        )}
      </div>

      {/* Floating Checkout Bar */}
      {itemsInCart > 0 && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 w-full max-w-lg px-6 z-50">
          <button
            onClick={handleCheckout}
            className="w-full bg-slate-900 text-white p-6 rounded-3xl shadow-[0_32px_64px_-16px_rgba(0,0,0,0.3)] hover:bg-black transition-all active:scale-[0.98] flex items-center justify-between group"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#0062ff] rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <ShoppingCart size={24} />
              </div>
              <div className="text-left">
                <p className="text-xs font-black text-white/50 uppercase tracking-widest leading-none mb-1">In your bag</p>
                <p className="font-black text-xl leading-none">{itemsInCart} items</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs font-black text-white/50 uppercase tracking-widest leading-none mb-1">Subtotal</p>
              <p className="font-black text-2xl leading-none text-blue-300">₹{cartTotal.toFixed(0)}</p>
            </div>
          </button>
        </div>
      )}
    </div>
  )
}
