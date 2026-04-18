'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Save, FileText, Download } from 'lucide-react'
import { calculatePercentage, calculateGrade } from '@/lib/grades'
import { downloadAllPDF } from '@/lib/pdf'
import type { Batch, Student, Exam, ExamResult, Institute } from '@/types/database'

interface StudentWithResult extends Student {
  result?: ExamResult
  marksInput: string
  remarksInput: string
}

export default function ReportCardsPage() {
  const [institute, setInstitute] = useState<Institute | null>(null)
  const [batches, setBatches] = useState<Batch[]>([])
  const [selectedBatch, setSelectedBatch] = useState<string>('')
  const [exams, setExams] = useState<Exam[]>([])
  const [selectedExam, setSelectedExam] = useState<string>('')
  const [students, setStudents] = useState<StudentWithResult[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null)
  const supabase = createClient()

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  const loadExams = useCallback(async (batchId: string) => {
    const { data } = await supabase
      .from('exams')
      .select('*')
      .eq('batch_id', batchId)
      .order('exam_date', { ascending: false })

    if (data) {
      setExams(data)
      if (data.length > 0) {
        setSelectedExam(data[0].id)
      } else {
        setSelectedExam('')
        setStudents([])
      }
    }
  }, [supabase])

  const loadStudentsAndResults = useCallback(async (batchId: string, examId: string) => {
    if (!batchId || !examId) return

    const { data: studentsData } = await supabase
      .from('students')
      .select('*')
      .eq('batch_id', batchId)
      .eq('status', 'active')
      .order('name')

    if (!studentsData) return

    const { data: resultsData } = await supabase
      .from('exam_results')
      .select('*')
      .eq('exam_id', examId)

    const studentsWithResults = studentsData.map(student => {
      const result = resultsData?.find(r => r.student_id === student.id)
      return {
        ...student,
        result,
        marksInput: result?.marks_obtained?.toString() || '',
        remarksInput: result?.remarks || '',
      }
    })

    setStudents(studentsWithResults)
  }, [supabase])

  const loadInitialData = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data: instituteData } = await supabase
      .from('institutes')
      .select('*')
      .eq('owner_id', user.id)
      .single()

    if (!instituteData) return
    setInstitute(instituteData)

    const { data: batchesData } = await supabase
      .from('batches')
      .select('*')
      .eq('institute_id', instituteData.id)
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
    if (selectedBatch) {
      loadExams(selectedBatch)
    }
  }, [selectedBatch, loadExams])

  useEffect(() => {
    if (selectedBatch && selectedExam) {
      loadStudentsAndResults(selectedBatch, selectedExam)
    }
  }, [selectedBatch, selectedExam, loadStudentsAndResults])

  const handleMarksChange = (studentId: string, value: string) => {
    // Only allow numbers
    if (value !== '' && !/^\d+$/.test(value)) return

    setStudents(prev =>
      prev.map(s =>
        s.id === studentId ? { ...s, marksInput: value } : s
      )
    )
  }

  const handleRemarksChange = (studentId: string, value: string) => {
    setStudents(prev =>
      prev.map(s =>
        s.id === studentId ? { ...s, remarksInput: value } : s
      )
    )
  }

  const getCurrentExam = () => exams.find(e => e.id === selectedExam)
  const getCurrentBatch = () => batches.find(b => b.id === selectedBatch)

  const saveAllMarks = async () => {
    if (!selectedExam) return
    setSaving(true)

    const exam = getCurrentExam()
    if (!exam) {
      showToast('Exam not found', 'error')
      setSaving(false)
      return
    }

    try {
      const upsertData = students
        .filter(s => s.marksInput !== '')
        .map(s => ({
          exam_id: selectedExam,
          student_id: s.id,
          marks_obtained: parseInt(s.marksInput),
          remarks: s.remarksInput || null,
        }))

      if (upsertData.length === 0) {
        showToast('No marks to save', 'error')
        setSaving(false)
        return
      }

      // Validate marks don't exceed total
      const invalidMarks = upsertData.filter(d => d.marks_obtained > exam.total_marks)
      if (invalidMarks.length > 0) {
        showToast(`Marks cannot exceed ${exam.total_marks}`, 'error')
        setSaving(false)
        return
      }

      const { error } = await supabase
        .from('exam_results')
        .upsert(upsertData, {
          onConflict: 'exam_id,student_id',
        })

      if (error) throw error

      await loadStudentsAndResults(selectedBatch, selectedExam)
      showToast('Marks saved successfully!', 'success')
    } catch (error) {
      console.error('Error saving marks:', error)
      showToast('Failed to save marks', 'error')
    } finally {
      setSaving(false)
    }
  }

  const generateReportCards = async () => {
    if (!selectedExam || !institute) return

    const exam = getCurrentExam()
    const batch = getCurrentBatch()
    if (!exam || !batch) {
      showToast('Please select a batch and exam', 'error')
      return
    }

    const studentsWithMarks = students.filter(s => s.result)
    if (studentsWithMarks.length === 0) {
      showToast('No marks entered yet. Save marks first.', 'error')
      return
    }

    setGenerating(true)

    try {
      // Get attendance data for students
      const { data: attendanceData } = await supabase
        .from('attendance')
        .select('student_id, status')
        .eq('batch_id', selectedBatch)

      const attendanceMap: Record<string, number> = {}
      if (attendanceData) {
        const studentAttendance: Record<string, { present: number; total: number }> = {}
        attendanceData.forEach(a => {
          if (!studentAttendance[a.student_id]) {
            studentAttendance[a.student_id] = { present: 0, total: 0 }
          }
          studentAttendance[a.student_id].total++
          if (a.status === 'present' || a.status === 'late') {
            studentAttendance[a.student_id].present++
          }
        })
        Object.entries(studentAttendance).forEach(([studentId, data]) => {
          attendanceMap[studentId] = (data.present / data.total) * 100
        })
      }

      await downloadAllPDF({
        students: studentsWithMarks,
        exam,
        results: studentsWithMarks.map(s => s.result!),
        institute,
        batch,
        attendanceData: attendanceMap,
      })

      showToast('Report cards generated!', 'success')
    } catch (error) {
      console.error('Error generating report cards:', error)
      showToast('Failed to generate report cards', 'error')
    } finally {
      setGenerating(false)
    }
  }

  const exam = getCurrentExam()

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div>
      {/* Toast */}
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg ${
            toast.type === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'
          }`}
        >
          {toast.message}
        </div>
      )}

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Report Cards</h1>
        <p className="mt-1 text-sm text-gray-600">Enter exam marks and generate report cards</p>
      </div>

      <div className="bg-white rounded-lg shadow">
        {/* Controls */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center space-x-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Batch</label>
                <select
                  value={selectedBatch}
                  onChange={(e) => setSelectedBatch(e.target.value)}
                  className="border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-[180px]"
                >
                  {batches.length === 0 ? (
                    <option value="">No batches available</option>
                  ) : (
                    batches.map((batch) => (
                      <option key={batch.id} value={batch.id}>{batch.name}</option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Exam</label>
                <select
                  value={selectedExam}
                  onChange={(e) => setSelectedExam(e.target.value)}
                  className="border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-[200px]"
                  disabled={exams.length === 0}
                >
                  {exams.length === 0 ? (
                    <option value="">No exams available</option>
                  ) : (
                    exams.map((exam) => (
                      <option key={exam.id} value={exam.id}>
                        {exam.name} ({new Date(exam.exam_date).toLocaleDateString()})
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <button
                onClick={saveAllMarks}
                disabled={saving || !selectedExam || students.length === 0}
                className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                ) : (
                  <Save className="w-4 h-4 mr-2" />
                )}
                Save All Marks
              </button>
              <button
                onClick={generateReportCards}
                disabled={generating || !selectedExam || students.length === 0}
                className="flex items-center px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {generating ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                ) : (
                  <Download className="w-4 h-4 mr-2" />
                )}
                Generate Report Cards
              </button>
            </div>
          </div>
        </div>

        {/* Exam Info */}
        {exam && (
          <div className="p-4 bg-gray-50 border-b border-gray-200">
            <div className="flex items-center space-x-6 text-sm">
              <span className="flex items-center text-gray-600">
                <FileText className="w-4 h-4 mr-2" />
                Total Marks: <strong className="ml-1">{exam.total_marks}</strong>
              </span>
              <span className="text-gray-600">
                Date: <strong>{new Date(exam.exam_date).toLocaleDateString()}</strong>
              </span>
              <span className="text-gray-600">
                Students: <strong>{students.length}</strong>
              </span>
            </div>
          </div>
        )}

        {/* Marks Table */}
        <div className="overflow-x-auto">
          {students.length === 0 ? (
            <div className="p-12 text-center text-gray-500">
              {batches.length === 0
                ? 'Create a batch first'
                : exams.length === 0
                ? 'No exams created for this batch'
                : 'No active students in this batch'}
            </div>
          ) : (
            <table className="w-full">
              <thead className="bg-gray-100">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">#</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Student Name</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">Marks Obtained</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">Total Marks</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">Percentage</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">Grade</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {students.map((student, index) => {
                  const marks = student.marksInput ? parseInt(student.marksInput) : null
                  const percentage = marks !== null && exam ? calculatePercentage(marks, exam.total_marks) : null
                  const grade = marks !== null && exam ? calculateGrade(marks, exam.total_marks) : null

                  return (
                    <tr key={student.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm text-gray-500">{index + 1}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-gray-900">{student.name}</div>
                        {student.phone && (
                          <div className="text-sm text-gray-500">{student.phone}</div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="text"
                          value={student.marksInput}
                          onChange={(e) => handleMarksChange(student.id, e.target.value)}
                          placeholder="Enter marks"
                          className={`w-24 mx-auto block text-center border rounded-md px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                            marks !== null && exam && marks > exam.total_marks
                              ? 'border-red-500 bg-red-50'
                              : 'border-gray-300'
                          }`}
                        />
                      </td>
                      <td className="px-4 py-3 text-center text-sm text-gray-600">
                        {exam?.total_marks || '-'}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {percentage !== null ? (
                          <span className={`text-sm font-medium ${
                            percentage >= 40 ? 'text-green-600' : 'text-red-600'
                          }`}>
                            {percentage.toFixed(1)}%
                          </span>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {grade !== null ? (
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-sm font-semibold ${
                            grade === 'A+' || grade === 'A' ? 'bg-green-100 text-green-800' :
                            grade === 'B+' || grade === 'B' ? 'bg-blue-100 text-blue-800' :
                            grade === 'C' ? 'bg-yellow-100 text-yellow-800' :
                            grade === 'D' ? 'bg-orange-100 text-orange-800' :
                            'bg-red-100 text-red-800'
                          }`}>
                            {grade}
                          </span>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="text"
                          value={student.remarksInput}
                          onChange={(e) => handleRemarksChange(student.id, e.target.value)}
                          placeholder="Add remarks"
                          className="w-full border border-gray-300 rounded-md px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                        />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}
