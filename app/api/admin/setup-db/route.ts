import { getSupabaseClient } from '@/lib/supabase-client'
import { NextResponse } from 'next/server'

export async function POST() {
  try {
    const supabase = getSupabaseClient()
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase not configured' }, { status: 500 })
    }

    // Create shops table
    await supabase.from('shops').insert([
      { name: 'Chatshot', description: 'Quick bites and snacks', location: 'Ground Floor' },
      { name: 'Seyon', description: 'South Indian specialties', location: 'First Floor' },
      { name: 'CCD', description: 'Coffee and pastries', location: 'Cafeteria' },
      { name: 'Burger House', description: 'Burgers and fries', location: 'Second Floor' },
      { name: 'Juice Bar', description: 'Fresh juices and smoothies', location: 'Entrance' },
      { name: 'Pizza Palace', description: 'Pizzas and Italian food', location: 'Canteen' },
    ]).select()

    // Add menu items
    const shops = await supabase.from('shops').select('id').limit(6)
    const shopIds = shops.data?.map(s => s.id) || []

    if (shopIds.length > 0) {
      await supabase.from('items').insert([
        { shop_id: shopIds[0], name: 'Samosa', description: 'Crispy samosa', price: 20 },
        { shop_id: shopIds[0], name: 'Vada Pav', description: 'Spicy vada pav', price: 15 },
        { shop_id: shopIds[1], name: 'Dosa', description: 'Crispy dosa with chutney', price: 50 },
        { shop_id: shopIds[1], name: 'Idli', description: 'Soft idli', price: 30 },
        { shop_id: shopIds[2], name: 'Coffee', description: 'Hot coffee', price: 40 },
        { shop_id: shopIds[2], name: 'Cake', description: 'Chocolate cake', price: 60 },
        { shop_id: shopIds[3], name: 'Burger', description: 'Chicken burger', price: 80 },
        { shop_id: shopIds[3], name: 'Fries', description: 'Golden fries', price: 40 },
        { shop_id: shopIds[4], name: 'Orange Juice', description: 'Fresh orange juice', price: 50 },
        { shop_id: shopIds[4], name: 'Mango Smoothie', description: 'Mango smoothie', price: 60 },
        { shop_id: shopIds[5], name: 'Margherita Pizza', description: 'Classic pizza', price: 200 },
        { shop_id: shopIds[5], name: 'Pepperoni Pizza', description: 'Pepperoni pizza', price: 220 },
      ])
    }

    return NextResponse.json({ 
      message: 'Database setup completed successfully',
      shopsCreated: shopIds.length
    })
  } catch (error: any) {
    console.error('[v0] Database setup error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to setup database' },
      { status: 500 }
    )
  }
}
