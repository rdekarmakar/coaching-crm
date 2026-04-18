import { pdf } from '@react-pdf/renderer'
import JSZip from 'jszip'
import { ReportCardPDF, type ReportCardData } from '@/components/report-card/ReportCardPDF'
import { calculatePercentage, calculateGrade, isPassedFromPercentage } from '@/lib/grades'
import type { Student, Exam, ExamResult, Institute, Batch } from '@/types/database'

interface ExamResultWithExam extends ExamResult {
  exam?: Exam
}

interface GeneratePDFParams {
  student: Student
  exam: Exam
  result: ExamResult
  institute: Institute
  batch: Batch
  attendancePercentage?: number
}

function getAcademicYear(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth()
  // Academic year typically starts in April/June in India
  if (month >= 3) {
    return `${year}-${year + 1}`
  }
  return `${year - 1}-${year}`
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

export function buildReportCardData(params: GeneratePDFParams): ReportCardData {
  const { student, exam, result, institute, batch, attendancePercentage = 0 } = params

  const percentage = calculatePercentage(result.marks_obtained, exam.total_marks)
  const grade = calculateGrade(result.marks_obtained, exam.total_marks)

  return {
    instituteName: institute.name,
    logoUrl: institute.logo_url,
    academicYear: getAcademicYear(),
    studentName: student.name,
    batchName: batch.name,
    examName: exam.name,
    examDate: formatDate(exam.exam_date),
    attendancePercentage,
    subjects: [
      {
        name: batch.subject || exam.name,
        maxMarks: exam.total_marks,
        marksObtained: result.marks_obtained,
        percentage,
        grade,
      },
    ],
    totalMarks: exam.total_marks,
    totalObtained: result.marks_obtained,
    overallPercentage: percentage,
    overallGrade: grade,
    passed: isPassedFromPercentage(percentage),
    remarks: result.remarks,
  }
}

export function buildReportCardDataMultiSubject(params: {
  student: Student
  results: ExamResultWithExam[]
  institute: Institute
  batch: Batch
  attendancePercentage?: number
}): ReportCardData {
  const { student, results, institute, batch, attendancePercentage = 0 } = params

  const subjects = results.map((result) => {
    const exam = result.exam
    if (!exam) {
      return {
        name: 'Unknown',
        maxMarks: 0,
        marksObtained: result.marks_obtained,
        percentage: 0,
        grade: 'F' as const,
      }
    }
    const percentage = calculatePercentage(result.marks_obtained, exam.total_marks)
    return {
      name: exam.name,
      maxMarks: exam.total_marks,
      marksObtained: result.marks_obtained,
      percentage,
      grade: calculateGrade(result.marks_obtained, exam.total_marks),
    }
  })

  const totalMarks = subjects.reduce((sum, s) => sum + s.maxMarks, 0)
  const totalObtained = subjects.reduce((sum, s) => sum + s.marksObtained, 0)
  const overallPercentage = totalMarks > 0 ? calculatePercentage(totalObtained, totalMarks) : 0

  // Get remarks from the first result that has one
  const remarks = results.find((r) => r.remarks)?.remarks || null

  return {
    instituteName: institute.name,
    logoUrl: institute.logo_url,
    academicYear: getAcademicYear(),
    studentName: student.name,
    batchName: batch.name,
    examName: results[0]?.exam?.name || 'Examination',
    examDate: results[0]?.exam ? formatDate(results[0].exam.exam_date) : '',
    attendancePercentage,
    subjects,
    totalMarks,
    totalObtained,
    overallPercentage,
    overallGrade: calculateGrade(totalObtained, totalMarks),
    passed: isPassedFromPercentage(overallPercentage),
    remarks,
  }
}

export async function generatePDFBlob(data: ReportCardData): Promise<Blob> {
  const doc = ReportCardPDF({ data })
  const blob = await pdf(doc).toBlob()
  return blob
}

export async function downloadPDF(params: GeneratePDFParams): Promise<void> {
  const data = buildReportCardData(params)
  const blob = await generatePDFBlob(data)

  // Create download link
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `Report_Card_${params.student.name.replace(/\s+/g, '_')}_${params.exam.name.replace(/\s+/g, '_')}.pdf`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export async function downloadAllPDF(params: {
  students: Student[]
  exam: Exam
  results: ExamResult[]
  institute: Institute
  batch: Batch
  attendanceData?: Record<string, number>
}): Promise<void> {
  const { students, exam, results, institute, batch, attendanceData = {} } = params

  const zip = new JSZip()
  const folder = zip.folder(`Report_Cards_${exam.name.replace(/\s+/g, '_')}`)

  if (!folder) {
    throw new Error('Failed to create zip folder')
  }

  // Generate PDFs for each student
  for (const student of students) {
    const result = results.find((r) => r.student_id === student.id)
    if (!result) continue

    const data = buildReportCardData({
      student,
      exam,
      result,
      institute,
      batch,
      attendancePercentage: attendanceData[student.id] || 0,
    })

    const blob = await generatePDFBlob(data)
    const arrayBuffer = await blob.arrayBuffer()
    const fileName = `${student.name.replace(/\s+/g, '_')}_Report_Card.pdf`
    folder.file(fileName, arrayBuffer)
  }

  // Generate zip and download
  const zipBlob = await zip.generateAsync({ type: 'blob' })
  const url = URL.createObjectURL(zipBlob)
  const link = document.createElement('a')
  link.href = url
  link.download = `Report_Cards_${exam.name.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.zip`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
