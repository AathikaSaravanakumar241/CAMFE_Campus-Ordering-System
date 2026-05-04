// AI-Powered Recommendation Engine for CAMFE
// Provides personalized food recommendations based on user behavior and preferences

interface MenuItem {
  id: string
  name: string
  description: string
  price: number
  category: string
  tags: string[]
  rating: number
  orderCount: number
  nutritionalInfo?: {
    calories: number
    protein: number
    carbs: number
    fat: number
  }
}

interface UserPreference {
  userId: string
  favoriteCategories: string[]
  favoriteTags: string[]
  priceRange: {
    min: number
    max: number
  }
  dietaryRestrictions: string[]
  orderHistory: Array<{
    itemId: string
    timestamp: number
    rating?: number
  }>
  timePreferences: {
    breakfast: boolean
    lunch: boolean
    dinner: boolean
    snacks: boolean
  }
}

interface Recommendation {
  item: MenuItem
  score: number
  reason: string
  confidence: number
}

class RecommendationEngine {
  private menuItems: MenuItem[] = []
  private userPreferences: Map<string, UserPreference> = new Map()

  // Initialize with menu items
  setMenuItems(items: MenuItem[]): void {
    this.menuItems = items
  }

  // Update user preferences based on behavior
  updateUserPreferences(userId: string, preferences: Partial<UserPreference>): void {
    const existing = this.userPreferences.get(userId) || {
      userId,
      favoriteCategories: [],
      favoriteTags: [],
      priceRange: { min: 0, max: 1000 },
      dietaryRestrictions: [],
      orderHistory: [],
      timePreferences: {
        breakfast: true,
        lunch: true,
        dinner: true,
        snacks: true
      }
    }

    this.userPreferences.set(userId, { ...existing, ...preferences })
  }

  // Get personalized recommendations for a user
  getRecommendations(userId: string, count: number = 5): Recommendation[] {
    const userPref = this.userPreferences.get(userId)
    if (!userPref) {
      return this.getPopularItems(count)
    }

    const currentHour = new Date().getHours()
    const timeOfDay = this.getTimeOfDay(currentHour)
    
    const recommendations: Recommendation[] = []

    for (const item of this.menuItems) {
      if (this.shouldRecommendItem(item, userPref, timeOfDay)) {
        const score = this.calculateRecommendationScore(item, userPref, timeOfDay)
        const reason = this.generateRecommendationReason(item, userPref, timeOfDay)
        const confidence = this.calculateConfidence(item, userPref)

        recommendations.push({
          item,
          score,
          reason,
          confidence
        })
      }
    }

    // Sort by score and return top recommendations
    return recommendations
      .sort((a, b) => b.score - a.score)
      .slice(0, count)
  }

  // Get trending items across all users
  getTrendingItems(count: number = 5): Recommendation[] {
    const trending = this.menuItems
      .sort((a, b) => b.orderCount - a.orderCount)
      .slice(0, count)

    return trending.map(item => ({
      item,
      score: item.orderCount / 100, // Normalize score
      reason: `Trending item with ${item.orderCount} recent orders`,
      confidence: 0.8
    }))
  }

  // Get similar items to a given item
  getSimilarItems(itemId: string, count: number = 3): Recommendation[] {
    const targetItem = this.menuItems.find(item => item.id === itemId)
    if (!targetItem) return []

    const similarities = this.menuItems
      .filter(item => item.id !== itemId)
      .map(item => ({
        item,
        similarity: this.calculateSimilarity(targetItem, item)
      }))
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, count)

