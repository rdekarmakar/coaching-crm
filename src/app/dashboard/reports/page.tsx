'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Users, IndianRupee, Calendar, TrendingUp, TrendingDown } from 'lucide-react'

interface ReportData {
  totalStudents: number
  activeStudents: number
  totalBatches: number
  activeBatches: number
  totalFeesCollected: number
  pendingFees: number
  attendanceRate: number
  monthlyData: {
    month: string
    students: number
    fees: number
  }[]
}

export default function ReportsPage() {
  const [data, setData] = useState<ReportData | null>(null)
  const [loading, setLoading] = useState(true)
  const [dateRange, setDateRange] = useState('30')
  const supabase = createClient()

  const loadReportData = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data: institute } = await supabase
      .from('institutes')
      .select('id')
      .eq('owner_id', user.id)
      .single()

    if (!institute) return

    const startDate = new Date()
    startDate.setDate(startDate.getDate() - parseInt(dateRange))

    const [
      studentsRes,
      activeStudentsRes,
      batchesRes,
      activeBatchesRes,
      paidFeesRes,
      pendingFeesRes,
      attendanceRes,
      totalAttendanceRes,
    ] = await Promise.all([
      supabase.from('students').select('id', { count: 'exact', head: true }).eq('institute_id', institute.id),
      supabase.from('students').select('id', { count: 'exact', head: true }).eq('institute_id', institute.id).eq('status', 'active'),
      supabase.from('batches').select('id', { count: 'exact', head: true }).eq('institute_id', institute.id),
      supabase.from('batches').select('id', { count: 'exact', head: true }).eq('institute_id', institute.id).eq('is_active', true),
      supabase.from('fees').select('amount').eq('institute_id', institute.id).eq('status', 'paid'),
      supabase.from('fees').select('amount').eq('institute_id', institute.id).in('status', ['pending', 'overdue']),
      supabase.from('attendance').select('id', { count: 'exact', head: true }).eq('institute_id', institute.id).eq('status', 'present').gte('date', startDate.toISOString().split('T')[0]),
      supabase.from('attendance').select('id', { count: 'exact', head: true }).eq('institute_id', institute.id).gte('date', startDate.toISOString().split('T')[0]),
    ])

    const totalFeesCollected = paidFeesRes.data?.reduce((sum, f) => sum + Number(f.amount), 0) || 0
    const pendingFees = pendingFeesRes.data?.reduce((sum, f) => sum + Number(f.amount), 0) || 0
    const attendanceRate = totalAttendanceRes.count ? Math.round((attendanceRes.count || 0) / totalAttendanceRes.count * 100) : 0

    setData({
      totalStudents: studentsRes.count || 0,
      activeStudents: activeStudentsRes.count || 0,
      totalBatches: batchesRes.count || 0,
      activeBatches: activeBatchesRes.count || 0,
      totalFeesCollected,
      pendingFees,
      attendanceRate,
      monthlyData: [],
    })

    setLoading(false)
  }, [supabase, dateRange])

  useEffect(() => {
    loadReportData()
  }, [loadReportData])

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  const stats = [
    {
      name: 'Total Students',
      value: data.totalStudents,
      subValue: `${data.activeStudents} active`,
      icon: Users,
      color: 'bg-blue-500',
      trend: data.activeStudents > 0 ? 'up' : 'neutral',
    },
    {
      name: 'Active Batches',
      value: data.activeBatches,
      subValue: `${data.totalBatches} total`,
      icon: Calendar,
      color: 'bg-green-500',
      trend: 'neutral',
    },
    {
      name: 'Fees Collected',
      value: `₹${data.totalFeesCollected.toLocaleString('en-IN')}`,
      subValue: `₹${data.pendingFees.toLocaleString('en-IN')} pending`,
      icon: IndianRupee,
      color: 'bg-yellow-500',
      trend: data.totalFeesCollected > data.pendingFees ? 'up' : 'down',
    },
    {
      name: 'Attendance Rate',
      value: `${data.attendanceRate}%`,
      subValue: `Last ${dateRange} days`,
      icon: TrendingUp,
      color: 'bg-purple-500',
      trend: data.attendanceRate >= 75 ? 'up' : data.attendanceRate >= 50 ? 'neutral' : 'down',
    },
  ]

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
          <p className="mt-1 text-sm text-gray-600">Overview of your institute performance</p>
        </div>
        <select
          value={dateRange}
          onChange={(e) => setDateRange(e.target.value)}
          className="mt-4 sm:mt-0 border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
          <option value="365">Last year</option>
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((stat) => (
          <div key={stat.name} className="bg-white rounded-lg shadow p-5">
            <div className="flex items-center justify-between">
              <div className={`${stat.color} rounded-md p-2`}>
                <stat.icon className="h-5 w-5 text-white" />
              </div>
              {stat.trend === 'up' && <TrendingUp className="h-5 w-5 text-green-500" />}
              {stat.trend === 'down' && <TrendingDown className="h-5 w-5 text-red-500" />}
            </div>
            <div className="mt-4">
              <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
              <p className="text-sm text-gray-500">{stat.name}</p>
              <p className="text-xs text-gray-400 mt-1">{stat.subValue}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Student Status Distribution</h2>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-600">Active Students</span>
                <span className="font-medium">{data.activeStudents}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-green-500 h-2 rounded-full"
                  style={{ width: `${data.totalStudents ? (data.activeStudents / data.totalStudents) * 100 : 0}%` }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-600">Inactive/Other</span>
                <span className="font-medium">{data.totalStudents - data.activeStudents}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-gray-400 h-2 rounded-full"
                  style={{ width: `${data.totalStudents ? ((data.totalStudents - data.activeStudents) / data.totalStudents) * 100 : 0}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Fee Collection Summary</h2>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-600">Collected</span>
                <span className="font-medium text-green-600">₹{data.totalFeesCollected.toLocaleString('en-IN')}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-green-500 h-2 rounded-full"
                  style={{ width: `${(data.totalFeesCollected + data.pendingFees) ? (data.totalFeesCollected / (data.totalFeesCollected + data.pendingFees)) * 100 : 0}%` }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-600">Pending</span>
                <span className="font-medium text-yellow-600">₹{data.pendingFees.toLocaleString('en-IN')}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-yellow-500 h-2 rounded-full"
                  style={{ width: `${(data.totalFeesCollected + data.pendingFees) ? (data.pendingFees / (data.totalFeesCollected + data.pendingFees)) * 100 : 0}%` }}
                />
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-gray-100">
            <div className="flex justify-between">
              <span className="text-gray-600">Total Expected</span>
              <span className="font-bold text-gray-900">
                ₹{(data.totalFeesCollected + data.pendingFees).toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex justify-between mt-2">
              <span className="text-gray-600">Collection Rate</span>
              <span className="font-bold text-gray-900">
                {(data.totalFeesCollected + data.pendingFees) ? Math.round((data.totalFeesCollected / (data.totalFeesCollected + data.pendingFees)) * 100) : 0}%
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6 lg:col-span-2">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Attendance Overview</h2>
          <div className="flex items-center justify-center py-8">
            <div className="relative w-40 h-40">
              <svg className="w-full h-full transform -rotate-90">
                <circle
                  cx="80"
                  cy="80"
                  r="70"
                  stroke="#e5e7eb"
                  strokeWidth="12"
                  fill="none"
                />
                <circle
                  cx="80"
                  cy="80"
                  r="70"
                  stroke={data.attendanceRate >= 75 ? '#22c55e' : data.attendanceRate >= 50 ? '#eab308' : '#ef4444'}
                  strokeWidth="12"
                  fill="none"
                  strokeDasharray={`${data.attendanceRate * 4.4} 440`}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-bold text-gray-900">{data.attendanceRate}%</span>
                <span className="text-sm text-gray-500">Attendance</span>
              </div>
            </div>
          </div>
          <div className="text-center text-sm text-gray-600">
            {data.attendanceRate >= 75 && 'Excellent attendance rate! Keep it up.'}
            {data.attendanceRate >= 50 && data.attendanceRate < 75 && 'Good attendance rate. Room for improvement.'}
            {data.attendanceRate < 50 && 'Attendance needs attention. Consider reaching out to students.'}
          </div>
        </div>
      </div>
    </div>
  )
}
