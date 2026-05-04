'use client'

import React from "react"

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'
import { getSupabaseClient } from '@/lib/supabase-client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import Link from 'next/link'
import { LogOut, Plus, Trash2, Edit2, TrendingUp, Bell, Check, X, Sparkles, ImageIcon, Clock, ShoppingBag, Upload, Loader2, ChefHat, MoreVertical } from 'lucide-react'
import { toast } from 'sonner'
import { getSmartItemImage, getSmartShopImage } from '@/lib/auto-image'
import { MOCK_SHOPS, MOCK_ITEMS } from '@/lib/mock-data'
import { getMockShops, getMockItems, saveMockItems, updateMockShop } from '@/lib/mock-persistence'
import { orderStorage } from '@/lib/order-storage'

// Utility to compress base64 images for localStorage
const compressImage = async (base64: string, maxWidth = 800): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image()
    img.src = base64
    img.onload = () => {
      const canvas = document.createElement('canvas')
      const scale = Math.min(1, maxWidth / img.width)
      canvas.width = img.width * scale
      canvas.height = img.height * scale
      const ctx = canvas.getContext('2d')
      ctx?.drawImage(img, 0, 0, canvas.width, canvas.height)
      resolve(canvas.toDataURL('image/jpeg', 0.7)) // Compress to 70% quality JPEG
    }
  })
}


interface Shop {
  id: string
  name: string
  description: string
  image_url: string
  rating: number
  is_active: boolean
}

interface MenuItem {
  id: string
  name: string
  description: string
  price: number
  image_url: string
  is_available: boolean
}

interface Order {
  id: string
  bill_number: string
  total_amount: number
  final_amount: number
  order_status: 'pending' | 'preparing' | 'ready' | 'collected' | 'cancelled'
  created_at: string
  student_id: string
  shop_id: string
}