    return similarities.map(({ item, similarity }) => ({
      item,
      score: similarity,
      reason: `Similar to ${targetItem.name}`,
      confidence: similarity
    }))
  }

  // Check if an item should be recommended to a user
  private shouldRecommendItem(item: MenuItem, userPref: UserPreference, timeOfDay: string): boolean {
    // Check dietary restrictions
    if (userPref.dietaryRestrictions.length > 0) {
      const hasRestrictedTag = userPref.dietaryRestrictions.some(restriction =>
        item.tags.includes(restriction.toLowerCase())
      )
      if (hasRestrictedTag) return false
    }

    // Check price range
    if (item.price < userPref.priceRange.min || item.price > userPref.priceRange.max) {
      return false
    }

    // Check time preferences
    const timeAllowed = userPref.timePreferences[timeOfDay as keyof typeof userPref.timePreferences]
    if (!timeAllowed) return false

    // Check if user has ordered this recently (avoid too frequent recommendations)
    const recentOrder = userPref.orderHistory
      .filter(order => order.itemId === item.id)
      .sort((a, b) => b.timestamp - a.timestamp)[0]

    if (recentOrder && (Date.now() - recentOrder.timestamp) < 24 * 60 * 60 * 1000) {
      return false // Ordered within last 24 hours
    }

    return true
  }

  // Calculate recommendation score for an item
  private calculateRecommendationScore(item: MenuItem, userPref: UserPreference, timeOfDay: string): number {
    let score = 0

    // Base score from rating
    score += item.rating * 0.3

    // Category preference
    if (userPref.favoriteCategories.includes(item.category)) {
      score += 0.4
    }

    // Tag preferences
    const matchingTags = item.tags.filter(tag => userPref.favoriteTags.includes(tag))
    score += (matchingTags.length / Math.max(userPref.favoriteTags.length, 1)) * 0.3

    // Price preference (items closer to preferred price range get higher scores)
    const priceScore = 1 - Math.abs(item.price - (userPref.priceRange.min + userPref.priceRange.max) / 2) / userPref.priceRange.max
    score += priceScore * 0.2

    // Time of day appropriateness
    if (this.isAppropriateForTime(item, timeOfDay)) {
      score += 0.2
    }

    // Popularity bonus
    score += (item.orderCount / 100) * 0.1

    return Math.min(score, 1) // Cap at 1
  }

  // Generate human-readable recommendation reason
  private generateRecommendationReason(item: MenuItem, userPref: UserPreference, timeOfDay: string): string {
    const reasons = []

    if (userPref.favoriteCategories.includes(item.category)) {
      reasons.push(`You love ${item.category}`)
    }

    const matchingTags = item.tags.filter(tag => userPref.favoriteTags.includes(tag))
    if (matchingTags.length > 0) {
      reasons.push(`Matches your preference for ${matchingTags.join(', ')}`)
    }

    if (item.rating >= 4.5) {
      reasons.push(`Highly rated (${item.rating}⭐)`)
    }

    if (item.orderCount > 50) {
      reasons.push(`Popular choice (${item.orderCount} orders)`)
    }

    if (this.isAppropriateForTime(item, timeOfDay)) {
      reasons.push(`Perfect for ${timeOfDay}`)
    }

    return reasons.length > 0 ? reasons.join('. ') : `Recommended based on your preferences`
  }

  // Calculate confidence in recommendation
  private calculateConfidence(item: MenuItem, userPref: UserPreference): number {
    let confidence = 0.5 // Base confidence

    // Higher confidence for items matching user preferences
    if (userPref.favoriteCategories.includes(item.category)) {
      confidence += 0.2
    }

    // Higher confidence for highly rated items
    if (item.rating >= 4.0) {
      confidence += 0.1
    }

    // Higher confidence for popular items
    if (item.orderCount > 20) {
      confidence += 0.1
    }

    // Higher confidence if user has similar order history
    const similarOrders = userPref.orderHistory.filter(order => {
      const orderItem = this.menuItems.find(item => item.id === order.itemId)
      return orderItem && orderItem.category === item.category
    })

    if (similarOrders.length > 0) {
      confidence += 0.2
    }

    return Math.min(confidence, 1)
  }

  // Calculate similarity between two items
  private calculateSimilarity(item1: MenuItem, item2: MenuItem): number {
    let similarity = 0

    // Category similarity
    if (item1.category === item2.category) {
      similarity += 0.4
    }

    // Tag similarity
    const commonTags = item1.tags.filter(tag => item2.tags.includes(tag))
    similarity += (commonTags.length / Math.max(item1.tags.length, item2.tags.length)) * 0.3

    // Price similarity
    const priceDiff = Math.abs(item1.price - item2.price)
    const avgPrice = (item1.price + item2.price) / 2
    const priceSimilarity = 1 - (priceDiff / avgPrice)
    similarity += priceSimilarity * 0.3

    return Math.min(similarity, 1)
  }

  // Get time of day
  private getTimeOfDay(hour: number): string {
    if (hour >= 6 && hour < 11) return 'breakfast'
    if (hour >= 11 && hour < 15) return 'lunch'
    if (hour >= 15 && hour < 19) return 'dinner'
    return 'snacks'
  }

  // Check if item is appropriate for time of day
  private isAppropriateForTime(item: MenuItem, timeOfDay: string): boolean {
    const breakfastItems = ['coffee', 'tea', 'croissant', 'muffin', 'pancake', 'sandwich']
    const lunchItems = ['burger', 'wrap', 'salad', 'pasta', 'rice', 'curry']
    const dinnerItems = ['pizza', 'steak', 'seafood', 'pasta', 'curry']
    const snackItems = ['cake', 'cookie', 'ice cream', 'smoothie', 'coffee']

    const itemLower = item.name.toLowerCase()

    switch (timeOfDay) {
      case 'breakfast':
        return breakfastItems.some(item => itemLower.includes(item))
      case 'lunch':
        return lunchItems.some(item => itemLower.includes(item))
      case 'dinner':
        return dinnerItems.some(item => itemLower.includes(item))
      case 'snacks':
        return snackItems.some(item => itemLower.includes(item))
      default:
        return true
    }
  }

  // Get popular items (fallback for new users)
  private getPopularItems(count: number): Recommendation[] {
    return this.menuItems
      .sort((a, b) => b.rating * b.orderCount - a.rating * a.orderCount)
      .slice(0, count)
      .map(item => ({
        item,
        score: (item.rating * item.orderCount) / 100,
        reason: `Popular item with ${item.rating}⭐ rating`,
        confidence: 0.6
      }))
  }
}

