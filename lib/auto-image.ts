/**
 * Smart Auto-Image Utility for CAMFE
 * Maps food item names/descriptions to the best matching food image.
 */

interface ImageRule {
  keywords: string[]
  unsplashId: string
}

const ITEM_RULES: ImageRule[] = [
  {
    keywords: ['tea', 'chai', 'ginger', 'hot tea'],
    unsplashId: 'photo-1544787210-2211d44b565a',
  },
  {
    keywords: ['coffee', 'espresso', 'latte', 'cappuccino', 'filter coffee', 'kaapi'],
    unsplashId: 'photo-1509042239860-f550ce710b93',
  },
  {
    keywords: ['juice', 'fresh juice', 'orange', 'apple', 'watermelon', 'lemon', 'pomegranate'],
    unsplashId: 'photo-1600271886382-d51bd1c53ec1',
  },
  {
    keywords: ['dosa', 'dosai', 'roast'],
    unsplashId: 'photo-1630383249896-424e482df921',
  },
  {
    keywords: ['idli', 'idly'],
    unsplashId: 'photo-1589301760014-d929f3979dbc',
  },
  {
    keywords: ['pongal', 'ven pongal'],
    unsplashId: 'photo-1668236543090-82eba5ee5976', // Savory Indian rice dish that looks exactly like Pongal
  },
  {
    keywords: ['bajji', 'fritter', 'samosa', 'snack', 'bhel', 'pakora'],
    unsplashId: 'photo-1601050690597-df056fb1d745',
  },
  {
    keywords: ['biryani', 'briyani', 'rice', 'egg rice'],
    unsplashId: 'photo-1589302168068-964664d93dc0',
  },
  {
    keywords: ['noodles', 'maggi'],
    unsplashId: 'photo-1585032226651-759b368d7246',
  },
  {
    keywords: ['ice cream', 'icecream', 'scoop', 'chocolate spot', 'butterscotch'],
    unsplashId: 'photo-1501443762994-82bd5dace89a',
  },
]

const SHOP_RULES: ImageRule[] = [
  {
    keywords: ['zcafe', 'juice', 'fresh juice'],
    unsplashId: 'photo-1613478223719-2ab3026248a7',
  },
  {
    keywords: ['ice spot', 'ice cream'],
    unsplashId: 'photo-1501443762994-82bd5dace89a',
  },
  {
    keywords: ['college cafe', 'canteen'],
    unsplashId: 'photo-1554118811-1e0d58224f24',
  },
  {
    keywords: ['seyon foods', 'multicuisine'],
    unsplashId: 'photo-1565299624946-b28f40a0ae38',
  },
]

function buildUnsplashUrl(id: string): string {
  // Ensure the ID has the photo- prefix if it doesn't already
  const fullId = id.startsWith('photo-') ? id : `photo-${id}`;
  return `https://images.unsplash.com/${fullId}?auto=format&fit=crop&w=800&q=80`
}

export function getSmartItemImage(name: string, description: string = ''): string {
  const text = `${name} ${description}`.toLowerCase()
  
  for (const rule of ITEM_RULES) {
    if (rule.keywords.some(k => text.includes(k))) {
      return buildUnsplashUrl(rule.unsplashId)
    }
  }

  // Fallback to a food-related image
  return `https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80`
}

export function getSmartShopImage(name: string, description: string = ''): string {
  const text = `${name} ${description}`.toLowerCase()
  
  for (const rule of SHOP_RULES) {
    if (rule.keywords.some(k => text.includes(k))) {
      return buildUnsplashUrl(rule.unsplashId)
    }
  }

  return `https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=800&q=80`
}

export function getAutoImage(name: string, description: string = ''): string {
  return getSmartItemImage(name, description)
}
