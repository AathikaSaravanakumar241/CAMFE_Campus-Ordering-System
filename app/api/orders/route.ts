import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseClient } from '@/lib/supabase-client'
import { orderStorage } from '@/lib/order-storage'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const shopId = searchParams.get('shopId')
    const studentId = searchParams.get('studentId')

    console.log('[Orders API] GET orders for:', { shopId, studentId })

    let memoryOrders = []
    if (shopId) {
      memoryOrders = orderStorage.getOrdersByShop(shopId)
    } else if (studentId) {
      memoryOrders = orderStorage.getOrdersByStudent(studentId)
    } else {
      memoryOrders = orderStorage.getAllOrders()
    }
    
    // Try to get from Supabase as well
    const supabase = getSupabaseClient()
    let dbOrders = []
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from('orders')
          .select('*')
          .eq('shop_id', shopId)
          .order('created_at', { ascending: false })
        
        if (!error && data) {
          dbOrders = data
        }
      } catch (err) {
        console.log('[Orders API] Supabase fetch error:', err)
      }
    }

    // Merge orders, avoiding duplicates by ID
    const allOrders = [...memoryOrders]
    dbOrders.forEach((dbOrder: any) => {
      if (!allOrders.find(o => o.id === dbOrder.id)) {
        allOrders.push(dbOrder)
      }
    })

    // Sort by created_at descending
    allOrders.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())

    return NextResponse.json({ orders: allOrders })
  } catch (error) {
    console.error('[Orders API] GET error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const { shopId, cartItems, total, user } = await request.json()
    
    console.log('[Orders API] Received order request:', { shopId, cartItems, total, user })

    // Validate inputs
    if (!shopId || !cartItems || !total || !user) {
      console.log('[Orders API] Missing required fields')
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Demo mode - create mock order
    const token = Math.random().toString(36).substring(2, 8).toUpperCase()
    const billNumber = `TKN-${token}`
    
    console.log('[Orders API] Creating order with shopId:', shopId)
    
    const mockOrder = {
      id: `order-${Date.now()}`,
      student_id: user.id,
      shop_id: shopId,
      total_amount: total,
      final_amount: total,
      order_status: 'pending' as const,
      payment_status: 'pending' as const,
      bill_number: billNumber,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
    
    console.log('[Orders API] Mock order created:', mockOrder)

    // Store order in in-memory storage (guaranteed to work)
    orderStorage.addOrder(mockOrder)
    console.log('[Orders API] Order stored in memory:', mockOrder.id)

    // Try Supabase if available (optional)
    const supabase = getSupabaseClient()
    if (supabase) {
      try {
        const { data: orderData, error: orderError } = await supabase
          .from('orders')
          .insert({
            student_id: user.id,
            shop_id: shopId,
            total_amount: total,
            final_amount: total,
            order_status: 'pending',
            payment_status: 'pending',
            bill_number: billNumber,
          })
          .select()
          .single()

        if (orderError) {
          console.log('[Orders API] Supabase error, using memory storage only:', orderError)
        } else {
          console.log('[Orders API] Order also stored in Supabase:', orderData.id)
        }
      } catch (supabaseError) {
        console.log('[Orders API] Supabase error, using memory storage only:', supabaseError)
      }
    }

    // Always return the mock order (guaranteed to exist)
    return NextResponse.json({
      message: 'Order placed successfully',
      order: mockOrder,
      billNumber: billNumber
    })

  } catch (error) {
    console.error('[CAMFE] Order API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { orderId, status } = await request.json()

    console.log('[Orders API] PATCH order status:', { orderId, status })

    if (!orderId || !status) {
      return NextResponse.json(
        { error: 'Missing orderId or status' },
        { status: 400 }
      )
    }

    // Update in-memory storage
    orderStorage.updateOrderStatus(orderId, status)

    // Try Supabase if available
    const supabase = getSupabaseClient()
    if (supabase) {
      try {
        const { error } = await supabase
          .from('orders')
          .update({ order_status: status, updated_at: new Date().toISOString() })
          .eq('id', orderId)
        
        if (error) {
          console.log('[Orders API] Supabase update error:', error)
        }
      } catch (err) {
        console.log('[Orders API] Supabase update error:', err)
      }
    }

    return NextResponse.json({ message: 'Order status updated successfully' })
  } catch (error) {
    console.error('[Orders API] PATCH error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
