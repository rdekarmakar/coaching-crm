'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { ChevronLeft, ChevronRight, Check, X as XIcon, Clock, AlertCircle, MessageSquare } from 'lucide-react'
import type { Batch, Student, Attendance } from '@/types/database'

type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused'

interface StudentAttendance extends Student {
  attendance?: Attendance
}

export default function AttendancePage() {
  const [batches, setBatches] = useState<Batch[]>([])
  const [selectedBatch, setSelectedBatch] = useState<string>('')
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [students, setStudents] = useState<StudentAttendance[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [sendingNotification, setSendingNotification] = useState<string | null>(null)
  const [instituteId, setInstituteId] = useState<string | null>(null)
  const supabase = createClient()

  const loadAttendance = useCallback(async (batchId: string, date: string) => {
    if (!batchId) return

    const { data: studentsData } = await supabase
      .from('students')
      .select('*')
      .eq('batch_id', batchId)
      .eq('status', 'active')
      .order('name')

    if (!studentsData) return

    const { data: attendanceData } = await supabase
      .from('attendance')
      .select('*')
      .eq('batch_id', batchId)
      .eq('date', date)

    const studentsWithAttendance = studentsData.map(student => ({
      ...student,
      attendance: attendanceData?.find(a => a.student_id === student.id)
    }))

    setStudents(studentsWithAttendance)
  }, [supabase])

  const loadInitialData = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data: institute } = await supabase
      .from('institutes')
      .select('id')
      .eq('owner_id', user.id)
      .single()

    if (!institute) return
    setInstituteId(institute.id)

    const { data: batchesData } = await supabase
      .from('batches')
      .select('*')
      .eq('institute_id', institute.id)
      .eq('is_active', true)
      .order('name')

    if (batchesData) {
      setBatches(batchesData)
      if (batchesData.length > 0) {
        setSelectedBatch(batchesData[0].id)
      }
    }
    setLoading(false)
  }, [supabase])

  useEffect(() => {
    loadInitialData()
  }, [loadInitialData])

  useEffect(() => {
    if (selectedBatch && selectedDate) {
      loadAttendance(selectedBatch, selectedDate)
    }
  }, [selectedBatch, selectedDate, loadAttendance])

  const sendAbsenceNotification = async (studentId: string) => {
    setSendingNotification(studentId)
    try {
      const response = await fetch('/api/notifications/absence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId,
          batchId: selectedBatch,
          date: selectedDate,
        }),
      })

      const data = await response.json()

      if (data.sent) {
        alert('Absence notification sent to parent!')
      } else if (data.error === 'Parent phone number not available') {
        alert('Parent phone number not available for this student')
      } else {
        alert('Failed to send notification. Check Interakt API key.')
      }
    } catch (error) {
      console.error('Error sending notification:', error)
      alert('Failed to send notification')
    } finally {
      setSendingNotification(null)
    }
  }

  const markAttendance = async (studentId: string, status: AttendanceStatus, autoNotify = true) => {
    if (!instituteId || !selectedBatch) return
    setSaving(true)

    const existingAttendance = students.find(s => s.id === studentId)?.attendance
    const wasAlreadyAbsent = existingAttendance?.status === 'absent'

    if (existingAttendance) {
      await supabase
        .from('attendance')
        .update({ status })
        .eq('id', existingAttendance.id)
    } else {
      await supabase.from('attendance').insert({
        institute_id: instituteId,
        student_id: studentId,
        batch_id: selectedBatch,
        date: selectedDate,
        status,
      })
    }

    await loadAttendance(selectedBatch, selectedDate)
    setSaving(false)

    // Auto-send notification when marking absent (only if not already absent)
    if (status === 'absent' && !wasAlreadyAbsent && autoNotify) {
      const student = students.find(s => s.id === studentId)
      if (student?.parent_phone) {
        sendAbsenceNotification(studentId)
      }
    }
  }

  const markAllPresent = async () => {
    if (!instituteId || !selectedBatch) return
    setSaving(true)

    const unmarkedStudents = students.filter(s => !s.attendance)

    if (unmarkedStudents.length > 0) {
      await supabase.from('attendance').insert(
        unmarkedStudents.map(student => ({
          institute_id: instituteId,
          student_id: student.id,
          batch_id: selectedBatch,
          date: selectedDate,
          status: 'present' as AttendanceStatus,
        }))
      )
    }

    await loadAttendance(selectedBatch, selectedDate)
    setSaving(false)
  }

  const changeDate = (days: number) => {
    const date = new Date(selectedDate)
    date.setDate(date.getDate() + days)
    setSelectedDate(date.toISOString().split('T')[0])
  }

  const getStatusIcon = (status?: AttendanceStatus) => {
    switch (status) {
      case 'present':
        return <Check className="w-5 h-5 text-green-600" />
      case 'absent':
        return <XIcon className="w-5 h-5 text-red-600" />
      case 'late':
        return <Clock className="w-5 h-5 text-yellow-600" />
      case 'excused':
        return <AlertCircle className="w-5 h-5 text-blue-600" />
      default:
        return null
    }
  }

  const presentCount = students.filter(s => s.attendance?.status === 'present').length
  const absentCount = students.filter(s => s.attendance?.status === 'absent').length
  const totalMarked = students.filter(s => s.attendance).length

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Attendance</h1>
        <p className="mt-1 text-sm text-gray-600">Mark daily attendance for your batches</p>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="p-4 border-b border-gray-200">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center space-x-4">
              <select
                value={selectedBatch}
                onChange={(e) => setSelectedBatch(e.target.value)}
                className="border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {batches.length === 0 ? (
                  <option value="">No batches available</option>
                ) : (
                  batches.map((batch) => (
                    <option key={batch.id} value={batch.id}>{batch.name}</option>
                  ))
                )}
              </select>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => changeDate(-1)}
                  className="p-2 hover:bg-gray-100 rounded"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  onClick={() => changeDate(1)}
                  className="p-2 hover:bg-gray-100 rounded"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>

            <button
              onClick={markAllPresent}
              disabled={saving || students.length === 0}
              className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50"
            >
              Mark All Present
            </button>
          </div>
        </div>

        {students.length > 0 && (
          <div className="p-4 bg-gray-50 border-b border-gray-200">
            <div className="flex items-center space-x-6 text-sm">
              <span className="text-gray-600">
                Total: <strong>{students.length}</strong>
              </span>
              <span className="text-green-600">
                Present: <strong>{presentCount}</strong>
              </span>
              <span className="text-red-600">
                Absent: <strong>{absentCount}</strong>
              </span>
              <span className="text-gray-600">
                Marked: <strong>{totalMarked}</strong> / {students.length}
              </span>
            </div>
          </div>
        )}

        <div className="divide-y divide-gray-200">
          {students.length === 0 ? (
            <div className="p-12 text-center text-gray-500">
              {batches.length === 0
                ? 'Create a batch first to mark attendance'
                : 'No active students in this batch'}
            </div>
          ) : (
            students.map((student) => (
              <div
                key={student.id}
                className="p-4 flex items-center justify-between hover:bg-gray-50"
              >
                <div className="flex items-center">
                  <div className="w-8 h-8 flex items-center justify-center mr-3">
                    {getStatusIcon(student.attendance?.status)}
                  </div>
                  <div>
                    <div className="font-medium text-gray-900">{student.name}</div>
                    {student.phone && (
                      <div className="text-sm text-gray-500">{student.phone}</div>
                    )}
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => markAttendance(student.id, 'present')}
                    disabled={saving}
                    className={`p-2 rounded ${
                      student.attendance?.status === 'present'
                        ? 'bg-green-100 text-green-700'
                        : 'hover:bg-green-50 text-gray-400 hover:text-green-600'
                    }`}
                    title="Present"
                  >
                    <Check className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => markAttendance(student.id, 'absent')}
                    disabled={saving}
                    className={`p-2 rounded ${
                      student.attendance?.status === 'absent'
                        ? 'bg-red-100 text-red-700'
                        : 'hover:bg-red-50 text-gray-400 hover:text-red-600'
                    }`}
                    title="Absent (auto-sends SMS to parent)"
                  >
                    <XIcon className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => markAttendance(student.id, 'late')}
                    disabled={saving}
                    className={`p-2 rounded ${
                      student.attendance?.status === 'late'
                        ? 'bg-yellow-100 text-yellow-700'
                        : 'hover:bg-yellow-50 text-gray-400 hover:text-yellow-600'
                    }`}
                    title="Late"
                  >
                    <Clock className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => markAttendance(student.id, 'excused')}
                    disabled={saving}
                    className={`p-2 rounded ${
                      student.attendance?.status === 'excused'
                        ? 'bg-blue-100 text-blue-700'
                        : 'hover:bg-blue-50 text-gray-400 hover:text-blue-600'
                    }`}
                    title="Excused"
                  >
                    <AlertCircle className="w-5 h-5" />
                  </button>
                  {student.attendance?.status === 'absent' && student.parent_phone && (
                    <button
                      onClick={() => sendAbsenceNotification(student.id)}
                      disabled={sendingNotification === student.id}
                      className="p-2 rounded hover:bg-purple-50 text-purple-600"
                      title="Resend absence notification"
                    >
                      {sendingNotification === student.id ? (
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-purple-600" />
                      ) : (
                        <MessageSquare className="w-5 h-5" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
