'use client'

import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
} from '@react-pdf/renderer'
import type { Grade } from '@/lib/grades'

// Register fonts for better typography
Font.register({
  family: 'Helvetica',
  fonts: [
    { src: 'Helvetica' },
    { src: 'Helvetica-Bold', fontWeight: 'bold' },
  ],
})

const primaryColor = '#4F46E5'
const lightPurple = '#EEF2FF'
const darkGray = '#374151'
const mediumGray = '#6B7280'
const lightGray = '#F3F4F6'
const borderColor = '#E5E7EB'

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontSize: 11,
    fontFamily: 'Helvetica',
    color: darkGray,
  },
  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 15,
    borderBottomWidth: 2,
    borderBottomColor: primaryColor,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoPlaceholder: {
    width: 50,
    height: 50,
    backgroundColor: lightPurple,
    borderRadius: 8,
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: primaryColor,
  },
  instituteName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: primaryColor,
  },
  headerRight: {
    alignItems: 'flex-end',
  },
  reportTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: primaryColor,
    marginBottom: 4,
  },
  academicYear: {
    fontSize: 10,
    color: mediumGray,
  },
  // Student Info Section
  infoSection: {
    backgroundColor: lightPurple,
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  infoRowLast: {
    flexDirection: 'row',
    marginBottom: 0,
  },
  infoItem: {
    flex: 1,
    flexDirection: 'row',
  },
  infoLabel: {
    fontWeight: 'bold',
    color: darkGray,
    marginRight: 5,
  },
  infoValue: {
    color: mediumGray,
  },
  // Marks Table
  tableSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: primaryColor,
    marginBottom: 10,
    paddingBottom: 5,
    borderBottomWidth: 1,
    borderBottomColor: borderColor,
  },
  table: {
    borderWidth: 1,
    borderColor: borderColor,
    borderRadius: 4,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: primaryColor,
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  tableHeaderCell: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 10,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: borderColor,
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  tableRowAlt: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: borderColor,
    paddingVertical: 8,
    paddingHorizontal: 8,
    backgroundColor: lightGray,
  },
  tableRowLast: {
    flexDirection: 'row',
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  tableCell: {
    fontSize: 10,
    color: darkGray,
  },
  col1: { width: '30%' },
  col2: { width: '17%', textAlign: 'center' },
  col3: { width: '18%', textAlign: 'center' },
  col4: { width: '17%', textAlign: 'center' },
  col5: { width: '18%', textAlign: 'center' },
  // Summary Section
  summarySection: {
    flexDirection: 'row',
    marginBottom: 20,
    gap: 15,
  },
  summaryBox: {
    flex: 1,
    backgroundColor: lightPurple,
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: primaryColor,
  },
  summaryTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: primaryColor,
    marginBottom: 10,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  summaryLabel: {
    color: mediumGray,
    fontSize: 10,
  },
  summaryValue: {
    fontWeight: 'bold',
    color: darkGray,
    fontSize: 10,
  },
  gradeBox: {
    flex: 1,
    backgroundColor: primaryColor,
    padding: 15,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gradeLabel: {
    color: 'white',
    fontSize: 10,
    marginBottom: 5,
  },
  gradeValue: {
    color: 'white',
    fontSize: 36,
    fontWeight: 'bold',
  },
  statusBadge: {
    marginTop: 8,
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: 'white',
  },
  statusText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  passText: {
    color: '#059669',
  },
  failText: {
    color: '#DC2626',
  },
  // Remarks Section
  remarksSection: {
    marginBottom: 20,
  },
  remarksBox: {
    borderWidth: 1,
    borderColor: borderColor,
    borderRadius: 8,
    padding: 15,
    minHeight: 60,
  },
  remarksText: {
    fontSize: 10,
    color: mediumGray,
    fontStyle: 'italic',
  },
  // Footer
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 'auto',
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: borderColor,
  },
  footerLeft: {
    flex: 1,
  },
  footerDate: {
    fontSize: 9,
    color: mediumGray,
  },
  footerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  stampPlaceholder: {
    width: 80,
    height: 80,
    borderWidth: 2,
    borderColor: borderColor,
    borderStyle: 'dashed',
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stampText: {
    fontSize: 8,
    color: mediumGray,
    textAlign: 'center',
  },
  footerRight: {
    flex: 1,
    alignItems: 'flex-end',
  },
  signatureLine: {
    width: 120,
    borderBottomWidth: 1,
    borderBottomColor: darkGray,
    marginBottom: 5,
  },
  signatureLabel: {
    fontSize: 9,
    color: mediumGray,
  },
})

export interface ReportCardData {
  instituteName: string
  logoUrl?: string | null
  academicYear: string
  studentName: string
  batchName: string
  examName: string
  examDate: string
  attendancePercentage: number
  subjects: {
    name: string
    maxMarks: number
    marksObtained: number
    percentage: number
    grade: Grade
  }[]
  totalMarks: number
  totalObtained: number
  overallPercentage: number
  overallGrade: Grade
  passed: boolean
  remarks?: string | null
}