export default function OwnerDashboard() {
  const router = useRouter()
  const { user, signOut, loading } = useAuth()
  const [shop, setShop] = useState<Shop | null>(null)
  const [items, setItems] = useState<MenuItem[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showAddItem, setShowAddItem] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    image_url: '',
  })
  const [editingId, setEditingId] = useState<string | null>(null)
  const [autoImagePreview, setAutoImagePreview] = useState('')
  const [setupData, setSetupData] = useState({
    name: '',
    description: '',
  })
  const [isSettingUp, setIsSettingUp] = useState(false)
  const [isUploading, setIsUploading] = useState(false)

  const [autoShopImagePreview, setAutoShopImagePreview] = useState('')

  // Update image preview when name/description changes
  const handleNameChange = (name: string) => {
    const newForm = { ...formData, name }
    setFormData(newForm)
    if (!newForm.image_url) {
      setAutoImagePreview(getSmartItemImage(name, newForm.description))
    }
  }

  const handleDescriptionChange = (description: string) => {
    const newForm = { ...formData, description }
    setFormData(newForm)
    if (!newForm.image_url) {
      setAutoImagePreview(getSmartItemImage(newForm.name, description))
    }
  }

  const handleShopNameChange = (name: string) => {
    setSetupData({ ...setupData, name })
    setAutoShopImagePreview(getSmartShopImage(name))
  }

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/')
    }
  }, [user, loading, router])

  useEffect(() => {
    const supabase = getSupabaseClient()
    let subscription: any = null
    let expiryCheck: any = null

    if (!loading && user) {
      fetchData()
      
      subscription = setupRealtimeSubscription()
      
      expiryCheck = setInterval(() => {
        checkExpiredOrders()
      }, 60000)

      // Real-time subscription to order changes (Demo Mode)
      const orderSubscription = orderStorage.subscribe(() => {
        const currentShopId = shop?.id || 'shop-college-cafe'
        fetchRealOrders(currentShopId)
      })

      return () => {
        if (subscription) supabase?.removeChannel(subscription)
        if (expiryCheck) clearInterval(expiryCheck)
        orderSubscription()
      }
    } else if (!loading && !user) {
      setIsLoading(false)
    }
  }, [loading, user])

  const checkExpiredOrders = async () => {
    const supabase = getSupabaseClient()
    if (!supabase || orders.length === 0) return

    const now = Date.now()
    const expiredOrderIds: string[] = []

    orders.forEach(order => {
      if (['pending', 'preparing', 'ready'].includes(order.order_status)) {
        const createdAt = new Date(order.created_at).getTime()
        const diff = now - createdAt
        if (diff > 15 * 60 * 1000) {
          expiredOrderIds.push(order.id)
        }
      }
    })

    if (expiredOrderIds.length > 0) {
      try {
        const { error } = await supabase
          .from('orders')
          .update({ order_status: 'cancelled', updated_at: new Date().toISOString() })
          .in('id', expiredOrderIds)
          .in('order_status', ['pending', 'preparing', 'ready'])

        if (!error) {
          toast.info(`${expiredOrderIds.length} orders cancelled due to 15-min timeout.`)
          fetchData()
        }
      } catch (err) {
        console.error('Failed to auto-cancel orders:', err)
      }
    }
  }

  const setupRealtimeSubscription = () => {
    const supabase = getSupabaseClient()
    if (!supabase || !user) return null

    const subscription = supabase
      .channel('owner_orders_updates')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'orders',
        },
        async (payload) => {
          const newOrder = payload.new as Order
          console.log('[Owner] New order received:', newOrder)
          
          // Get current shop data (could be mock or real)
          const currentShopId = shop?.id || 'shop-college-cafe' // Default to College Cafe
          
          // For demo mode, accept orders for Blueberry Bistro
          if (newOrder.shop_id === currentShopId) {
            toast.info(`New Order! Bill #${newOrder.bill_number.split('-')[1] || newOrder.bill_number}`, {
              description: `Amount: ₹${newOrder.final_amount}. New order received from student.`,
              duration: 8000,
              icon: <Bell className="text-orange-500" />,
            })
            // Refresh order list
            await fetchRealOrders(currentShopId)
          }
        }
      )
      .subscribe()

    return subscription
  }

  const fetchData = async () => {
    const supabase = getSupabaseClient()
    if (!supabase || !user) {
      setIsLoading(false)
      // Use mock data for demo mode
      useMockShopData()
      return
    }

    try {
      // Get shop
      let currentShop = null
      const { data: shopData, error: shopError } = await supabase
        .from('shops')
        .select('*')
        .eq('owner_id', user?.id)
        .maybeSingle()

      if (shopError || !shopData) {
        console.log('[Owner] No shop found in database, using mock data')
        // Use mock data for demo mode
        useMockShopData()
        return
      }

      if (shopData) {
        setShop({
          ...shopData,
          image_url: shopData.image_url || getSmartShopImage(shopData.name)
        })

        // Get items
        const { data: itemsData, error: itemsError } = await supabase
          .from('items')
          .select('*')
          .eq('shop_id', shopData.id)

        if (itemsError) throw itemsError
        setItems(itemsData || [])

        // Get orders
        const { data: ordersData, error: ordersError } = await supabase!
          .from('orders')
          .select('*')
          .eq('shop_id', shopData.id)
          .order('created_at', { ascending: false })

        if (ordersError) throw ordersError
        setOrders(ordersData || [])
      }
    } catch (error) {
      console.error('[Owner] Error fetching data:', error)
      // Fall back to mock data
      useMockShopData()
    } finally {
      setIsLoading(false)
    }
  }

  const handleManualRefresh = async () => {
    console.log('[Owner] Manual refresh triggered')
    const currentShopId = shop?.id || 'shop-college-cafe'
    await fetchRealOrders(currentShopId)
    toast.info('Orders refreshed')
  }

  const useMockShopData = async () => {
    console.log('[Owner] Using mock shop data')
    
    // Check if user has a specific cafe assigned in metadata (from login)
    const preferredCafeName = user?.user_metadata?.cafe_name
    console.log('[Owner] Preferred cafe name:', preferredCafeName)
    
    const shops = getMockShops()
    let mockShop = null
    if (preferredCafeName) {
      mockShop = shops.find((s: any) => 
        s.name.toLowerCase() === preferredCafeName.toLowerCase() ||
        s.id.toLowerCase().includes(preferredCafeName.toLowerCase().replace(/\s+/g, '-'))
      )
    }
    
    // Fallback to College Cafe or first shop
    if (!mockShop) {
      mockShop = shops.find((shop: any) => shop.name === 'College Cafe') || shops[0]
    }
    
    setShop({
      ...mockShop,
      image_url: mockShop.image_url || getSmartShopImage(mockShop.name)
    })
    
    // Use mock items for the selected shop from persistence
    const mockItems = getMockItems(mockShop.id) || []
    setItems(mockItems.map((item: any) => ({
      ...item,
      image_url: item.image_url || getSmartItemImage(item.name)
    })))
    
    // Try to fetch real orders even with mock shop data
    await fetchRealOrders(mockShop.id)
    setIsLoading(false)
  }

  const fetchRealOrders = async (shopId: string) => {
    console.log('[Owner] fetchRealOrders called with shopId:', shopId)
    
    // 1. First, check local in-memory storage (for orders created in this session)
    const localMemoryOrders: Order[] = []
    
    // 2. Fetch from our API (which has the server-side in-memory orders)
    let apiOrders: Order[] = []
    try {
      const response = await fetch(`/api/orders?shopId=${shopId}`)
      if (response.ok) {
        const data = await response.json()
        apiOrders = data.orders || []
        console.log('[Owner] Found orders from API:', apiOrders.length)
      }
    } catch (apiError) {
      console.error('[Owner] API fetch error:', apiError)
    }
    
    // 3. Fallback/Complement with database if available
    const supabase = getSupabaseClient()
    let dbOrders: Order[] = []
    if (supabase) {
      try {
        console.log('[Owner] Fetching real orders from Supabase for shop:', shopId)
        const { data, error } = await supabase
          .from('orders')
          .select('*')
          .eq('shop_id', shopId)
          .order('created_at', { ascending: false })

        if (error) {
          console.warn('[Owner] Supabase fetch warning:', error.message || error)
        } else {
          dbOrders = data || []
          console.log('[Owner] Found orders in database:', dbOrders.length)
        }
      } catch (dbError) {
        console.warn('[Owner] Supabase connection hint:', dbError)
      }
    }

    // Merge all sources, avoiding duplicates by ID
    const allOrdersMap = new Map<string, Order>()
    
    // Add database orders first (considered source of truth for persisted data)
    dbOrders.forEach(o => allOrdersMap.set(o.id, o))
    
    // Add API orders (server-side memory for demo mode)
    apiOrders.forEach(o => allOrdersMap.set(o.id, o))
    
    // Add local session orders
    localMemoryOrders.forEach(o => allOrdersMap.set(o.id, o))

    const mergedOrders = Array.from(allOrdersMap.values())
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    
    console.log('[Owner] Total merged orders:', mergedOrders.length)
    setOrders(mergedOrders)
  }

  const handleSetupShop = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    const supabase = getSupabaseClient()
    if (!supabase) return
    setIsSettingUp(true)

    try {
      // First, ensure a profile exists for this user (in case the trigger didn't run)
      const { error: profileError } = await supabase
        .from('profiles')
        .upsert({
          id: user.id,
          email: user.email || '',
          full_name: user.user_metadata?.full_name || setupData.name,
          phone: user.user_metadata?.phone || '',
          user_type: 'owner',
        }, { onConflict: 'id' })

      if (profileError) {
        console.warn('[v0] Profile upsert warning:', profileError)
        // Don't throw — profile may already exist
      }

      // Now create the shop
      const { error: shopError } = await supabase
        .from('shops')
        .insert({
          owner_id: user.id,
          name: setupData.name,
          description: setupData.description,
          is_active: false,
          image_url: getSmartShopImage(setupData.name)
        })

      if (shopError) throw shopError
      toast.success('Cafe setup successful! You can now add items.')
      fetchData()
    } catch (error: any) {
      toast.error(error.message || 'Failed to setup cafe')
    } finally {
      setIsSettingUp(false)
    }
  }

  const handleToggleShopVisibility = async () => {
    if (!shop) return
    const supabase = getSupabaseClient()
    if (!supabase) return
    const newStatus = !shop.is_active
    
    try {
      const { error } = await supabase
        .from('shops')
        .update({ is_active: newStatus })
        .eq('id', shop.id)

      if (error) throw error
      toast.success(newStatus ? 'Shop is now visible to students!' : 'Shop is now hidden from students.')
      fetchData()
    } catch (error: any) {
      toast.error('Failed to update shop visibility')
    }
  }

  const handleUploadShopImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !shop) return

    // If in demo mode (mock shop), just use local preview
    // Mock IDs in this project start with 'shop-' or 'mock-'
    if (shop.id.startsWith('mock-') || shop.id.startsWith('shop-')) {
      const reader = new FileReader()
      reader.onloadend = async () => {
        const compressed = await compressImage(reader.result as string, 1200)
        setShop({ ...shop, image_url: compressed })
        updateMockShop(shop.id, { image_url: compressed })
        toast.success('Shop photo updated and synced!')
      }
      reader.readAsDataURL(file)
      return
    }

    const supabase = getSupabaseClient()
    if (!supabase) return

    setIsUploading(true)
    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `${shop.id}-${Date.now()}.${fileExt}`
      const filePath = `shops/${fileName}`

      const { error } = await supabase.storage
        .from('shop-images')
        .upload(filePath, file)

      if (error) throw error

      const { data: { publicUrl } } = supabase.storage
        .from('shop-images')
        .getPublicUrl(filePath)

      const { error: updateError } = await supabase
        .from('shops')
        .update({ image_url: publicUrl })
        .eq('id', shop.id)

      if (updateError) throw updateError

      setShop({ ...shop, image_url: publicUrl })
      toast.success('Shop photo updated successfully!')
    } catch (error: any) {
      toast.error(error.message || 'Failed to upload photo')
    } finally {
      setIsUploading(false)
    }
  }

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // If in demo mode (mock shop), just use local preview
    if (!shop || shop.id.startsWith('mock-') || shop.id.startsWith('shop-')) {
      const reader = new FileReader()
      reader.onloadend = async () => {
        const compressed = await compressImage(reader.result as string, 800)
        setFormData({ ...formData, image_url: compressed })
        setAutoImagePreview(compressed)
        toast.success('Item image updated and synced!')
      }
      reader.readAsDataURL(file)
      return
    }

    const supabase = getSupabaseClient()
    if (!supabase) return

    setIsUploading(true)
    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `${Date.now()}.${fileExt}`
      const filePath = `items/${fileName}`

      const { error } = await supabase.storage
        .from('item-images')
        .upload(filePath, file)

      if (error) throw error

      const { data: { publicUrl } } = supabase.storage
        .from('item-images')
        .getPublicUrl(filePath)

      setFormData({ ...formData, image_url: publicUrl })
      setAutoImagePreview(publicUrl)
      toast.success('Image uploaded successfully!')
    } catch (error: any) {
      toast.error(error.message || 'Failed to upload image')
    } finally {
      setIsUploading(false)
    }
  }

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!shop) {
      toast.error('No shop found')
      return
    }
    const supabase = getSupabaseClient()
    if (!supabase) return

    try {
      if (shop.id.startsWith('mock-') || shop.id.startsWith('shop-')) {
        const newItem = {
          id: editingId || `mock-item-${Date.now()}`,
          name: formData.name,
          description: formData.description,
          price: parseFloat(formData.price),
          image_url: formData.image_url,
          is_available: true,
        }
        if (editingId) {
          const updatedItems = items.map(i => i.id === editingId ? newItem : i)
          setItems(updatedItems)
          saveMockItems(shop.id, updatedItems)
          toast.success('Item updated successfully (Mock)')
        } else {
          const updatedItems = [...items, newItem]
          setItems(updatedItems)
          saveMockItems(shop.id, updatedItems)
          toast.success('Item added successfully (Mock)')
        }
        setFormData({ name: '', description: '', price: '', image_url: '' })
        setEditingId(null)
        setShowAddItem(false)
        return
      }

      if (editingId) {
        const { error } = await supabase
          .from('items')
          .update({
            name: formData.name,
            description: formData.description,
            price: parseFloat(formData.price),
            image_url: formData.image_url || getSmartItemImage(formData.name, formData.description),
          })
          .eq('id', editingId)

        if (error) throw error
        toast.success('Item updated successfully')
      } else {
        const resolvedImage = formData.image_url || getSmartItemImage(formData.name, formData.description)
        const { error } = await supabase.from('items').insert({
          shop_id: shop.id,
          name: formData.name,
          description: formData.description,
          price: parseFloat(formData.price),
          image_url: resolvedImage,
          is_available: true,
        })

        if (error) throw error
        toast.success('Item added successfully')
        
        // Ask to publish if not active
        if (shop && !shop.is_active) {
          toast('Item added!', {
            description: 'Your shop is currently not visible to students. Would you like to publish it now?',
            action: {
              label: 'Publish Now',
              onClick: () => handleToggleShopVisibility(),
            },
          })
        }
      }

      setFormData({ name: '', description: '', price: '', image_url: '' })
      setAutoImagePreview('')
      setEditingId(null)
      setShowAddItem(false)
      fetchData()
    } catch (error: any) {
      toast.error(error.message || 'Failed to add item')
    }
  }

  const handleDeleteItem = async (itemId: string) => {
    const supabase = getSupabaseClient()
    if (!supabase) return
    try {
      if (itemId.startsWith('mock-') || itemId.startsWith('item-')) {
        const updatedItems = items.filter(i => i.id !== itemId)
        setItems(updatedItems)
        saveMockItems(shop.id, updatedItems)
        toast.success('Item deleted successfully (Mock)')
        return
      }
      const { error } = await supabase.from('items').delete().eq('id', itemId)
      if (error) throw error
      toast.success('Item deleted successfully')
      fetchData()
    } catch (error: any) {
      toast.error('Failed to delete item')
    }
  }

  const handleEditItem = (item: MenuItem) => {
    setFormData({
      name: item.name,
      description: item.description,
      price: item.price.toString(),
      image_url: item.image_url,
    })
    setAutoImagePreview(item.image_url || getSmartItemImage(item.name, item.description))
    setEditingId(item.id)
    setShowAddItem(true)
  }

  const handleToggleAvailability = async (itemId: string, available: boolean) => {
    const supabase = getSupabaseClient()
    if (!supabase) return
    try {
      if (itemId.startsWith('mock-') || itemId.startsWith('item-')) {
        const updatedItems = items.map(i => i.id === itemId ? { ...i, is_available: !available } : i)
        setItems(updatedItems)
        saveMockItems(shop.id, updatedItems)
        toast.success(available ? 'Item marked as unavailable (Mock)' : 'Item marked as available (Mock)')
        return
      }
      const { error } = await supabase
        .from('items')
        .update({ is_available: !available })
        .eq('id', itemId)

      if (error) throw error
      toast.success(available ? 'Item marked as unavailable' : 'Item marked as available')
      fetchData()
    } catch (error: any) {
      toast.error('Failed to update item')
    }
  }

  const updateOrderStatus = async (orderId: string, order_status: string) => {
    console.log('[Owner] Updating order status:', { orderId, order_status })
    
    // 1. Update local storage for real-time demo mode
    orderStorage.updateOrderStatus(orderId, order_status as any)
    

    
    // 2. Update via API (server-side memory)
    try {
      const response = await fetch('/api/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, status: order_status })
      })
      
      if (response.ok) {
        console.log('[Owner] API update successful')
      }
    } catch (apiError) {
      console.error('[Owner] API update error:', apiError)
    }
    
    // 3. Try to update in database if available
    const supabase = getSupabaseClient()
    if (supabase) {
      try {
        const { error } = await supabase
          .from('orders')
          .update({ order_status, updated_at: new Date().toISOString() })
          .eq('id', orderId)

        if (error) {
          console.log('[Owner] Database update failed:', error)
        } else {
          console.log('[Owner] Order status updated in database')
        }
      } catch (error) {
        console.error('[Owner] Error updating database:', error)
      }
    }
    
    // Refresh the order list to reflect changes
    const currentShopId = shop?.id || 'shop-college-cafe'
    fetchRealOrders(currentShopId)
    toast.success(`Order marked as ${order_status}`)
  }

  const handleLogout = async () => {
    try {
      await signOut()
      router.push('/')
    } catch (error) {
      toast.error('Failed to logout')
    }
  }

  if (loading || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl font-semibold">Loading...</div>
      </div>
    )
  }

  const totalOrders = orders.length
  const totalRevenue = orders
    .filter((o) => o.order_status === 'collected')
    .reduce((sum, o) => sum + o.final_amount, 0)
  
  // Active Orders = pending + preparing + ready
  const activeOrdersCount = orders.filter((o) => 
    ['pending', 'preparing', 'ready'].includes(o.order_status)
  ).length
  const pendingOrders = orders.filter((o) => o.order_status === 'pending').length

  return (
    <div className="min-h-screen text-slate-900 bg-transparent">
      {/* Premium Header */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-[#ff5722] rounded-2xl flex items-center justify-center text-white shadow-lg shadow-orange-500/20">
              <ChefHat size={26} />
            </div>
            <div>
              <span className="text-2xl font-black tracking-tight leading-none block text-slate-900 uppercase">CAMFE</span>
              <span className="text-[10px] font-black uppercase tracking-[0.3em] text-[#ff5722]">Owner Terminal</span>
            </div>
          </div>
          
          <div className="flex items-center gap-6">
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-sm font-black text-slate-900 uppercase tracking-wider">{user?.email?.split('@')[0]}</span>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                <span className="text-[10px] font-bold text-slate-400 tracking-widest uppercase">System Online</span>
              </div>
            </div>
            <div className="w-px h-8 bg-slate-200" />
            <button
              onClick={handleLogout}
              className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 transition-all"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12">
        {!shop ? (
          /* Setup Section - Glass Card */
          <div className="max-w-2xl mx-auto glass-card p-12 text-center animate-in fade-in zoom-in duration-700">
             <div className="w-20 h-20 bg-orange-50 rounded-3xl flex items-center justify-center mx-auto mb-8">
               <ChefHat size={40} className="text-[#ff5722]" />
             </div>
             <h2 className="text-4xl font-black text-slate-900 mb-4">Launch Your Cafe</h2>
             <p className="text-slate-500 mb-10 text-lg">Enter your shop details to start receiving campus orders.</p>
             <div className="space-y-4 text-left">
               <div className="flex justify-center mb-8">
                 <div className="relative group">
                    <div className="w-32 h-32 rounded-[2.5rem] overflow-hidden border-4 border-white shadow-2xl bg-slate-50 relative">
                      <img src={autoShopImagePreview || getSmartShopImage(setupData.name)} className="w-full h-full object-cover" />
                    </div>
                    <label className="absolute -bottom-2 -right-2 w-12 h-12 bg-[#ff5722] rounded-2xl shadow-lg flex items-center justify-center text-white cursor-pointer hover:scale-110 transition-all">
                      <ImageIcon size={22} />
                      <input type="file" className="hidden" accept="image/*" onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) {
                          const reader = new FileReader()
                          reader.onloadend = () => setAutoShopImagePreview(reader.result as string)
                          reader.readAsDataURL(file)
                        }
                      }} />
                    </label>
                 </div>
               </div>
               <div className="space-y-2">
                 <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-4">Shop Name</label>
                 <Input 
                   className="input-premium py-6" 
                   placeholder="e.g., College Cafe" 
                   value={setupData.name}
                   onChange={(e) => handleShopNameChange(e.target.value)}
                 />
               </div>
               <div className="space-y-2">
                 <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-4">Description</label>
                 <Input 
                   className="input-premium py-6" 
                   placeholder="A brief tagline..." 
                   value={setupData.description}
                   onChange={(e) => setSetupData({...setupData, description: e.target.value})}
                 />
               </div>
               <button 
                 onClick={handleSetupShop}
                 disabled={isSettingUp}
                 className="btn-owner w-full mt-8 py-4"
               >
                 {isSettingUp ? 'Creating...' : 'Initialize Shop'}
               </button>
             </div>
          </div>
        ) : (
          <div className="space-y-12">
            {/* Shop Identity & Stats */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
              <div className="flex items-center gap-8">
                <div className="relative group">
                  <div className="w-24 h-24 rounded-[2rem] overflow-hidden border-4 border-white shadow-2xl bg-slate-50 relative">
                    <img src={shop.image_url || getSmartShopImage(shop.name)} alt={shop.name} className="w-full h-full object-cover" />
                    {isUploading && (
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                        <Loader2 className="text-white animate-spin" size={24} />
                      </div>
                    )}
                  </div>
                  <label className="absolute -bottom-2 -right-2 w-10 h-10 bg-white rounded-xl shadow-lg flex items-center justify-center text-[#ff5722] cursor-pointer hover:scale-110 transition-all border border-slate-100">
                    <ImageIcon size={18} />
                    <input type="file" className="hidden" accept="image/*" onChange={handleUploadShopImage} />
                  </label>
                </div>
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <h1 className="text-5xl font-black text-slate-900 tracking-tighter">{shop.name}</h1>
                    <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 border border-orange-100">
                      <div className="w-1.5 h-1.5 bg-[#ff5722] rounded-full animate-pulse" />
                      <span className="text-[10px] font-black text-[#ff5722] uppercase tracking-widest">Live</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-slate-500">
                    <p className="font-bold">{shop.description}</p>
                    <div className="w-1 h-1 bg-slate-200 rounded-full" />
                    <button onClick={handleToggleShopVisibility} className={`text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-lg border ${
                      shop.is_active ? 'border-green-200 text-green-600 bg-green-50' : 'border-slate-200 text-slate-400 bg-slate-50'
                    }`}>
                      {shop.is_active ? 'Public' : 'Hidden'}
                    </button>
                  </div>
                </div>
              </div>
              
              <div className="flex gap-4">
                <button 
                  onClick={() => setShowAddItem(true)}
                  className="glass-card p-4 flex items-center gap-3 group"
                >
                   <div className="w-10 h-10 bg-orange-50 rounded-xl flex items-center justify-center text-[#ff5722] group-hover:bg-[#ff5722] group-hover:text-white transition-all">
                      <Plus size={20} />
                   </div>
                   <span className="font-black text-xs uppercase tracking-widest pr-2 text-slate-900">Add Item</span>
                </button>
              </div>
            </div>

            {/* Quick Stats Dashboard */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { label: 'Active Orders', val: activeOrdersCount, icon: Clock, color: 'blue' },
                { label: 'Today Rev', val: `₹${totalRevenue.toFixed(0)}`, icon: TrendingUp, color: 'green' },
                { label: 'Total Items', val: items.length, icon: ShoppingBag, color: 'orange' }
              ].map((stat, i) => (
                <div key={i} className="glass-card p-6 rounded-[2rem] relative overflow-hidden group hover:-translate-y-1 transition-all">
                  <div className="flex justify-between items-start mb-4">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{stat.label}</p>
                    <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-900">
                      <stat.icon size={20} />
                    </div>
                  </div>
                  <h3 className="text-3xl font-black text-slate-900">{stat.val}</h3>
                </div>
              ))}
            </div>

            {/* Main Tabs Area */}
            <Tabs defaultValue="orders" className="w-full">
              <TabsList className="bg-slate-100/50 border border-slate-200 p-1 rounded-2xl mb-8">
                <TabsTrigger value="orders" className="rounded-xl px-8 py-2.5 data-[state=active]:bg-[#ff5722] data-[state=active]:text-white font-black text-[10px] uppercase tracking-widest transition-all">
                   Incoming Orders
                </TabsTrigger>
                <TabsTrigger value="items" className="rounded-xl px-8 py-2.5 data-[state=active]:bg-[#ff5722] data-[state=active]:text-white font-black text-[10px] uppercase tracking-widest transition-all">
                   Kitchen Menu
                </TabsTrigger>
              </TabsList>

              <TabsContent value="orders" className="space-y-6">
                <div className="flex items-center justify-between px-2">
                  <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">Recent Activity</h3>
                  <div className="flex items-center gap-2">
                     <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Auto-refresh active</span>
                     <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-ping" />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  {orders.length > 0 ? (
                    orders.map((order) => (
                      <div key={order.id} className="glass-card p-8 rounded-[2.5rem] flex flex-col lg:flex-row lg:items-center justify-between gap-8 group">
                         <div className="flex items-center gap-8">
                           <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-black ${
                             order.order_status === 'pending' ? 'bg-amber-500/10 text-amber-500' :
                             order.order_status === 'ready' ? 'bg-green-500/10 text-green-500' : 'bg-indigo-500/10 text-indigo-400'
                           }`}>
                             #{order.bill_number.split('-')[1] || '00'}
                           </div>
                           <div>
                             <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-1">Student ID: {order.student_id.split('-')[1] || 'MOCK'}</p>
                             <div className="flex items-center gap-3">
                               <p className="text-2xl font-black text-white">₹{order.final_amount}</p>
                               <Badge className={`${
                                 order.order_status === 'pending' ? 'bg-amber-500/10 text-amber-500' :
                                 order.order_status === 'preparing' ? 'bg-indigo-500/10 text-indigo-400' :
                                 order.order_status === 'ready' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-slate-500/10 text-slate-400'
                               } border-none font-black text-[10px] uppercase tracking-widest`}>
                                 {order.order_status}
                               </Badge>
                             </div>
                           </div>
                         </div>

                         <div className="flex flex-wrap items-center gap-3">
                           {order.order_status === 'pending' && (
                             <button onClick={() => updateOrderStatus(order.id, 'preparing')} className="btn-premium py-3 px-8 text-xs">
                                Accept Order
                             </button>
                           )}
                           {order.order_status === 'preparing' && (
                             <button onClick={() => updateOrderStatus(order.id, 'ready')} className="btn-premium py-3 px-8 text-xs bg-gradient-to-r from-emerald-600 to-teal-600">
                                Mark as Ready
                             </button>
                           )}
                           {order.order_status === 'ready' && (
                             <button onClick={() => updateOrderStatus(order.id, 'collected')} className="btn-premium py-3 px-8 text-xs bg-gradient-to-r from-slate-600 to-slate-700">
                                Confirm Pickup
                             </button>
                           )}
                           <button className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center text-slate-500 hover:text-white hover:bg-white/10 transition-all">
                              <MoreVertical size={20} />
                           </button>
                         </div>
                      </div>
                    ))
                  ) : (
                    <div className="py-32 text-center glass-card rounded-[3rem] border-dashed">
                      <div className="w-20 h-20 bg-white/5 rounded-3xl flex items-center justify-center mx-auto mb-6">
                        <ShoppingBag size={32} className="text-slate-700" />
                      </div>
                      <p className="text-xl font-black text-white">No orders yet</p>
                      <p className="text-slate-500 mt-2 text-sm uppercase tracking-widest">New orders will appear here automatically.</p>
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="items" className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {items.map((item) => (
                    <div key={item.id} className="glass-card rounded-[2.5rem] overflow-hidden group">
                      <div className="h-48 relative overflow-hidden">
                        <img src={item.image_url || getSmartItemImage(item.name)} alt={item.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000" />
                        <div className="absolute top-4 right-4">
                          <Badge className="bg-black/50 backdrop-blur-md border-none font-black text-[10px] text-white">MENU ITEM</Badge>
                        </div>
                      </div>
                      <div className="p-8">
                        <div className="flex justify-between items-start mb-2">
                          <h4 className="text-xl font-black text-white">{item.name}</h4>
                          <span className="text-lg font-black text-indigo-400">₹{item.price}</span>
                        </div>
                        <p className="text-slate-400 text-sm font-bold mb-8 line-clamp-2">{item.description}</p>
                        <div className="flex items-center justify-between pt-6 border-t border-white/5">
                           <div className="flex items-center gap-2">
                             <div className={`w-2 h-2 rounded-full ${item.is_available ? 'bg-green-500' : 'bg-red-500'}`} />
                             <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">{item.is_available ? 'Available' : 'Out of Stock'}</span>
                           </div>
                           <button onClick={() => handleEditItem(item)} className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-slate-400 hover:text-white transition-all">
                              <Edit2 size={18} />
                           </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </TabsContent>
            </Tabs>
          </div>
        )}
      </main>

      {/* Add Item Dialog Styled */}
      <Dialog open={showAddItem} onOpenChange={setShowAddItem}>
        <DialogContent className="max-w-lg glass border-white/10 rounded-[2.5rem] p-10 text-white">
          <DialogHeader>
            <DialogTitle className="text-3xl font-black tracking-tighter">{editingId ? 'Edit Item' : 'New Creation'}</DialogTitle>
            <DialogDescription className="text-slate-400 font-medium">Add a masterpiece to your menu.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddItem} className="space-y-6 mt-6">
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-2">Item Name</Label>
              <Input
                className="input-premium py-6"
                placeholder="What's cooking?"
                value={formData.name}
                onChange={(e) => handleNameChange(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-2">Description</Label>
              <Input
                className="input-premium py-6"
                placeholder="Tempt the customers..."
                value={formData.description}
                onChange={(e) => handleDescriptionChange(e.target.value)}
                required
              />
            </div>
             <div className="space-y-4">
               <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-2">Item Image</Label>
               <div className="flex gap-4 items-start">
                 <div className="w-24 h-24 rounded-2xl bg-slate-50 border-2 border-dashed border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                   {autoImagePreview ? (
                     <img src={autoImagePreview} className="w-full h-full object-cover" />
                   ) : (
                     <ImageIcon size={24} className="text-slate-300" />
                   )}
                 </div>
                 <div className="flex-1 space-y-2">
                   <div className="flex gap-2">
                     <Button type="button" variant="outline" className="flex-1 text-xs border-slate-200" onClick={() => document.getElementById('item-image-upload')?.click()}>
                       {isUploading ? <Loader2 className="animate-spin" size={16} /> : <Upload size={16} className="mr-2" />}
                       Upload Photo
                     </Button>
                     <input id="item-image-upload" type="file" className="hidden" accept="image/*" onChange={handleUploadImage} />
                   </div>
                   <Input
                     className="input-premium py-4 text-xs"
                     placeholder="Or paste Image URL..."
                     value={formData.image_url}
                     onChange={(e) => {
                       setFormData({ ...formData, image_url: e.target.value })
                       setAutoImagePreview(e.target.value)
                     }}
                   />
                 </div>
               </div>
             </div>
             
             <div className="space-y-2">
               <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500 ml-2">Price (₹)</Label>
               <Input
                 className="input-premium py-6"
                 type="number"
                 placeholder="0.00"
                 value={formData.price}
                 onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                 required
               />
             </div>
            <button type="submit" className="btn-premium w-full py-4 text-sm mt-4">
              {editingId ? 'Update Masterpiece' : 'Add to Kitchen'}
            </button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
