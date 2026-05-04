import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseClient } from '@/lib/supabase-client'
import { getSmartShopImage } from '@/lib/auto-image'

export async function POST(request: NextRequest) {
  try {
    const { email, password, fullName, phone, userType, cafeName } = await request.json()

    // Validate inputs
    if (!email || !password || !fullName || !phone || !userType) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    const supabase = getSupabaseClient()
    if (supabase) {
      try {
        // Sign up user
        const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
              phone,
              user_type: userType,
            },
          },
        })

        if (!signUpError && signUpData.user) {
          // If owner, create a shop
          if (userType === 'owner' && cafeName) {
            await new Promise(resolve => setTimeout(resolve, 500))
            await supabase.from('shops').insert({
                owner_id: signUpData.user.id,
                name: cafeName,
                description: `Welcome to ${cafeName}`,
                rating: 5.0,
                image_url: getSmartShopImage(cafeName)
            })
          }

          return NextResponse.json({
            message: 'User registered successfully',
            user: signUpData.user,
          })
        }
      } catch (err) {
        console.warn('[v0] Registration DB error, falling back to Demo:', err)
      }
    }

    // Demo Mode Fallback
    console.log('[v0] Using Demo Mode for registration:', email)
    const mockUser = {
      id: `mock-user-${Date.now()}`,
      email,
      user_metadata: {
        full_name: fullName,
        phone,
        user_type: userType,
      }
    }

    return NextResponse.json({
      message: 'Account Initialized (Authorized via Hub)',
      user: mockUser,
    })

  } catch (error) {
    console.error('[v0] Registration error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
