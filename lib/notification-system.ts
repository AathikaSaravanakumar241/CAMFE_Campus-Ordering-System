// Enhanced Notification System for CAMFE
// Supports SMS, Email, Push notifications, and in-app notifications

interface Notification {
  id: string
  userId: string
  type: 'order_status' | 'payment' | 'promotion' | 'reminder' | 'system'
  title: string
  message: string
  data?: any
  channels: ('in_app' | 'email' | 'sms' | 'push')[]
  priority: 'low' | 'medium' | 'high' | 'urgent'
  status: 'pending' | 'sent' | 'failed'
  createdAt: Date
  scheduledAt?: Date
  read: boolean
}

interface NotificationPreferences {
  userId: string
  email: string
  phone?: string
  channels: {
    in_app: boolean
    email: boolean
    sms: boolean
    push: boolean
  }
  quietHours: {
    enabled: boolean
    start: string // HH:MM format
    end: string // HH:MM format
  }
  categories: {
    order_status: boolean
    payment: boolean
    promotion: boolean
    reminder: boolean
    system: boolean
  }
}

interface EmailTemplate {
  subject: string
  htmlBody: string
  textBody: string
}

interface SMSTemplate {
  message: string
}

class NotificationSystem {
  private notifications: Notification[] = []
  private preferences: Map<string, NotificationPreferences> = new Map()
  private emailService: EmailService
  private smsService: SMSService
  private pushService: PushService

  constructor() {
    this.emailService = new EmailService()
    this.smsService = new SMSService()
    this.pushService = new PushService()
  }

  // Send notification to user
  async sendNotification(
    userId: string,
    type: Notification['type'],
    title: string,
    message: string,
    data?: any,
    channels?: Notification['channels'],
    priority: Notification['priority'] = 'medium'
  ): Promise<string> {
    const notificationId = this.generateNotificationId()
    
    const userPreferences = this.preferences.get(userId)
    if (!userPreferences) {
      console.warn(`No notification preferences found for user ${userId}`)
      return notificationId
    }

    // Check if user wants notifications for this category
    if (!userPreferences.categories[type]) {
      console.log(`User ${userId} has disabled ${type} notifications`)
      return notificationId
    }

    // Check quiet hours
    if (this.isQuietHours(userPreferences) && priority !== 'urgent') {
      console.log(`User ${userId} is in quiet hours, scheduling notification`)
      return this.scheduleNotification(userId, type, title, message, data, channels, priority)
    }

    const notification: Notification = {
      id: notificationId,
      userId,
      type,
      title,
      message,
      data,
      channels: channels || this.getDefaultChannels(type),
      priority,
      status: 'pending',
      createdAt: new Date(),
      read: false
    }

    this.notifications.push(notification)

    // Send through each enabled channel
    await this.sendThroughChannels(notification, userPreferences)

    return notificationId
  }

  // Order status notifications
  async sendOrderStatusNotification(
    userId: string,
    orderId: string,
    status: string,
    billNumber: string,
    estimatedTime?: number
  ): Promise<void> {
    const statusMessages = {
      pending: 'Your order has been received and is being reviewed',
      preparing: `Your order #${billNumber} is being prepared`,
      ready: `Your order #${billNumber} is ready for pickup!`,
      collected: 'Thank you! Your order has been collected',
      cancelled: 'Your order has been cancelled'
    }

    const title = `Order ${status.charAt(0).toUpperCase() + status.slice(1)}`
    let message = statusMessages[status as keyof typeof statusMessages] || 'Order status updated'

    if (status === 'ready' && estimatedTime) {
      message += `. Please collect within ${estimatedTime} minutes.`
    }

    await this.sendNotification(
      userId,
      'order_status',
      title,
      message,
      { orderId, status, billNumber },
      ['in_app', 'email', 'sms'],
      status === 'ready' ? 'high' : 'medium'
    )
  }

