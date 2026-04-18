'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import {
  Plus, Search, X, Check, Clock, AlertTriangle,
  CreditCard, Link2, Copy, Send, IndianRupee,
  Users, TrendingUp, TrendingDown, ExternalLink
} from 'lucide-react'
import type { Fee, Student, Batch } from '@/types/database'

interface FeeWithRelations extends Fee {
  students: { name: string; email: string | null; phone: string | null } | null
  batches: { name: string } | null
}

interface StudentWithFees extends Student {
  totalDue: number
  totalPaid: number
  pendingFees: FeeWithRelations[]
}

type TabType = 'all' | 'unpaid' | 'paid'

export default function FeesPage() {
  const [fees, setFees] = useState<FeeWithRelations[]>([])
  const [students, setStudents] = useState<Student[]>([])
  const [batches, setBatches] = useState<Batch[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [activeTab, setActiveTab] = useState<TabType>('all')
  const [showModal, setShowModal] = useState(false)
  const [instituteId, setInstituteId] = useState<string | null>(null)
  const [generatingLink, setGeneratingLink] = useState<string | null>(null)
  const [copiedLink, setCopiedLink] = useState<string | null>(null)
  const [paymentLinks, setPaymentLinks] = useState<Record<string, string>>({})
  const [formData, setFormData] = useState({
    student_id: '',
    batch_id: '',
    amount: '',
    due_date: '',
    notes: '',
  })
  const supabase = createClient()

  const loadData = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data: institute } = await supabase
      .from('institutes')
      .select('id')
      .eq('owner_id', user.id)
      .single()

    if (!institute) return
    setInstituteId(institute.id)

    const [feesRes, studentsRes, batchesRes] = await Promise.all([
      supabase
        .from('fees')
        .select('*, students(name, email, phone), batches(name)')
        .eq('institute_id', institute.id)
        .order('due_date', { ascending: false }),
      supabase
        .from('students')
        .select('*')
        .eq('institute_id', institute.id)
        .eq('status', 'active')
        .order('name'),
      supabase
        .from('batches')
        .select('*')
        .eq('institute_id', institute.id)
        .eq('is_active', true),
    ])

    if (feesRes.data) setFees(feesRes.data)
    if (studentsRes.data) setStudents(studentsRes.data)
    if (batchesRes.data) setBatches(batchesRes.data)
    setLoading(false)
  }, [supabase])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!instituteId) return

    await supabase.from('fees').insert({
      institute_id: instituteId,
      student_id: formData.student_id,
      batch_id: formData.batch_id || null,
      amount: parseFloat(formData.amount),
      due_date: formData.due_date,
      notes: formData.notes || null,
      status: 'pending',
    })

    setShowModal(false)
    setFormData({ student_id: '', batch_id: '', amount: '', due_date: '', notes: '' })
    loadData()
  }

  const markAsPaid = async (feeId: string) => {
    await supabase
      .from('fees')
      .update({
        status: 'paid',
        paid_date: new Date().toISOString().split('T')[0],
        payment_method: 'cash',
      })
      .eq('id', feeId)
    loadData()
  }

  const generatePaymentLink = async (feeId: string) => {
    setGeneratingLink(feeId)
    try {
      const response = await fetch('/api/razorpay/create-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feeId }),
      })

      const data = await response.json()

      if (data.success && data.paymentLink) {
        setPaymentLinks(prev => ({ ...prev, [feeId]: data.paymentLink }))
      } else {
        alert('Failed to generate payment link. Please check your Razorpay configuration.')
      }
    } catch (error) {
      console.error('Error generating payment link:', error)
      alert('Failed to generate payment link')
    } finally {
      setGeneratingLink(null)
    }
  }

  const copyToClipboard = async (text: string, feeId: string) => {
    await navigator.clipboard.writeText(text)
    setCopiedLink(feeId)
    setTimeout(() => setCopiedLink(null), 2000)
  }

  const sendPaymentReminder = async (fee: FeeWithRelations) => {
    const studentPhone = fee.students?.phone
    if (!studentPhone) {
      alert('Student phone number not available')
      return
    }

    const link = paymentLinks[fee.id]
    const message = encodeURIComponent(
      `Hi ${fee.students?.name},\n\nThis is a reminder for your pending fee payment of ₹${Number(fee.amount).toLocaleString('en-IN')}.\n\nDue Date: ${new Date(fee.due_date).toLocaleDateString('en-IN')}\n\n${link ? `Pay online: ${link}` : ''}\n\nThank you!`
    )

    window.open(`https://wa.me/91${studentPhone.replace(/\D/g, '')}?text=${message}`, '_blank')
  }

  // Calculate student-wise fee summary
  const getStudentFeeSummary = (): StudentWithFees[] => {
    const studentMap = new Map<string, StudentWithFees>()

    fees.forEach(fee => {
      if (!fee.student_id) return

      if (!studentMap.has(fee.student_id)) {
        const student = students.find(s => s.id === fee.student_id)
        if (student) {
          studentMap.set(fee.student_id, {
            ...student,
            totalDue: 0,
            totalPaid: 0,
            pendingFees: [],
          })
        }
      }

      const studentSummary = studentMap.get(fee.student_id)
      if (studentSummary) {
        if (fee.status === 'paid') {
          studentSummary.totalPaid += Number(fee.amount)
        } else {
          studentSummary.totalDue += Number(fee.amount)
          studentSummary.pendingFees.push(fee)
        }
      }
    })

    return Array.from(studentMap.values())
  }

  const filteredFees = fees.filter(fee => {
    const matchesSearch = fee.students?.name.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = statusFilter === 'all' || fee.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const paidFees = fees.filter(f => f.status === 'paid')
  const unpaidFees = fees.filter(f => f.status !== 'paid')
  const studentSummaries = getStudentFeeSummary()
  const unpaidStudents = studentSummaries.filter(s => s.totalDue > 0)
  const paidStudents = studentSummaries.filter(s => s.totalPaid > 0 && s.totalDue === 0)

  const statusColors: Record<string, string> = {
    pending: 'bg-yellow-100 text-yellow-800',
    paid: 'bg-green-100 text-green-800',
    overdue: 'bg-red-100 text-red-800',
    partial: 'bg-blue-100 text-blue-800',
  }

  const statusIcons: Record<string, React.ReactNode> = {
    pending: <Clock className="w-4 h-4" />,
    paid: <Check className="w-4 h-4" />,
    overdue: <AlertTriangle className="w-4 h-4" />,
    partial: <Clock className="w-4 h-4" />,
  }

  const totalPending = fees
    .filter(f => f.status === 'pending' || f.status === 'overdue')
    .reduce((sum, f) => sum + Number(f.amount), 0)

  const totalCollected = fees
    .filter(f => f.status === 'paid')
    .reduce((sum, f) => sum + Number(f.amount), 0)

  const overdueCount = fees.filter(f =>
    f.status !== 'paid' && new Date(f.due_date) < new Date()
  ).length

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Fee Dashboard</h1>
          <p className="mt-1 text-sm text-gray-600">Track payments and send Razorpay links</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="mt-4 sm:mt-0 inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Fee
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Pending</p>
              <p className="text-2xl font-bold text-yellow-600">
                ₹{totalPending.toLocaleString('en-IN')}
              </p>
            </div>
            <div className="p-3 bg-yellow-100 rounded-full">
              <TrendingDown className="w-6 h-6 text-yellow-600" />
            </div>
          </div>
          <p className="mt-2 text-xs text-gray-500">{unpaidFees.length} pending fees</p>
        </div>

        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Collected</p>
              <p className="text-2xl font-bold text-green-600">
                ₹{totalCollected.toLocaleString('en-IN')}
              </p>
            </div>
            <div className="p-3 bg-green-100 rounded-full">
              <TrendingUp className="w-6 h-6 text-green-600" />
            </div>
          </div>
          <p className="mt-2 text-xs text-gray-500">{paidFees.length} payments received</p>
        </div>

        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Unpaid Students</p>
              <p className="text-2xl font-bold text-red-600">{unpaidStudents.length}</p>
            </div>
            <div className="p-3 bg-red-100 rounded-full">
              <Users className="w-6 h-6 text-red-600" />
            </div>
          </div>
          <p className="mt-2 text-xs text-gray-500">{overdueCount} overdue</p>
        </div>

        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Collection Rate</p>
              <p className="text-2xl font-bold text-blue-600">
                {totalCollected + totalPending > 0
                  ? Math.round((totalCollected / (totalCollected + totalPending)) * 100)
                  : 0}%
              </p>
            </div>
            <div className="p-3 bg-blue-100 rounded-full">
              <IndianRupee className="w-6 h-6 text-blue-600" />
            </div>
          </div>
          <p className="mt-2 text-xs text-gray-500">of total fees</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow mb-6">
        <div className="border-b border-gray-200">
          <nav className="flex -mb-px">
            <button
              onClick={() => setActiveTab('all')}
              className={`px-6 py-3 text-sm font-medium border-b-2 ${
                activeTab === 'all'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              All Fees ({fees.length})
            </button>
            <button
              onClick={() => setActiveTab('unpaid')}
              className={`px-6 py-3 text-sm font-medium border-b-2 ${
                activeTab === 'unpaid'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Unpaid Students ({unpaidStudents.length})
            </button>
            <button
              onClick={() => setActiveTab('paid')}
              className={`px-6 py-3 text-sm font-medium border-b-2 ${
                activeTab === 'paid'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Paid Students ({paidStudents.length})
            </button>
          </nav>
        </div>

        {/* All Fees Tab */}
        {activeTab === 'all' && (
          <>
            <div className="p-4 border-b border-gray-200">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search by student name..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="paid">Paid</option>
                  <option value="overdue">Overdue</option>
                  <option value="partial">Partial</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Batch</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Due Date</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredFees.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                        No fee records found
                      </td>
                    </tr>
                  ) : (
                    filteredFees.map((fee) => (
                      <tr key={fee.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="font-medium text-gray-900">{fee.students?.name}</div>
                          <div className="text-sm text-gray-500">{fee.students?.phone || '-'}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="text-sm text-gray-600">{fee.batches?.name || '-'}</span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="text-sm font-medium text-gray-900">
                            ₹{Number(fee.amount).toLocaleString('en-IN')}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`text-sm ${
                            new Date(fee.due_date) < new Date() && fee.status !== 'paid'
                              ? 'text-red-600 font-medium'
                              : 'text-gray-600'
                          }`}>
                            {new Date(fee.due_date).toLocaleDateString('en-IN')}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2 py-1 text-xs font-medium rounded-full ${statusColors[fee.status]}`}>
                            {statusIcons[fee.status]}
                            <span className="ml-1">{fee.status}</span>
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right">
                          {fee.status !== 'paid' ? (
                            <div className="flex items-center justify-end gap-2">
                              {paymentLinks[fee.id] ? (
                                <>
                                  <button
                                    onClick={() => copyToClipboard(paymentLinks[fee.id], fee.id)}
                                    className="inline-flex items-center px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
                                    title="Copy link"
                                  >
                                    {copiedLink === fee.id ? (
                                      <Check className="w-3 h-3 text-green-600" />
                                    ) : (
                                      <Copy className="w-3 h-3" />
                                    )}
                                  </button>
                                  <a
                                    href={paymentLinks[fee.id]}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                                    title="Open link"
                                  >
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                  <button
                                    onClick={() => sendPaymentReminder(fee)}
                                    className="inline-flex items-center px-2 py-1 text-xs bg-green-100 text-green-700 rounded hover:bg-green-200"
                                    title="Send WhatsApp"
                                  >
                                    <Send className="w-3 h-3" />
                                  </button>
                                </>
                              ) : (
                                <button
                                  onClick={() => generatePaymentLink(fee.id)}
                                  disabled={generatingLink === fee.id}
                                  className="inline-flex items-center px-3 py-1 text-xs bg-purple-600 text-white rounded hover:bg-purple-700 disabled:opacity-50"
                                >
                                  {generatingLink === fee.id ? (
                                    <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-1" />
                                  ) : (
                                    <Link2 className="w-3 h-3 mr-1" />
                                  )}
                                  Generate Link
                                </button>
                              )}
                              <button
                                onClick={() => markAsPaid(fee.id)}
                                className="inline-flex items-center px-3 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700"
                              >
                                <CreditCard className="w-3 h-3 mr-1" />
                                Cash
                              </button>
                            </div>
                          ) : (
                            <span className="text-sm text-gray-500">
                              {fee.payment_method === 'razorpay' ? '💳 Online' : '💵 Cash'} - {fee.paid_date && new Date(fee.paid_date).toLocaleDateString('en-IN')}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Unpaid Students Tab */}
        {activeTab === 'unpaid' && (
          <div className="p-4">
            {unpaidStudents.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                No unpaid students! All fees are cleared.
              </div>
            ) : (
              <div className="space-y-4">
                {unpaidStudents.map((student) => (
                  <div key={student.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h3 className="font-medium text-gray-900">{student.name}</h3>
                        <p className="text-sm text-gray-500">{student.phone || student.email || '-'}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-red-600">
                          ₹{student.totalDue.toLocaleString('en-IN')} due
                        </p>
                        <p className="text-sm text-gray-500">
                          {student.pendingFees.length} pending fee{student.pendingFees.length > 1 ? 's' : ''}
                        </p>
                      </div>
                    </div>
                    <div className="border-t pt-3 space-y-2">
                      {student.pendingFees.map((fee) => (
                        <div key={fee.id} className="flex items-center justify-between bg-gray-50 p-2 rounded">
                          <div className="flex items-center gap-4">
                            <span className="text-sm font-medium">₹{Number(fee.amount).toLocaleString('en-IN')}</span>
                            <span className="text-sm text-gray-500">Due: {new Date(fee.due_date).toLocaleDateString('en-IN')}</span>
                            {fee.batches?.name && (
                              <span className="text-xs bg-gray-200 px-2 py-0.5 rounded">{fee.batches.name}</span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            {paymentLinks[fee.id] ? (
                              <>
                                <button
                                  onClick={() => copyToClipboard(paymentLinks[fee.id], fee.id)}
                                  className="inline-flex items-center px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
                                >
                                  {copiedLink === fee.id ? <Check className="w-3 h-3 text-green-600" /> : <Copy className="w-3 h-3" />}
                                </button>
                                <button
                                  onClick={() => sendPaymentReminder(fee)}
                                  className="inline-flex items-center px-2 py-1 text-xs bg-green-100 text-green-700 rounded hover:bg-green-200"
                                >
                                  <Send className="w-3 h-3 mr-1" />
                                  WhatsApp
                                </button>
                              </>
                            ) : (
                              <button
                                onClick={() => generatePaymentLink(fee.id)}
                                disabled={generatingLink === fee.id}
                                className="inline-flex items-center px-2 py-1 text-xs bg-purple-600 text-white rounded hover:bg-purple-700 disabled:opacity-50"
                              >
                                {generatingLink === fee.id ? (
                                  <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-1" />
                                ) : (
                                  <Link2 className="w-3 h-3 mr-1" />
                                )}
                                Pay Link
                              </button>
                            )}
                            <button
                              onClick={() => markAsPaid(fee.id)}
                              className="inline-flex items-center px-2 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700"
                            >
                              <Check className="w-3 h-3 mr-1" />
                              Paid
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Paid Students Tab */}
        {activeTab === 'paid' && (
          <div className="p-4">
            {paidStudents.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                No fully paid students yet.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {paidStudents.map((student) => (
                  <div key={student.id} className="border border-green-200 bg-green-50 rounded-lg p-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-green-100 rounded-full">
                        <Check className="w-5 h-5 text-green-600" />
                      </div>
                      <div>
                        <h3 className="font-medium text-gray-900">{student.name}</h3>
                        <p className="text-sm text-green-600 font-medium">
                          ₹{student.totalPaid.toLocaleString('en-IN')} paid
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Add Fee Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75" onClick={() => setShowModal(false)} />
            <div className="relative bg-white rounded-lg max-w-md w-full p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-medium text-gray-900">Add New Fee</h2>
                <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-500">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Student *</label>
                  <select
                    required
                    value={formData.student_id}
                    onChange={(e) => setFormData({ ...formData, student_id: e.target.value })}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select a student</option>
                    {students.map((student) => (
                      <option key={student.id} value={student.id}>{student.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Batch</label>
                  <select
                    value={formData.batch_id}
                    onChange={(e) => setFormData({ ...formData, batch_id: e.target.value })}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select a batch</option>
                    {batches.map((batch) => (
                      <option key={batch.id} value={batch.id}>{batch.name}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Amount (₹) *</label>
                    <input
                      type="number"
                      required
                      value={formData.amount}
                      onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                      className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="5000"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Due Date *</label>
                    <input
                      type="date"
                      required
                      value={formData.due_date}
                      onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                      className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Notes</label>
                  <textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    rows={2}
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Any additional notes..."
                  />
                </div>

                <div className="flex justify-end space-x-3 mt-6">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                  >
                    Add Fee
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
