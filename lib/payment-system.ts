// Enhanced Payment System for CAMFE
// Supports multiple payment gateways and digital wallets

interface PaymentGateway {
  id: string
  name: string
  type: 'credit_card' | 'debit_card' | 'upi' | 'wallet' | 'net_banking' | 'campus_card'
  enabled: boolean
  fees: {
    percentage: number
    fixed: number
  }
  limits: {
    min: number
    max: number
  }
}

interface PaymentMethod {
  id: string
  gatewayId: string
  type: PaymentGateway['type']
  last4?: string
  brand?: string
  expiryMonth?: number
  expiryYear?: number
  isDefault: boolean
  metadata?: any
}

interface Transaction {
  id: string
  userId: string
  orderId: string
  amount: number
  currency: string
  gatewayId: string
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'refunded' | 'cancelled'
  paymentMethodId?: string
  fees: number
  netAmount: number
  createdAt: Date
  updatedAt: Date
  gatewayTransactionId?: string
  failureReason?: string
  refundAmount?: number
}

interface PaymentRequest {
  userId: string
  orderId: string
  amount: number
  currency: string
  gatewayId: string
  paymentMethodId?: string
  returnUrl?: string
  cancelUrl?: string
  metadata?: any
}

interface PaymentResponse {
  success: boolean
  transactionId: string
  paymentUrl?: string
  qrCode?: string
  upiIntent?: string
  message?: string
  requiresAction?: boolean
  actionData?: any
}

class PaymentSystem {
  private gateways: Map<string, PaymentGateway> = new Map()
  private paymentMethods: Map<string, PaymentMethod[]> = new Map()
  private transactions: Transaction[] = []
  private processors: Map<string, PaymentProcessor> = new Map()

  constructor() {
    this.initializeGateways()
    this.initializeProcessors()
  }

  // Initialize supported payment gateways
  private initializeGateways(): void {
    const defaultGateways: PaymentGateway[] = [
      {
        id: 'stripe',
        name: 'Credit/Debit Card',
        type: 'credit_card',
        enabled: true,
        fees: { percentage: 2.9, fixed: 30 },
        limits: { min: 10, max: 50000 }
      },
      {
        id: 'razorpay',
        name: 'Razorpay',
        type: 'upi',
        enabled: true,
        fees: { percentage: 2.0, fixed: 0 },
        limits: { min: 1, max: 100000 }
      },
      {
        id: 'paytm',
        name: 'Paytm Wallet',
        type: 'wallet',
        enabled: true,
        fees: { percentage: 2.0, fixed: 0 },
        limits: { min: 1, max: 50000 }
      },
      {
        id: 'phonepe',
        name: 'PhonePe',
        type: 'upi',
        enabled: true,
        fees: { percentage: 1.99, fixed: 0 },
        limits: { min: 1, max: 100000 }
      },
      {
        id: 'googlepay',
        name: 'Google Pay',
        type: 'upi',
        enabled: true,
        fees: { percentage: 1.99, fixed: 0 },
        limits: { min: 1, max: 100000 }
      },
      {
        id: 'campus_card',
        name: 'Campus Card',
        type: 'campus_card',
        enabled: true,
        fees: { percentage: 0, fixed: 0 },
        limits: { min: 1, max: 10000 }
      },
      {
        id: 'netbanking',
        name: 'Net Banking',
        type: 'net_banking',
        enabled: true,
        fees: { percentage: 2.0, fixed: 0 },
        limits: { min: 100, max: 100000 }
      }
    ]

    defaultGateways.forEach(gateway => {
      this.gateways.set(gateway.id, gateway)
    })
  }

  // Initialize payment processors
  private initializeProcessors(): void {
    this.processors.set('stripe', new StripeProcessor())
    this.processors.set('razorpay', new RazorpayProcessor())
    this.processors.set('paytm', new PaytmProcessor())
    this.processors.set('phonepe', new PhonePeProcessor())
    this.processors.set('googlepay', new GooglePayProcessor())
    this.processors.set('campus_card', new CampusCardProcessor())
    this.processors.set('netbanking', new NetBankingProcessor())
  }

  // Get available payment gateways
  getAvailableGateways(): PaymentGateway[] {
    return Array.from(this.gateways.values()).filter(gateway => gateway.enabled)
  }

