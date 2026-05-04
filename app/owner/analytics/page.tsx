'use client'

import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Users, 
  Clock, 
  Star,
  Calendar,
  BarChart3,
  PieChart,
  Activity
} from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart as RechartsPieChart, Pie, Cell } from 'recharts'

interface AnalyticsData {
  totalRevenue: number
  totalOrders: number
  averageOrderValue: number
  customerCount: number
  revenueGrowth: number
  orderGrowth: number
  popularItems: Array<{ name: string; quantity: number; revenue: number }>
  hourlyData: Array<{ hour: string; orders: number; revenue: number }>
  weeklyData: Array<{ day: string; orders: number; revenue: number }>
  statusDistribution: Array<{ status: string; count: number; color: string }>
}

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d'>('7d')

  useEffect(() => {
    // Mock analytics data - in production, this would come from API
    const mockAnalytics: AnalyticsData = {
      totalRevenue: 45678,
      totalOrders: 234,
      averageOrderValue: 195.12,
      customerCount: 89,
      revenueGrowth: 12.5,
      orderGrowth: 8.3,
      popularItems: [
        { name: 'Caramel Macchiato', quantity: 89, revenue: 16020 },
        { name: 'Butter Croissant', quantity: 76, revenue: 9120 },
        { name: 'Blueberry Muffin', quantity: 54, revenue: 8100 },
        { name: 'Veggie Wrap', quantity: 45, revenue: 6750 },
        { name: 'Iced Coffee', quantity: 38, revenue: 3420 }
      ],
      hourlyData: [
        { hour: '8AM', orders: 12, revenue: 2340 },
        { hour: '9AM', orders: 18, revenue: 3510 },
        { hour: '10AM', orders: 25, revenue: 4875 },
        { hour: '11AM', orders: 32, revenue: 6240 },
        { hour: '12PM', orders: 45, revenue: 8775 },
        { hour: '1PM', orders: 38, revenue: 7410 },
        { hour: '2PM', orders: 28, revenue: 5460 },
        { hour: '3PM', orders: 22, revenue: 4290 }
      ],
      weeklyData: [
        { day: 'Mon', orders: 28, revenue: 5460 },
        { day: 'Tue', orders: 35, revenue: 6825 },
        { day: 'Wed', orders: 42, revenue: 8190 },
        { day: 'Thu', orders: 38, revenue: 7410 },
        { day: 'Fri', orders: 52, revenue: 10140 },
        { day: 'Sat', orders: 31, revenue: 6045 },
        { day: 'Sun', orders: 18, revenue: 3510 }
      ],
      statusDistribution: [
        { status: 'Completed', count: 189, color: '#10b981' },
        { status: 'Pending', count: 23, color: '#f59e0b' },
        { status: 'Preparing', count: 15, color: '#3b82f6' },
        { status: 'Ready', count: 7, color: '#8b5cf6' }
      ]
    }

    setTimeout(() => {
      setAnalytics(mockAnalytics)
      setIsLoading(false)
    }, 1000)
  }, [timeRange])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 to-red-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-orange-600 font-medium">Loading analytics...</p>
        </div>
      </div>
    )
  }

  if (!analytics) return null

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-red-100 p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-orange-600 mb-2">Analytics Dashboard</h1>
          <p className="text-slate-600">Track your business performance and customer insights</p>
        </div>

        {/* Time Range Selector */}
        <div className="mb-6">
          <Tabs value={timeRange} onValueChange={(value) => setTimeRange(value as any)}>
            <TabsList className="grid w-full max-w-xs grid-cols-3">
              <TabsTrigger value="7d">7 Days</TabsTrigger>
              <TabsTrigger value="30d">30 Days</TabsTrigger>
              <TabsTrigger value="90d">90 Days</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="bg-white shadow-lg border-orange-100">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Total Revenue</CardTitle>
              <DollarSign className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-600">₹{analytics.totalRevenue.toLocaleString()}</div>
              <div className="flex items-center text-xs text-green-600 mt-1">
                <TrendingUp className="h-3 w-3 mr-1" />
                +{analytics.revenueGrowth}% from last period
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white shadow-lg border-orange-100">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Total Orders</CardTitle>
              <BarChart3 className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-600">{analytics.totalOrders}</div>
              <div className="flex items-center text-xs text-green-600 mt-1">
                <TrendingUp className="h-3 w-3 mr-1" />
                +{analytics.orderGrowth}% from last period
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white shadow-lg border-orange-100">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Avg Order Value</CardTitle>
              <Activity className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-600">₹{analytics.averageOrderValue.toFixed(2)}</div>
              <div className="flex items-center text-xs text-slate-500 mt-1">
                <Clock className="h-3 w-3 mr-1" />
                Per order average
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white shadow-lg border-orange-100">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Customers</CardTitle>
              <Users className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-600">{analytics.customerCount}</div>
              <div className="flex items-center text-xs text-slate-500 mt-1">
                <Star className="h-3 w-3 mr-1" />
                Unique customers
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Hourly Orders */}
          <Card className="bg-white shadow-lg border-orange-100">
            <CardHeader>
              <CardTitle className="text-orange-600">Hourly Orders</CardTitle>
              <CardDescription>Orders and revenue throughout the day</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={analytics.hourlyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="hour" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="orders" stroke="#f97316" strokeWidth={2} />
                  <Line type="monotone" dataKey="revenue" stroke="#ea580c" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Weekly Performance */}
          <Card className="bg-white shadow-lg border-orange-100">
            <CardHeader>
              <CardTitle className="text-orange-600">Weekly Performance</CardTitle>
              <CardDescription>Orders and revenue by day</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={analytics.weeklyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="orders" fill="#f97316" />
                  <Bar dataKey="revenue" fill="#ea580c" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Popular Items and Order Status */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Popular Items */}
          <Card className="bg-white shadow-lg border-orange-100">
            <CardHeader>
              <CardTitle className="text-orange-600">Popular Items</CardTitle>
              <CardDescription>Most ordered items by quantity</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {analytics.popularItems.map((item, index) => (
                  <div key={item.name} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center text-orange-600 font-bold text-sm">
                        {index + 1}
                      </div>
                      <div>
                        <p className="font-medium text-slate-800">{item.name}</p>
                        <p className="text-sm text-slate-500">{item.quantity} orders</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-orange-600">₹{item.revenue.toLocaleString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Order Status Distribution */}
          <Card className="bg-white shadow-lg border-orange-100">
            <CardHeader>
              <CardTitle className="text-orange-600">Order Status</CardTitle>
              <CardDescription>Distribution of order statuses</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <RechartsPieChart>
                  <Pie
                    data={analytics.statusDistribution}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="count"
                  >
                    {analytics.statusDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </RechartsPieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