interface ReportCardPDFProps {
  data: ReportCardData
}

export function ReportCardPDF({ data }: ReportCardPDFProps) {
  const generatedDate = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.logoPlaceholder}>
              <Text style={styles.logoText}>
                {data.instituteName.charAt(0).toUpperCase()}
              </Text>
            </View>
            <Text style={styles.instituteName}>{data.instituteName}</Text>
          </View>
          <View style={styles.headerRight}>
            <Text style={styles.reportTitle}>Report Card</Text>
            <Text style={styles.academicYear}>Academic Year: {data.academicYear}</Text>
          </View>
        </View>

        {/* Student Info Section */}
        <View style={styles.infoSection}>
          <View style={styles.infoRow}>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Student Name:</Text>
              <Text style={styles.infoValue}>{data.studentName}</Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Batch:</Text>
              <Text style={styles.infoValue}>{data.batchName}</Text>
            </View>
          </View>
          <View style={styles.infoRow}>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Exam:</Text>
              <Text style={styles.infoValue}>{data.examName}</Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Exam Date:</Text>
              <Text style={styles.infoValue}>{data.examDate}</Text>
            </View>
          </View>
          <View style={styles.infoRowLast}>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Attendance:</Text>
              <Text style={styles.infoValue}>{data.attendancePercentage.toFixed(1)}%</Text>
            </View>
          </View>
        </View>

        {/* Marks Table */}
        <View style={styles.tableSection}>
          <Text style={styles.sectionTitle}>Academic Performance</Text>
          <View style={styles.table}>
            <View style={styles.tableHeader}>
              <Text style={[styles.tableHeaderCell, styles.col1]}>Subject</Text>
              <Text style={[styles.tableHeaderCell, styles.col2]}>Max Marks</Text>
              <Text style={[styles.tableHeaderCell, styles.col3]}>Marks Obtained</Text>
              <Text style={[styles.tableHeaderCell, styles.col4]}>Percentage</Text>
              <Text style={[styles.tableHeaderCell, styles.col5]}>Grade</Text>
            </View>
            {data.subjects.map((subject, index) => {
              const isLast = index === data.subjects.length - 1
              const rowStyle = isLast
                ? styles.tableRowLast
                : index % 2 === 1
                ? styles.tableRowAlt
                : styles.tableRow
              return (
                <View key={index} style={rowStyle}>
                  <Text style={[styles.tableCell, styles.col1]}>{subject.name}</Text>
                  <Text style={[styles.tableCell, styles.col2]}>{subject.maxMarks}</Text>
                  <Text style={[styles.tableCell, styles.col3]}>{subject.marksObtained}</Text>
                  <Text style={[styles.tableCell, styles.col4]}>{subject.percentage.toFixed(1)}%</Text>
                  <Text style={[styles.tableCell, styles.col5]}>{subject.grade}</Text>
                </View>
              )
            })}
          </View>
        </View>

        {/* Summary Section */}
        <View style={styles.summarySection}>
          <View style={styles.summaryBox}>
            <Text style={styles.summaryTitle}>Summary</Text>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Total Marks:</Text>
              <Text style={styles.summaryValue}>{data.totalMarks}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Marks Obtained:</Text>
              <Text style={styles.summaryValue}>{data.totalObtained}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Overall Percentage:</Text>
              <Text style={styles.summaryValue}>{data.overallPercentage.toFixed(1)}%</Text>
            </View>
          </View>
          <View style={styles.gradeBox}>
            <Text style={styles.gradeLabel}>Overall Grade</Text>
            <Text style={styles.gradeValue}>{data.overallGrade}</Text>
            <View style={styles.statusBadge}>
              <Text style={[styles.statusText, data.passed ? styles.passText : styles.failText]}>
                {data.passed ? 'PASSED' : 'FAILED'}
              </Text>
            </View>
          </View>
        </View>

        {/* Remarks Section */}
        <View style={styles.remarksSection}>
          <Text style={styles.sectionTitle}>Teacher&apos;s Remarks</Text>
          <View style={styles.remarksBox}>
            <Text style={styles.remarksText}>
              {data.remarks || 'No remarks provided.'}
            </Text>
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <View style={styles.footerLeft}>
            <Text style={styles.footerDate}>Generated on: {generatedDate}</Text>
          </View>
          <View style={styles.footerCenter}>
            <View style={styles.stampPlaceholder}>
              <Text style={styles.stampText}>Institute{'\n'}Stamp</Text>
            </View>
          </View>
          <View style={styles.footerRight}>
            <View style={styles.signatureLine} />
            <Text style={styles.signatureLabel}>Authorized Signature</Text>
          </View>
        </View>
      </Page>
    </Document>
  )
}

export default ReportCardPDF