  // Process payment
  async processPayment(request: PaymentRequest): Promise<PaymentResponse> {
    const gateway = this.gateways.get(request.gatewayId)
    if (!gateway || !gateway.enabled) {
      return {
        success: false,
        transactionId: '',
        message: 'Payment gateway not available'
      }
    }

    // Validate amount limits
    if (request.amount < gateway.limits.min || request.amount > gateway.limits.max) {
      return {
        success: false,
        transactionId: '',
        message: `Amount must be between ₹${gateway.limits.min} and ₹${gateway.limits.max}`
      }
    }

    const processor = this.processors.get(request.gatewayId)
    if (!processor) {
      return {
        success: false,
        transactionId: '',
        message: 'Payment processor not available'
      }
    }

    // Calculate fees
    const fees = this.calculateFees(request.amount, gateway.fees)
    const netAmount = request.amount - fees

    // Create transaction record
    const transaction: Transaction = {
      id: this.generateTransactionId(),
      userId: request.userId,
      orderId: request.orderId,
      amount: request.amount,
      currency: request.currency,
      gatewayId: request.gatewayId,
      status: 'pending',
      paymentMethodId: request.paymentMethodId,
      fees,
      netAmount,
      createdAt: new Date(),
      updatedAt: new Date()
    }

    this.transactions.push(transaction)

    try {
      // Process payment through gateway
      const response = await processor.processPayment({
        ...request,
        transactionId: transaction.id,
        amount: netAmount,
        fees
      })

      if (response.success) {
        transaction.status = 'completed'
        transaction.gatewayTransactionId = response.gatewayTransactionId
        transaction.updatedAt = new Date()
      } else {
        transaction.status = 'failed'
        transaction.failureReason = response.message
        transaction.updatedAt = new Date()
      }

      return {
        success: response.success,
        transactionId: transaction.id,
        paymentUrl: response.paymentUrl,
        qrCode: response.qrCode,
        upiIntent: response.upiIntent,
        message: response.message,
        requiresAction: response.requiresAction,
        actionData: response.actionData
      }
    } catch (error) {
      transaction.status = 'failed'
      transaction.failureReason = error instanceof Error ? error.message : 'Unknown error'
      transaction.updatedAt = new Date()

      return {
        success: false,
        transactionId: transaction.id,
        message: transaction.failureReason
      }
    }
  }

  // Get transaction status
  getTransactionStatus(transactionId: string): Transaction | null {
    return this.transactions.find(t => t.id === transactionId) || null
  }

  // Refund transaction
  async refundTransaction(transactionId: string, amount?: number): Promise<boolean> {
    const transaction = this.transactions.find(t => t.id === transactionId)
    if (!transaction || transaction.status !== 'completed') {
      return false
    }

    const refundAmount = amount || transaction.amount
    const processor = this.processors.get(transaction.gatewayId)

    try {
      const success = await processor.refundPayment(transaction.gatewayTransactionId!, refundAmount)
      
      if (success) {
        transaction.status = 'refunded'
        transaction.refundAmount = refundAmount
        transaction.updatedAt = new Date()
      }

      return success
    } catch (error) {
      console.error('Refund failed:', error)
      return false
    }
  }

  // Save payment method
  async savePaymentMethod(userId: string, gatewayId: string, paymentData: any): Promise<PaymentMethod | null> {
    const processor = this.processors.get(gatewayId)
    if (!processor) return null

    try {
      const savedMethod = await processor.savePaymentMethod(paymentData)
      
      const paymentMethod: PaymentMethod = {
        id: this.generatePaymentMethodId(),
        gatewayId,
        type: this.gateways.get(gatewayId)?.type || 'credit_card',
        ...savedMethod,
        isDefault: false
      }

      const userMethods = this.paymentMethods.get(userId) || []
      userMethods.push(paymentMethod)
      this.paymentMethods.set(userId, userMethods)

      return paymentMethod
    } catch (error) {
      console.error('Failed to save payment method:', error)
      return null
    }
  }

  // Get user payment methods
  getUserPaymentMethods(userId: string): PaymentMethod[] {
    return this.paymentMethods.get(userId) || []
  }

  // Delete payment method
  async deletePaymentMethod(userId: string, paymentMethodId: string): Promise<boolean> {
    const userMethods = this.paymentMethods.get(userId) || []
    const methodIndex = userMethods.findIndex(m => m.id === paymentMethodId)
    
    if (methodIndex === -1) return false

    const method = userMethods[methodIndex]
    const processor = this.processors.get(method.gatewayId)

    try {
      if (processor) {
        await processor.deletePaymentMethod(method.metadata || {})
      }

      userMethods.splice(methodIndex, 1)
      this.paymentMethods.set(userId, userMethods)
      return true
    } catch (error) {
      console.error('Failed to delete payment method:', error)
      return false
    }
  }

  // Calculate transaction fees
  private calculateFees(amount: number, fees: { percentage: number; fixed: number }): number {
    return Math.round((amount * fees.percentage / 100) + fees.fixed)
  }

  // Generate transaction ID
  private generateTransactionId(): string {
    return `txn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  // Generate payment method ID
  private generatePaymentMethodId(): string {
    return `pm_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }
}

// Payment processor interface
interface PaymentProcessor {
  processPayment(request: any): Promise<any>
  savePaymentMethod(paymentData: any): Promise<any>
  deletePaymentMethod(paymentData: any): Promise<any>
  refundPayment(transactionId: string, amount: number): Promise<boolean>
}

// Mock payment processors for demonstration
class StripeProcessor implements PaymentProcessor {
  async processPayment(request: any): Promise<any> {
    console.log('Stripe payment processing:', request)
    return {
      success: true,
      gatewayTransactionId: `stripe_${Date.now()}`,
      paymentUrl: 'https://checkout.stripe.com/pay/mock',
      requiresAction: false
    }
  }

  async savePaymentMethod(paymentData: any): Promise<any> {
    return { last4: '4242', brand: 'visa' }
  }

