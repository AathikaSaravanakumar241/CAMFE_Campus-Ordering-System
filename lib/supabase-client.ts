import { createClient, SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()

let supabaseInstance: SupabaseClient | null = null

// Only create client if both env vars are present
if (supabaseUrl && supabaseAnonKey && supabaseUrl.includes('https://')) {
  try {
    supabaseInstance = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false
      }
    })
  } catch (error) {
    console.error('[v0] Failed to initialize Supabase:', error)
  }
}

export const getSupabaseClient = (): SupabaseClient | null => {
  return supabaseInstance
}

export const hasSupabaseCredentials = (): boolean => {
  return !!supabaseUrl && !!supabaseAnonKey && !!supabaseInstance
}

// Export as named export for backward compatibility
// Use a getter so callers always get the live instance (not the null captured at module init)
export const supabase = supabaseInstance
export const getClient = () => supabaseInstance

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          full_name: string
          user_type: 'student' | 'owner'
          phone: string
          created_at: string
        }
        Insert: {
          id?: string
          email: string
          full_name: string
          user_type: 'student' | 'owner'
          phone: string
          created_at?: string
        }
      }
      shops: {
        Row: {
          id: string
          owner_id: string
          name: string
          description: string
          image_url: string
          rating: number
          created_at: string
        }
        Insert: {
          id?: string
          owner_id: string
          name: string
          description: string
          image_url: string
          rating?: number
          created_at?: string
        }
      }
      items: {
        Row: {
          id: string
          shop_id: string
          name: string
          description: string
          price: number
          image_url: string
          is_available: boolean
          created_at: string
        }
        Insert: {
          id?: string
          shop_id: string
          name: string
          description: string
          price: number
          image_url: string
          is_available?: boolean
          created_at?: string
        }
      }
      orders: {
        Row: {
          id: string
          student_id: string
          shop_id: string
          total_amount: number
          order_status: 'pending' | 'confirmed' | 'ready' | 'completed' | 'cancelled'
          payment_status: 'pending' | 'completed' | 'failed'
          bill_number: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          student_id: string
          shop_id: string
          total_amount: number
          order_status?: 'pending' | 'confirmed' | 'ready' | 'completed' | 'cancelled'
          payment_status?: 'pending' | 'completed' | 'failed'
          bill_number?: string
          created_at?: string
          updated_at?: string
        }
      }
      order_items: {
        Row: {
          id: string
          order_id: string
          item_id: string
          quantity: number
          price: number
        }
        Insert: {
          id?: string
          order_id: string
          item_id: string
          quantity: number
          price: number
        }
      }
      reviews: {
        Row: {
          id: string
          student_id: string
          item_id: string
          rating: number
          comment: string
          created_at: string
        }
        Insert: {
          id?: string
          student_id: string
          item_id: string
          rating: number
          comment: string
          created_at?: string
        }
      }
      coupons: {
        Row: {
          id: string
          shop_id: string
          code: string
          discount_percentage: number
          valid_until: string
          active: boolean
          created_at: string
        }
        Insert: {
          id?: string
          shop_id: string
          code: string
          discount_percentage: number
          valid_until: string
          active?: boolean
          created_at?: string
        }
      }
      notifications: {
        Row: {
          id: string
          user_id: string
          order_id: string
          title: string
          message: string
          read: boolean
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          order_id: string
          title: string
          message: string
          read?: boolean
          created_at?: string
        }
      }
    }
  }
}