  // Payment notifications
  async sendPaymentNotification(
    userId: string,
    orderId: string,
    amount: number,
    status: 'success' | 'failed',
    paymentMethod?: string
  ): Promise<void> {
    const title = status === 'success' ? 'Payment Successful' : 'Payment Failed'
    const message = status === 'success'
      ? `Payment of ₹${amount} for order #${orderId} was successful`
      : `Payment of ₹${amount} for order #${orderId} failed. Please try again.`

    await this.sendNotification(
      userId,
      'payment',
      title,
      message,
      { orderId, amount, status, paymentMethod },
      ['in_app', 'email'],
      status === 'failed' ? 'high' : 'medium'
    )
  }

  // Promotion notifications
  async sendPromotionNotification(
    userId: string,
    promotionTitle: string,
    promotionMessage: string,
    discountCode?: string,
    validUntil?: Date
  ): Promise<void> {
    await this.sendNotification(
      userId,
      'promotion',
      promotionTitle,
      promotionMessage,
      { discountCode, validUntil },
      ['in_app', 'email', 'push'],
      'low'
    )
  }

  // Reminder notifications
  async sendReminderNotification(
    userId: string,
    reminderType: 'cart_abandoned' | 'order_ready' | 'daily_special',
    reminderMessage: string,
    data?: any
  ): Promise<void> {
    const title = reminderType.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ')

    await this.sendNotification(
      userId,
      'reminder',
      title,
      reminderMessage,
      data,
      ['in_app', 'push'],
      'medium'
    )
  }

  // Get user notifications
  getUserNotifications(userId: string, limit: number = 50): Notification[] {
    return this.notifications
      .filter(n => n.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit)
  }

  // Mark notification as read
  markAsRead(notificationId: string): void {
    const notification = this.notifications.find(n => n.id === notificationId)
    if (notification) {
      notification.read = true
    }
  }

