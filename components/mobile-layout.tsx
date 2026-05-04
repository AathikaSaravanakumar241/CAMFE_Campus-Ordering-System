'use client'

import React from 'react'
import { useState } from 'react'
import { Menu, X, Home, ShoppingBag, User, Bell } from 'lucide-react'

interface MobileLayoutProps {
  children: React.ReactNode
  title?: string
  showBackButton?: boolean
  onBackClick?: () => void
}

export default function MobileLayout({ 
  children, 
  title, 
  showBackButton = false, 
  onBackClick 
}: MobileLayoutProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  const toggleMenu = () => setIsMenuOpen(!isMenuOpen)

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-red-100">
      {/* Mobile Header */}
      <div className="sticky top-0 z-50 bg-white shadow-sm border-b border-orange-100">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            {showBackButton && (
              <button
                onClick={onBackClick}
                className="p-2 rounded-full hover:bg-orange-100 transition-colors"
              >
                <X size={20} className="text-orange-600" />
              </button>
            )}
            <h1 className="text-lg font-bold text-orange-600">
              {title || 'CAMFE'}
            </h1>
          </div>
          
          <div className="flex items-center gap-2">
            <button className="p-2 rounded-full hover:bg-orange-100 transition-colors relative">
              <Bell size={20} className="text-orange-600" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
            </button>
            <button
              onClick={toggleMenu}
              className="p-2 rounded-full hover:bg-orange-100 transition-colors"
            >
              {isMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-40 bg-black bg-opacity-50" onClick={toggleMenu}>
          <div className="fixed right-0 top-0 h-full w-64 bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="p-4 border-b border-orange-100">
              <h2 className="text-lg font-bold text-orange-600">Menu</h2>
            </div>
            <nav className="p-4">
              <div className="space-y-3">
                <a href="/student/home" className="flex items-center gap-3 p-3 rounded-lg hover:bg-orange-100 transition-colors">
                  <Home size={20} className="text-orange-600" />
                  <span className="font-medium">Home</span>
                </a>
                <a href="/student/orders" className="flex items-center gap-3 p-3 rounded-lg hover:bg-orange-100 transition-colors">
                  <ShoppingBag size={20} className="text-orange-600" />
                  <span className="font-medium">My Orders</span>
                </a>
                <a href="/student/profile" className="flex items-center gap-3 p-3 rounded-lg hover:bg-orange-100 transition-colors">
                  <User size={20} className="text-orange-600" />
                  <span className="font-medium">Profile</span>
                </a>
              </div>
            </nav>
            <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-orange-100">
              <button className="w-full bg-orange-600 hover:bg-orange-700 text-white font-medium py-3 rounded-lg transition-colors">
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="pb-20">
        {children}
      </main>

      {/* Mobile Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-orange-100 shadow-lg">
        <div className="flex items-center justify-around py-2">
          <a href="/student/home" className="flex flex-col items-center p-2 text-orange-600">
            <Home size={20} />
            <span className="text-xs mt-1">Home</span>
          </a>
          <a href="/student/orders" className="flex flex-col items-center p-2 text-gray-600 hover:text-orange-600 transition-colors">
            <ShoppingBag size={20} />
            <span className="text-xs mt-1">Orders</span>
          </a>
          <a href="/student/profile" className="flex flex-col items-center p-2 text-gray-600 hover:text-orange-600 transition-colors">
            <User size={20} />
            <span className="text-xs mt-1">Profile</span>
          </a>
        </div>
      </div>
    </div>
  )
}