  async deletePaymentMethod(paymentData: any): Promise<void> {
    console.log('Stripe payment method deleted')
  }

  async refundPayment(transactionId: string, amount: number): Promise<boolean> {
    console.log(`Stripe refund: ${transactionId}, amount: ${amount}`)
    return true
  }
}

class RazorpayProcessor implements PaymentProcessor {
  async processPayment(request: any): Promise<any> {
    console.log('Razorpay payment processing:', request)
    return {
      success: true,
      gatewayTransactionId: `rzp_${Date.now()}`,
      paymentUrl: 'https://rzp.io/i/mock',
      requiresAction: false
    }
  }

  async savePaymentMethod(paymentData: any): Promise<any> {
    return { upiId: paymentData.upiId }
  }

  async deletePaymentMethod(paymentData: any): Promise<void> {
    console.log('Razorpay payment method deleted')
  }

  async refundPayment(transactionId: string, amount: number): Promise<boolean> {
    console.log(`Razorpay refund: ${transactionId}, amount: ${amount}`)
    return true
  }
}

class PaytmProcessor implements PaymentProcessor {
  async processPayment(request: any): Promise<any> {
    console.log('Paytm payment processing:', request)
    return {
      success: true,
      gatewayTransactionId: `paytm_${Date.now()}`,
      paymentUrl: 'https://paytm.me/mock',
      requiresAction: false
    }
  }

  async savePaymentMethod(paymentData: any): Promise<any> {
    return { walletId: paymentData.walletId }
  }

  async deletePaymentMethod(paymentData: any): Promise<void> {
    console.log('Paytm payment method deleted')
  }

  async refundPayment(transactionId: string, amount: number): Promise<boolean> {
    console.log(`Paytm refund: ${transactionId}, amount: ${amount}`)
    return true
  }
}

class PhonePeProcessor implements PaymentProcessor {
  async processPayment(request: any): Promise<any> {
    console.log('PhonePe payment processing:', request)
    return {
      success: true,
      gatewayTransactionId: `pp_${Date.now()}`,
      upiIntent: 'upi://pay?pa=mockmerchant&pn=MockMerchant&am=100&cu=INR',
      requiresAction: false
    }
  }

  async savePaymentMethod(paymentData: any): Promise<any> {
    return { upiId: paymentData.upiId }
  }

  async deletePaymentMethod(paymentData: any): Promise<void> {
    console.log('PhonePe payment method deleted')
  }

  async refundPayment(transactionId: string, amount: number): Promise<boolean> {
    console.log(`PhonePe refund: ${transactionId}, amount: ${amount}`)
    return true
  }
}

class GooglePayProcessor implements PaymentProcessor {
  async processPayment(request: any): Promise<any> {
    console.log('Google Pay payment processing:', request)
    return {
      success: true,
      gatewayTransactionId: `gpay_${Date.now()}`,
      upiIntent: 'upi://pay?pa=mockmerchant&pn=MockMerchant&am=100&cu=INR',
      requiresAction: false
    }
  }

  async savePaymentMethod(paymentData: any): Promise<any> {
    return { upiId: paymentData.upiId }
  }

  async deletePaymentMethod(paymentData: any): Promise<void> {
    console.log('Google Pay payment method deleted')
  }

  async refundPayment(transactionId: string, amount: number): Promise<boolean> {
    console.log(`Google Pay refund: ${transactionId}, amount: ${amount}`)
    return true
  }
}

class CampusCardProcessor implements PaymentProcessor {
  async processPayment(request: any): Promise<any> {
    console.log('Campus Card payment processing:', request)
    return {
      success: true,
      gatewayTransactionId: `campus_${Date.now()}`,
      requiresAction: false
    }
  }

  async savePaymentMethod(paymentData: any): Promise<any> {
    return { cardId: paymentData.cardId }
  }

  async deletePaymentMethod(paymentData: any): Promise<void> {
    console.log('Campus Card payment method deleted')
  }

  async refundPayment(transactionId: string, amount: number): Promise<boolean> {
    console.log(`Campus Card refund: ${transactionId}, amount: ${amount}`)
    return true
  }
}

class NetBankingProcessor implements PaymentProcessor {
  async processPayment(request: any): Promise<any> {
    console.log('Net Banking payment processing:', request)
    return {
      success: true,
      gatewayTransactionId: `netbank_${Date.now()}`,
      paymentUrl: 'https://bank.example.com/pay/mock',
      requiresAction: false
    }
  }

  async savePaymentMethod(paymentData: any): Promise<any> {
    return { bankId: paymentData.bankId }
  }

  async deletePaymentMethod(paymentData: any): Promise<void> {
    console.log('Net Banking payment method deleted')
  }

  async refundPayment(transactionId: string, amount: number): Promise<boolean> {
    console.log(`Net Banking refund: ${transactionId}, amount: ${amount}`)
    return true
  }
}

// Global instance
export const paymentSystem = new PaymentSystem()

// Helper function to initialize payment system
export const initializePaymentSystem = () => {
  console.log('Payment system initialized with gateways:', paymentSystem.getAvailableGateways().map(g => g.name))
}