  // Update user preferences
  updatePreferences(userId: string, preferences: Partial<NotificationPreferences>): void {
    const existing = this.preferences.get(userId) || {
      userId,
      email: '',
      channels: {
        in_app: true,
        email: true,
        sms: false,
        push: true
      },
      quietHours: {
        enabled: false,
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

    this.preferences.set(userId, { ...existing, ...preferences })
  }

  // Private methods
  private async sendThroughChannels(
    notification: Notification,
    preferences: NotificationPreferences
  ): Promise<void> {
    const promises: Promise<any>[] = []

    for (const channel of notification.channels) {
      if (!preferences.channels[channel]) continue

      switch (channel) {
        case 'in_app':
          // In-app notifications are handled by the frontend
          break
        case 'email':
          if (preferences.email) {
            promises.push(this.sendEmailNotification(notification, preferences.email))
          }
          break
        case 'sms':
          if (preferences.phone && preferences.channels.sms) {
            promises.push(this.sendSMSNotification(notification, preferences.phone))
          }
          break
        case 'push':
          promises.push(this.sendPushNotification(notification))
          break
      }
    }

    try {
      await Promise.allSettled(promises)
      notification.status = 'sent'
    } catch (error) {
      console.error('Error sending notification:', error)
      notification.status = 'failed'
    }
  }

  private async sendEmailNotification(
    notification: Notification,
    email: string
  ): Promise<void> {
    const template = this.getEmailTemplate(notification)
    await this.emailService.send(email, template)
  }

  private async sendSMSNotification(
    notification: Notification,
    phone: string
  ): Promise<void> {
    const template = this.getSMSTemplate(notification)
    await this.smsService.send(phone, template.message)
  }

  private async sendPushNotification(
    notification: Notification
  ): Promise<void> {
    await this.pushService.send(notification.userId, {
      title: notification.title,
      body: notification.message,
      data: notification.data
    })
  }

  private getEmailTemplate(notification: Notification): EmailTemplate {
    const subject = notification.title
    const htmlBody = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background-color: #f97316; padding: 20px; text-align: center;">
          <h1 style="color: white; margin: 0;">CAMFE</h1>
          <p style="color: white; margin: 5px 0 0 0;">Campus Food Ordering</p>
        </div>
        <div style="padding: 20px; background-color: #ffffff;">
          <h2 style="color: #ea580c; margin-top: 0;">${notification.title}</h2>
          <p style="color: #333; line-height: 1.6;">${notification.message}</p>
          ${notification.data ? this.generateEmailDataSection(notification.data) : ''}
        </div>
        <div style="padding: 20px; background-color: #fef3c7; text-align: center;">
          <p style="color: #92400e; margin: 0; font-size: 14px;">
            This is an automated message from CAMFE. Please do not reply to this email.
          </p>
        </div>
      </div>
    `
    const textBody = `${notification.title}\n\n${notification.message}\n\nCAMFE - Campus Food Ordering`

    return { subject, htmlBody, textBody }
  }

  private getSMSTemplate(notification: Notification): SMSTemplate {
    const message = `CAMFE: ${notification.title}. ${notification.message}`
    return { message }
  }

  private generateEmailDataSection(data: any): string {
    if (!data) return ''

    let html = '<div style="margin-top: 20px; padding: 15px; background-color: #fef3c7; border-radius: 5px;">'
    
    Object.entries(data).forEach(([key, value]) => {
      const label = key.split('_').map(word => 
        word.charAt(0).toUpperCase() + word.slice(1)
      ).join(' ')
      
      html += `
        <div style="margin-bottom: 10px;">
          <strong style="color: #92400e;">${label}:</strong> 
          <span style="color: #451a03;">${value}</span>
        </div>
      `
    })

    html += '</div>'
    return html
  }

  private getDefaultChannels(type: Notification['type']): Notification['channels'] {
    const defaults: Record<Notification['type'], Notification['channels']> = {
      order_status: ['in_app', 'email', 'sms'],
      payment: ['in_app', 'email'],
      promotion: ['in_app', 'email', 'push'],
      reminder: ['in_app', 'push'],
      system: ['in_app', 'email']
    }

    return defaults[type] || ['in_app']
  }

  private isQuietHours(preferences: NotificationPreferences): boolean {
    if (!preferences.quietHours.enabled) return false

    const now = new Date()
    const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`
    
    return currentTime >= preferences.quietHours.start || currentTime <= preferences.quietHours.end
  }

  private scheduleNotification(
    userId: string,
    type: Notification['type'],
    title: string,
    message: string,
    data?: any,
    channels?: Notification['channels'],
    priority?: Notification['priority']
  ): string {
    const notificationId = this.generateNotificationId()
    const scheduledTime = new Date()
    
    // Schedule for next day at 8 AM
    scheduledTime.setDate(scheduledTime.getDate() + 1)
    scheduledTime.setHours(8, 0, 0, 0)

    const notification: Notification = {
      id: notificationId,
      userId,
      type,
      title,
      message,
      data,
      channels: channels || this.getDefaultChannels(type),
      priority: priority || 'medium',
      status: 'pending',
      createdAt: new Date(),
      scheduledAt: scheduledTime,
      read: false
    }

    this.notifications.push(notification)

    // In a real implementation, you would use a job scheduler like Bull or Agenda
    setTimeout(() => {
      this.sendNotification(userId, type, title, message, data, channels, priority)
    }, scheduledTime.getTime() - Date.now())

    return notificationId
  }

  private generateNotificationId(): string {
    return `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }
}

// Mock services for demonstration
class EmailService {
  async send(email: string, template: EmailTemplate): Promise<void> {
    console.log(`Email sent to ${email}:`, template.subject)
    // In production, use services like SendGrid, AWS SES, or Nodemailer
  }
}

class SMSService {
  async send(phone: string, message: string): Promise<void> {
    console.log(`SMS sent to ${phone}:`, message)
    // In production, use services like Twilio, AWS SNS, or MessageBird
  }
}

class PushService {
  async send(userId: string, payload: { title: string; body: string; data?: any }): Promise<void> {
    console.log(`Push notification sent to ${userId}:`, payload)
    // In production, use services like Firebase Cloud Messaging or OneSignal
  }
}

// Global instance
export const notificationSystem = new NotificationSystem()

// Helper function to initialize with mock user preferences
export const initializeNotifications = () => {
  const mockPreferences: NotificationPreferences = {
    userId: 'demo-user',
    email: 'demo@college.edu',
    phone: '+1234567890',
    channels: {
      in_app: true,
      email: true,
      sms: false,
      push: true
    },
    quietHours: {
      enabled: false,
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

  notificationSystem.updatePreferences('demo-user', mockPreferences)
}
