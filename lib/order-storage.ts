// Simple in-memory order storage for demo mode
// Pure TypeScript class - no server-side dependencies
// This ensures orders work in both client and server environments

interface Order {
  id: string
  bill_number: string
  student_id: string
  shop_id: string
  total_amount: number
  final_amount: number
  order_status: 'pending' | 'preparing' | 'ready' | 'collected' | 'cancelled'
  payment_status: 'pending' | 'completed' | 'failed'
  created_at: string
  updated_at: string
  items?: any[]
}

const STORAGE_KEY = 'camfe_mock_orders'

class OrderStorage {
  private orders: Order[] = []
  private listeners: (() => void)[] = []

  constructor() {
    // Load from localStorage on initialization
    if (typeof window !== 'undefined') {
      this.loadFromStorage()
      
      // Listen for changes from other tabs
      window.addEventListener('storage', (e) => {
        if (e.key === STORAGE_KEY) {
          this.loadFromStorage()
          this.notifyListeners()
        }
      })
    }
  }

  private loadFromStorage() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        this.orders = JSON.parse(saved)
      }
    } catch (e) {
      console.error('[OrderStorage] Failed to load from storage:', e)
    }
  }

  private saveToStorage() {
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.orders))
      // Manually trigger storage event for the same tab listeners
      window.dispatchEvent(new Event('storage'))
    }
  }

  // Add a new order
  addOrder(order: Order): void {
    console.log('[OrderStorage] Adding order:', order)
    this.orders.unshift(order) // Add to beginning (newest first)
    this.saveToStorage()
    this.notifyListeners()
  }

  // Get all orders for a specific shop
  getOrdersByShop(shopId: string): Order[] {
    return this.orders.filter(order => order.shop_id === shopId)
  }

  // Get all orders for a specific student
  getOrdersByStudent(studentId: string): Order[] {
    return this.orders.filter(order => order.student_id === studentId)
  }

  // Get all orders
  getAllOrders(): Order[] {
    return this.orders
  }

  // Update order status
  updateOrderStatus(orderId: string, status: Order['order_status']): void {
    const index = this.orders.findIndex(o => o.id === orderId)
    if (index !== -1) {
      this.orders[index] = {
        ...this.orders[index],
        order_status: status,
        updated_at: new Date().toISOString()
      }
      this.saveToStorage()
      this.notifyListeners()
      console.log(`[OrderStorage] Updated order ${orderId} to status: ${status}`)
    }
  }

  // Subscribe to order changes
  subscribe(listener: () => void): () => void {
    this.listeners.push(listener)
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener)
    }
  }

  // Notify all listeners
  private notifyListeners(): void {
    this.listeners.forEach(listener => listener())
  }

  // Clear all orders (for testing)
  clearOrders(): void {
    this.orders = []
    this.saveToStorage()
    this.notifyListeners()
  }
}

// Global instance - singleton pattern for shared state
export const orderStorage = new OrderStorage()
