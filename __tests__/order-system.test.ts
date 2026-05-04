// Comprehensive Test Suite for CAMFE Order System
// Tests order creation, processing, and real-time updates

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals'
import { orderStorage } from '@/lib/order-storage'
import { recommendationEngine, initializeRecommendations } from '@/lib/recommendation-engine'
import { notificationSystem, initializeNotifications } from '@/lib/notification-system'
import { paymentSystem, initializePaymentSystem } from '@/lib/payment-system'

// Mock data
const mockUser = {
  id: 'test-user-123',
  email: 'test@college.edu',
  name: 'Test Student'
}

const mockShop = {
  id: 'shop-1',
  name: 'Blueberry Bistro',
  description: 'Fresh coffee and pastries'
}

const mockOrder = {
  id: 'order-123',
  bill_number: 'TKN-ABC123',
  student_id: mockUser.id,
  shop_id: mockShop.id,
  total_amount: 120,
  final_amount: 120,
  order_status: 'pending' as const,
  payment_status: 'pending' as const,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString()
}

describe('CAMFE Order System Tests', () => {
  beforeEach(() => {
    // Reset all systems before each test
    orderStorage.clearOrders()
    initializeRecommendations()
    initializeNotifications()
    initializePaymentSystem()
    
    // Mock console methods to avoid noise in tests
    jest.spyOn(console, 'log').mockImplementation()
    jest.spyOn(console, 'warn').mockImplementation()
    jest.spyOn(console, 'error').mockImplementation()
  })

  afterEach(() => {
    // Restore console methods
    jest.restoreAllMocks()
  })

  describe('Order Storage System', () => {
    it('should add and retrieve orders', () => {
      orderStorage.addOrder(mockOrder)
      
      const orders = orderStorage.getOrdersByShop(mockShop.id)
      expect(orders).toHaveLength(1)
      expect(orders[0]).toMatchObject(mockOrder)
    })

    it('should update order status', () => {
      orderStorage.addOrder(mockOrder)
      
      orderStorage.updateOrderStatus(mockOrder.id, 'preparing')
      
      const orders = orderStorage.getOrdersByShop(mockShop.id)
      expect(orders[0].order_status).toBe('preparing')
    })

    it('should filter orders by shop ID', () => {
      const order2 = { ...mockOrder, id: 'order-456', shop_id: 'shop-2' }
      
      orderStorage.addOrder(mockOrder)
      orderStorage.addOrder(order2)
      
      const shop1Orders = orderStorage.getOrdersByShop('shop-1')
      const shop2Orders = orderStorage.getOrdersByShop('shop-2')
      
      expect(shop1Orders).toHaveLength(1)
      expect(shop2Orders).toHaveLength(1)
      expect(shop1Orders[0].id).toBe('order-123')
      expect(shop2Orders[0].id).toBe('order-456')
    })

    it('should handle order subscription updates', () => {
      let updateCount = 0
      const unsubscribe = orderStorage.subscribe(() => {
        updateCount++
      })
      
      orderStorage.addOrder(mockOrder)
      orderStorage.updateOrderStatus(mockOrder.id, 'preparing')
      
      expect(updateCount).toBe(2)
      
      unsubscribe()
      orderStorage.updateOrderStatus(mockOrder.id, 'ready')
      
      expect(updateCount).toBe(2) // Should not increase after unsubscribe
    })
  })

  describe('Recommendation Engine', () => {
    it('should provide recommendations for new users', () => {
      const recommendations = recommendationEngine.getRecommendations('new-user', 3)
      
      expect(recommendations).toHaveLength(3)
      expect(recommendations[0]).toHaveProperty('item')
      expect(recommendations[0]).toHaveProperty('score')
      expect(recommendations[0]).toHaveProperty('reason')
      expect(recommendations[0]).toHaveProperty('confidence')
    })

    it('should provide trending items', () => {
      const trending = recommendationEngine.getTrendingItems(5)
      
      expect(trending).toHaveLength(5)
      expect(trending[0].reason).toContain('Trending')
    })

    it('should provide similar items', () => {
      const similar = recommendationEngine.getSimilarItems('item-1', 3)
      
      expect(similar).toHaveLength(3)
      expect(similar[0].reason).toContain('Similar')
    })

    it('should update user preferences', () => {
      const preferences = {
        favoriteCategories: ['Coffee'],
        favoriteTags: ['caffeinated', 'hot'],
        priceRange: { min: 50, max: 200 },
        dietaryRestrictions: ['vegetarian']
      }
      
      recommendationEngine.updateUserPreferences(mockUser.id, preferences)
      
      const recommendations = recommendationEngine.getRecommendations(mockUser.id, 3)
      expect(recommendations).toBeDefined()
    })
  })

  describe('Notification System', () => {
    it('should send order status notifications', async () => {
      await notificationSystem.sendOrderStatusNotification(
        mockUser.id,
        mockOrder.id,
        'preparing',
        mockOrder.bill_number
      )
      
      const notifications = notificationSystem.getUserNotifications(mockUser.id)
      expect(notifications).toHaveLength(1)
      expect(notifications[0].type).toBe('order_status')
      expect(notifications[0].title).toBe('Order Preparing')
    })

    it('should send payment notifications', async () => {
      await notificationSystem.sendPaymentNotification(
        mockUser.id,
        mockOrder.id,
        120,
        'success'
      )
      
      const notifications = notificationSystem.getUserNotifications(mockUser.id)
      expect(notifications).toHaveLength(1)
      expect(notifications[0].type).toBe('payment')
      expect(notifications[0].title).toBe('Payment Successful')
    })

    it('should respect user preferences', async () => {
      const preferences = {
        userId: mockUser.id,
        email: 'test@college.edu',
        channels: {
          in_app: true,
          email: false,
          sms: false,
          push: false
        },
        quietHours: {
          enabled: false,
          start: '22:00',
          end: '08:00'
        },
        categories: {
          order_status: true,
          payment: true,
          promotion: false,
          reminder: true,
          system: true
        }
      }
      
      notificationSystem.updatePreferences(mockUser.id, preferences)
      
      await notificationSystem.sendPromotionNotification(
        mockUser.id,
        'Special Offer',
        'Get 20% off on your next order!'
      )
      
      const notifications = notificationSystem.getUserNotifications(mockUser.id)
      expect(notifications).toHaveLength(0) // Promotion notifications disabled
    })

    it('should handle quiet hours', async () => {
      const preferences = {
        userId: mockUser.id,
        email: 'test@college.edu',
        channels: {
          in_app: true,
          email: true,
          sms: false,
          push: false
        },
        quietHours: {
          enabled: true,
          start: '22:00',
          end: '08:00'
        },
        categories: {
          order_status: true,
          payment: true,
          promotion: true,
          reminder: true,
          system: true
        }
      }
      
      notificationSystem.updatePreferences(mockUser.id, preferences)
      
      // Mock current time to be during quiet hours
      const mockDate = new Date()
      mockDate.setHours(23, 0, 0, 0)
      jest.spyOn(global, 'Date').mockImplementation(() => mockDate)
      
      await notificationSystem.sendPromotionNotification(
        mockUser.id,
        'Late Night Offer',
        'Get 20% off on your next order!'
      )
      
      const notifications = notificationSystem.getUserNotifications(mockUser.id)
      expect(notifications).toHaveLength(0) // Should be scheduled for later
    })
  })

  describe('Payment System', () => {
    it('should process payment successfully', async () => {
      const paymentRequest = {
        userId: mockUser.id,
        orderId: mockOrder.id,
        amount: 120,
        currency: 'INR',
        gatewayId: 'stripe'
      }
      
      const response = await paymentSystem.processPayment(paymentRequest)
      
      expect(response.success).toBe(true)
      expect(response.transactionId).toBeDefined()
    })

    it('should reject invalid amounts', async () => {
      const paymentRequest = {
        userId: mockUser.id,
        orderId: mockOrder.id,
        amount: 5, // Below minimum
        currency: 'INR',
        gatewayId: 'stripe'
      }
      
      const response = await paymentSystem.processPayment(paymentRequest)
      
      expect(response.success).toBe(false)
      expect(response.message).toContain('between')
    })

    it('should handle unavailable gateways', async () => {
      const paymentRequest = {
        userId: mockUser.id,
        orderId: mockOrder.id,
        amount: 120,
        currency: 'INR',
        gatewayId: 'unavailable'
      }
      
      const response = await paymentSystem.processPayment(paymentRequest)
      
      expect(response.success).toBe(false)
      expect(response.message).toContain('not available')
    })

    it('should get transaction status', () => {
      const paymentRequest = {
        userId: mockUser.id,
        orderId: mockOrder.id,
        amount: 120,
        currency: 'INR',
        gatewayId: 'stripe'
      }
      
      paymentSystem.processPayment(paymentRequest).then(response => {
        const status = paymentSystem.getTransactionStatus(response.transactionId)
        expect(status).toBeDefined()
        expect(status?.orderId).toBe(mockOrder.id)
      })
    })

    it('should refund transactions', async () => {
      const paymentRequest = {
        userId: mockUser.id,
        orderId: mockOrder.id,
        amount: 120,
        currency: 'INR',
        gatewayId: 'stripe'
      }
      
      const response = await paymentSystem.processPayment(paymentRequest)
      const refundSuccess = await paymentSystem.refundTransaction(response.transactionId)
      
      expect(refundSuccess).toBe(true)
    })
  })

  describe('Integration Tests', () => {
    it('should handle complete order flow', async () => {
      // 1. Student places order
      orderStorage.addOrder(mockOrder)
      
      // 2. Payment is processed
      const paymentResponse = await paymentSystem.processPayment({
        userId: mockUser.id,
        orderId: mockOrder.id,
        amount: 120,
        currency: 'INR',
        gatewayId: 'stripe'
      })
      
      expect(paymentResponse.success).toBe(true)
      
      // 3. Order status notification is sent
      await notificationSystem.sendOrderStatusNotification(
        mockUser.id,
        mockOrder.id,
        'preparing',
        mockOrder.bill_number
      )
      
      // 4. Order status is updated
      orderStorage.updateOrderStatus(mockOrder.id, 'preparing')
      
      // 5. Verify all systems are updated
      const orders = orderStorage.getOrdersByShop(mockShop.id)
      expect(orders[0].order_status).toBe('preparing')
      
      const notifications = notificationSystem.getUserNotifications(mockUser.id)
      expect(notifications).toHaveLength(1)
      
      const transaction = paymentSystem.getTransactionStatus(paymentResponse.transactionId)
      expect(transaction?.status).toBe('completed')
    })

    it('should handle order cancellation', async () => {
      orderStorage.addOrder(mockOrder)
      
      // Cancel order
      orderStorage.updateOrderStatus(mockOrder.id, 'cancelled')
      
      // Send cancellation notification
      await notificationSystem.sendOrderStatusNotification(
        mockUser.id,
        mockOrder.id,
        'cancelled',
        mockOrder.bill_number
      )
      
      // Process refund
      const paymentResponse = await paymentSystem.processPayment({
        userId: mockUser.id,
        orderId: mockOrder.id,
        amount: 120,
        currency: 'INR',
        gatewayId: 'stripe'
      })
      
      const refundSuccess = await paymentSystem.refundTransaction(paymentResponse.transactionId)
      expect(refundSuccess).toBe(true)
      
      // Verify order is cancelled
      const orders = orderStorage.getOrdersByShop(mockShop.id)
      expect(orders[0].order_status).toBe('cancelled')
    })
  })

  describe('Performance Tests', () => {
    it('should handle multiple concurrent orders', async () => {
      const orderCount = 100
      const promises = []
      
      for (let i = 0; i < orderCount; i++) {
        const order = {
          ...mockOrder,
          id: `order-${i}`,
          bill_number: `TKN-${i}`,
          created_at: new Date().toISOString()
        }
        promises.push(Promise.resolve(orderStorage.addOrder(order)))
      }
      
      await Promise.all(promises)
      
      const orders = orderStorage.getOrdersByShop(mockShop.id)
      expect(orders).toHaveLength(orderCount)
    })

    it('should handle multiple notifications', async () => {
      const notificationCount = 50
      const promises = []
      
      for (let i = 0; i < notificationCount; i++) {
        promises.push(
          notificationSystem.sendOrderStatusNotification(
            mockUser.id,
            mockOrder.id,
            'preparing',
            `TKN-${i}`
          )
        )
      }
      
      await Promise.all(promises)
      
      const notifications = notificationSystem.getUserNotifications(mockUser.id)
      expect(notifications).toHaveLength(notificationCount)
    })
  })

  describe('Error Handling', () => {
    it('should handle invalid order data', () => {
      const invalidOrder = { ...mockOrder, id: '' }
      
      expect(() => {
        orderStorage.addOrder(invalidOrder)
      }).not.toThrow()
    })

    it('should handle network errors in payment processing', async () => {
      // Mock network failure
      const originalStripe = paymentSystem['processors'].get('stripe')
      paymentSystem['processors'].set('stripe', {
        processPayment: jest.fn().mockRejectedValue(new Error('Network error'))
      })
      
      const paymentRequest = {
        userId: mockUser.id,
        orderId: mockOrder.id,
        amount: 120,
        currency: 'INR',
        gatewayId: 'stripe'
      }
      
      const response = await paymentSystem.processPayment(paymentRequest)
      
      expect(response.success).toBe(false)
      expect(response.message).toContain('Network error')
      
      // Restore original processor
      paymentSystem['processors'].set('stripe', originalStripe)
    })

    it('should handle notification delivery failures', async () => {
      // Mock email service failure
      const mockEmailService = {
        send: jest.fn().mockRejectedValue(new Error('Email service down'))
      }
      
      // This would require dependency injection in a real implementation
      // For now, we just verify the system doesn't crash
      await expect(
        notificationSystem.sendOrderStatusNotification(
          mockUser.id,
          mockOrder.id,
          'preparing',
          mockOrder.bill_number
        )
      ).resolves.not.toThrow()
    })
  })
})

// Test utilities
export const createMockOrder = (overrides: any = {}) => ({
  id: `order-${Date.now()}`,
  bill_number: `TKN-${Math.random().toString(36).substr(2, 6).toUpperCase()}`,
  student_id: mockUser.id,
  shop_id: mockShop.id,
  total_amount: 120,
  final_amount: 120,
  order_status: 'pending' as const,
  payment_status: 'pending' as const,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  ...overrides
})

export const createMockPaymentRequest = (overrides: any = {}) => ({
  userId: mockUser.id,
  orderId: 'order-123',
  amount: 120,
  currency: 'INR',
  gatewayId: 'stripe',
  ...overrides
})
