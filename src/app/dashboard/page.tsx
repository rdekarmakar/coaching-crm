import { createClient } from '@/lib/supabase/server'
import { Users, Layers, IndianRupee, Calendar } from 'lucide-react'

export default async function DashboardPage() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()

  // Get institute
  const { data: institute } = await supabase
    .from('institutes')
    .select('id')
    .eq('owner_id', user!.id)
    .single()

  // Get counts
  const [studentsResult, batchesResult, feesResult, attendanceResult] = await Promise.all([
    supabase
      .from('students')
      .select('id', { count: 'exact', head: true })
      .eq('institute_id', institute!.id)
      .eq('status', 'active'),
    supabase
      .from('batches')
      .select('id', { count: 'exact', head: true })
      .eq('institute_id', institute!.id)
      .eq('is_active', true),
    supabase
      .from('fees')
      .select('amount')
      .eq('institute_id', institute!.id)
      .eq('status', 'pending'),
    supabase
      .from('attendance')
      .select('id', { count: 'exact', head: true })
      .eq('institute_id', institute!.id)
      .eq('date', new Date().toISOString().split('T')[0]),
  ])

  const activeStudents = studentsResult.count || 0
  const activeBatches = batchesResult.count || 0
  const pendingFees = feesResult.data?.reduce((sum, fee) => sum + Number(fee.amount), 0) || 0
  const todayAttendance = attendanceResult.count || 0

  const stats = [
    {
      name: 'Active Students',
      value: activeStudents,
      icon: Users,
      color: 'bg-blue-500',
      href: '/dashboard/students',
    },
    {
      name: 'Active Batches',
      value: activeBatches,
      icon: Layers,
      color: 'bg-green-500',
      href: '/dashboard/batches',
    },
    {
      name: 'Pending Fees',
      value: `₹${pendingFees.toLocaleString('en-IN')}`,
      icon: IndianRupee,
      color: 'bg-yellow-500',
      href: '/dashboard/fees',
    },
    {
      name: "Today's Attendance",
      value: todayAttendance,
      icon: Calendar,
      color: 'bg-purple-500',
      href: '/dashboard/attendance',
    },
  ]

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-1 text-sm text-gray-600">
          Welcome back! Here&apos;s an overview of your institute.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <a
            key={stat.name}
            href={stat.href}
            className="bg-white overflow-hidden rounded-lg shadow hover:shadow-md transition-shadow"
          >
            <div className="p-5">
              <div className="flex items-center">
                <div className={`flex-shrink-0 ${stat.color} rounded-md p-3`}>
                  <stat.icon className="h-6 w-6 text-white" />
                </div>
                <div className="ml-5">
                  <p className="text-sm font-medium text-gray-500 truncate">
                    {stat.name}
                  </p>
                  <p className="mt-1 text-xl font-semibold text-gray-900">
                    {stat.value}
                  </p>
                </div>
              </div>
            </div>
          </a>
        ))}
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Quick Actions</h2>
          <div className="space-y-3">
            <a
              href="/dashboard/students?action=add"
              className="block w-full px-4 py-3 bg-blue-50 text-blue-700 rounded-md hover:bg-blue-100 transition-colors"
            >
              + Add New Student
            </a>
            <a
              href="/dashboard/batches?action=add"
              className="block w-full px-4 py-3 bg-green-50 text-green-700 rounded-md hover:bg-green-100 transition-colors"
            >
              + Create New Batch
            </a>
            <a
              href="/dashboard/attendance"
              className="block w-full px-4 py-3 bg-purple-50 text-purple-700 rounded-md hover:bg-purple-100 transition-colors"
            >
              Mark Today&apos;s Attendance
            </a>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Getting Started</h2>
          <div className="space-y-4 text-sm text-gray-600">
            <div className="flex items-start">
              <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-medium">1</span>
              <p className="ml-3">Create batches for different courses or classes</p>
            </div>
            <div className="flex items-start">
              <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-medium">2</span>
              <p className="ml-3">Add students and assign them to batches</p>
            </div>
            <div className="flex items-start">
              <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-medium">3</span>
              <p className="ml-3">Track attendance and manage fees</p>
            </div>
            <div className="flex items-start">
              <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-medium">4</span>
              <p className="ml-3">Generate reports to track progress</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
