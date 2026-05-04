import { getSupabaseClient } from '@/lib/supabase-client'
import { NextResponse } from 'next/server'

export async function POST() {
  try {
    const supabase = getSupabaseClient()
    if (!supabase) {
      return NextResponse.json(
        { error: 'Supabase not configured' },
        { status: 500 }
      )
    }

    // Sample shops data
    const shops = [
      { name: 'Chatshot', description: 'Chat & Coffee Cafe', location: 'Block A' },
      { name: 'Seyon', description: 'Authentic South Indian Food', location: 'Block B' },
      { name: 'CCD', description: 'Cafe Coffee Day', location: 'Block C' },
      { name: 'Burger House', description: 'Delicious Burgers & Fries', location: 'Block D' },
      { name: 'Juice Bar', description: 'Fresh Juices & Smoothies', location: 'Block E' },
      { name: 'Pizza Palace', description: 'Italian Pizza & Pasta', location: 'Block F' },
    ]

    // Insert shops
    const { data: shopsData, error: shopsError } = await supabase
      .from('shops')
      .insert(shops)
      .select('id, name')

    if (shopsError) throw shopsError

    // Sample menu items for each shop
    const menuItems = [
      // Chatshot
      { shop_id: shopsData?.[0]?.id, name: 'Cappuccino', description: 'Coffee with milk', price: 80 },
      { shop_id: shopsData?.[0]?.id, name: 'Espresso', description: 'Strong coffee', price: 60 },
      // Seyon
      { shop_id: shopsData?.[1]?.id, name: 'Dosa', description: 'Crispy South Indian crepe', price: 60 },
      { shop_id: shopsData?.[1]?.id, name: 'Idli', description: 'Steamed rice cake', price: 40 },
      // CCD
      { shop_id: shopsData?.[2]?.id, name: 'Cold Coffee', description: 'Iced coffee', price: 100 },
      { shop_id: shopsData?.[2]?.id, name: 'Sandwich', description: 'Grilled sandwich', price: 90 },
      // Burger House
      { shop_id: shopsData?.[3]?.id, name: 'Cheese Burger', description: 'Juicy burger with cheese', price: 120 },
      { shop_id: shopsData?.[3]?.id, name: 'French Fries', description: 'Crispy fries', price: 50 },
      // Juice Bar
      { shop_id: shopsData?.[4]?.id, name: 'Orange Juice', description: 'Fresh orange juice', price: 70 },
      { shop_id: shopsData?.[4]?.id, name: 'Mango Smoothie', description: 'Creamy mango smoothie', price: 100 },
      // Pizza Palace
      { shop_id: shopsData?.[5]?.id, name: 'Margherita Pizza', description: 'Classic cheese pizza', price: 250 },
      { shop_id: shopsData?.[5]?.id, name: 'Pasta Carbonara', description: 'Italian pasta', price: 200 },
    ].filter(item => item.shop_id) // Filter out items without shop_id

    if (menuItems.length > 0) {
      const { error: itemsError } = await supabase
        .from('items')
        .insert(menuItems)

      if (itemsError) throw itemsError
    }

    return NextResponse.json({
      success: true,
      message: `Added ${shopsData?.length || 0} shops and ${menuItems.length} menu items`
    })
  } catch (error) {
    console.error('Seeding error:', error)
    return NextResponse.json(
      { error: String(error) },
      { status: 500 }
    )
  }
}