// Global instance
export const recommendationEngine = new RecommendationEngine()

// Helper function to initialize with mock data
export const initializeRecommendations = () => {
  const mockMenuItems: MenuItem[] = [
    {
      id: 'item-1',
      name: 'Caramel Macchiato',
      description: 'Espresso with steamed milk and caramel syrup',
      price: 180,
      category: 'Coffee',
      tags: ['coffee', 'sweet', 'hot', 'caffeinated'],
      rating: 4.7,
      orderCount: 89,
      nutritionalInfo: { calories: 190, protein: 6, carbs: 24, fat: 6 }
    },
    {
      id: 'item-2',
      name: 'Butter Croissant',
      description: 'Freshly baked croissant with butter',
      price: 120,
      category: 'Pastry',
      tags: ['pastry', 'buttery', 'fresh', 'breakfast'],
      rating: 4.5,
      orderCount: 76,
      nutritionalInfo: { calories: 280, protein: 5, carbs: 31, fat: 15 }
    },
    {
      id: 'item-3',
      name: 'Blueberry Muffin',
      description: 'Fresh blueberry muffin with streusel topping',
      price: 150,
      category: 'Pastry',
      tags: ['pastry', 'sweet', 'blueberry', 'breakfast'],
      rating: 4.6,
      orderCount: 54,
      nutritionalInfo: { calories: 380, protein: 4, carbs: 53, fat: 18 }
    }
  ]

  recommendationEngine.setMenuItems(mockMenuItems)
}
