export type Grade = 'A+' | 'A' | 'B+' | 'B' | 'C' | 'D' | 'F';

export interface ExamResult {
  marksObtained: number;
  totalMarks: number;
}

export interface GradeResult {
  percentage: number;
  grade: Grade;
  passed: boolean;
}

/**
 * Calculate percentage from marks obtained and total marks
 */
export function calculatePercentage(marksObtained: number, totalMarks: number): number {
  if (totalMarks <= 0) {
    throw new Error('Total marks must be greater than 0');
  }
  if (marksObtained < 0) {
    throw new Error('Marks obtained cannot be negative');
  }
  return (marksObtained / totalMarks) * 100;
}

/**
 * Calculate grade from percentage
 * 90-100 → A+
 * 80-89  → A
 * 70-79  → B+
 * 60-69  → B
 * 50-59  → C
 * 40-49  → D
 * below 40 → F
 */
export function calculateGradeFromPercentage(percentage: number): Grade {
  if (percentage >= 90) return 'A+';
  if (percentage >= 80) return 'A';
  if (percentage >= 70) return 'B+';
  if (percentage >= 60) return 'B';
  if (percentage >= 50) return 'C';
  if (percentage >= 40) return 'D';
  return 'F';
}

/**
 * Calculate grade from marks obtained and total marks
 */
export function calculateGrade(marksObtained: number, totalMarks: number): Grade {
  const percentage = calculatePercentage(marksObtained, totalMarks);
  return calculateGradeFromPercentage(percentage);
}

/**
 * Check if the student has passed (>= 40%)
 */
export function isPassed(marksObtained: number, totalMarks: number): boolean {
  const percentage = calculatePercentage(marksObtained, totalMarks);
  return percentage >= 40;
}

/**
 * Check if the student has passed based on percentage
 */
export function isPassedFromPercentage(percentage: number): boolean {
  return percentage >= 40;
}

/**
 * Get complete grade result including percentage, grade, and pass/fail status
 */
export function getGradeResult(marksObtained: number, totalMarks: number): GradeResult {
  const percentage = calculatePercentage(marksObtained, totalMarks);
  return {
    percentage: Math.round(percentage * 100) / 100,
    grade: calculateGradeFromPercentage(percentage),
    passed: percentage >= 40,
  };
}

/**
 * Calculate overall grade across multiple subjects/exams
 */
export function calculateOverallGrade(results: ExamResult[]): GradeResult {
  if (results.length === 0) {
    throw new Error('At least one exam result is required');
  }

  const totalMarksObtained = results.reduce((sum, r) => sum + r.marksObtained, 0);
  const totalMaxMarks = results.reduce((sum, r) => sum + r.totalMarks, 0);

  return getGradeResult(totalMarksObtained, totalMaxMarks);
}

/**
 * Calculate average percentage across multiple subjects/exams
 */
export function calculateAveragePercentage(results: ExamResult[]): number {
  if (results.length === 0) {
    throw new Error('At least one exam result is required');
  }

  const percentages = results.map((r) => calculatePercentage(r.marksObtained, r.totalMarks));
  const average = percentages.reduce((sum, p) => sum + p, 0) / percentages.length;

  return Math.round(average * 100) / 100;
}
