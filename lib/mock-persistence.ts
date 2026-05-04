'use client'

import { MOCK_SHOPS, MOCK_ITEMS } from './mock-data'

const SHOPS_KEY = 'camfe_mock_shops'
const ITEMS_KEY = 'camfe_mock_items'

export const getMockShops = () => {
  if (typeof window === 'undefined') return MOCK_SHOPS
  const saved = localStorage.getItem(SHOPS_KEY)
  if (!saved) return MOCK_SHOPS
  try {
    const savedShops = JSON.parse(saved)
    // Merge: Use saved shops but ensure we don't have duplicates and include any new default shops
    const merged = [...savedShops]
    MOCK_SHOPS.forEach(defaultShop => {
      if (!merged.find(s => s.id === defaultShop.id)) {
        merged.push(defaultShop)
      }
    })
    return merged
  } catch (e) {
    return MOCK_SHOPS
  }
}

export const saveMockShops = (shops: any[]) => {
  if (typeof window === 'undefined') return
  localStorage.setItem(SHOPS_KEY, JSON.stringify(shops))
}

export const getMockItems = (shopId?: string) => {
  if (typeof window === 'undefined') return MOCK_ITEMS
  const saved = localStorage.getItem(ITEMS_KEY)
  let allItems = { ...MOCK_ITEMS } as any
  
  if (saved) {
    try {
      const savedItems = JSON.parse(saved)
      // Merge saved items into the defaults
      allItems = { ...allItems, ...savedItems }
    } catch (e) {
      allItems = MOCK_ITEMS
    }
  }
  
  if (shopId) {
    return allItems[shopId] || []
  }
  return allItems
}

export const saveMockItems = (shopId: string, items: any[]) => {
  if (typeof window === 'undefined') return
  const allItems = { ...getMockItems() } as any
  allItems[shopId] = items
  localStorage.setItem(ITEMS_KEY, JSON.stringify(allItems))
}

export const updateMockShop = (shopId: string, updates: any) => {
  const shops = [...getMockShops()]
  const index = shops.findIndex((s: any) => s.id === shopId)
  if (index !== -1) {
    shops[index] = { ...shops[index], ...updates }
    saveMockShops(shops)
  }
}
