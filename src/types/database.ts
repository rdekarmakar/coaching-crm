export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      institutes: {
        Row: {
          id: string
          created_at: string
          updated_at: string
          name: string
          type: 'coaching' | 'school' | 'college' | 'training'
          address: string | null
          city: string | null
          state: string | null
          phone: string | null
          email: string | null
          logo_url: string | null
          owner_id: string
          plan: 'free' | 'basic' | 'pro' | 'enterprise'
          is_onboarded: boolean
        }
        Insert: {
          id?: string
          created_at?: string
          updated_at?: string
          name: string
          type: 'coaching' | 'school' | 'college' | 'training'
          address?: string | null
          city?: string | null
          state?: string | null
          phone?: string | null
          email?: string | null
          logo_url?: string | null
          owner_id: string
          plan?: 'free' | 'basic' | 'pro' | 'enterprise'
          is_onboarded?: boolean
        }
        Update: {
          id?: string
          created_at?: string
          updated_at?: string
          name?: string
          type?: 'coaching' | 'school' | 'college' | 'training'
          address?: string | null
          city?: string | null
          state?: string | null
          phone?: string | null
          email?: string | null
          logo_url?: string | null
          owner_id?: string
          plan?: 'free' | 'basic' | 'pro' | 'enterprise'
          is_onboarded?: boolean
        }
      }
      batches: {
        Row: {
          id: string
          created_at: string
          updated_at: string
          institute_id: string
          name: string
          subject: string | null
          start_date: string | null
          end_date: string | null
          timing: string | null
          max_students: number | null
          fee_amount: number | null
          is_active: boolean
        }
        Insert: {
          id?: string
          created_at?: string
          updated_at?: string
          institute_id: string
          name: string
          subject?: string | null
          start_date?: string | null
          end_date?: string | null
          timing?: string | null
          max_students?: number | null
          fee_amount?: number | null
          is_active?: boolean
        }
        Update: {
          id?: string
          created_at?: string
          updated_at?: string
          institute_id?: string
          name?: string
          subject?: string | null
          start_date?: string | null
          end_date?: string | null
          timing?: string | null
          max_students?: number | null
          fee_amount?: number | null
          is_active?: boolean
        }
      }
      students: {
        Row: {
          id: string
          created_at: string
          updated_at: string
          institute_id: string
          batch_id: string | null
          name: string
          email: string | null
          phone: string | null
          parent_name: string | null
          parent_phone: string | null
          address: string | null
          date_of_birth: string | null
          enrollment_date: string
          status: 'active' | 'inactive' | 'graduated' | 'dropped'
        }
        Insert: {
          id?: string
          created_at?: string
          updated_at?: string
          institute_id: string
          batch_id?: string | null
          name: string
          email?: string | null
          phone?: string | null
          parent_name?: string | null
          parent_phone?: string | null
          address?: string | null
          date_of_birth?: string | null
          enrollment_date?: string
          status?: 'active' | 'inactive' | 'graduated' | 'dropped'
        }
        Update: {
          id?: string
          created_at?: string
          updated_at?: string
          institute_id?: string
          batch_id?: string | null
          name?: string
          email?: string | null
          phone?: string | null
          parent_name?: string | null
          parent_phone?: string | null
          address?: string | null
          date_of_birth?: string | null
          enrollment_date?: string
          status?: 'active' | 'inactive' | 'graduated' | 'dropped'
        }
      }
      fees: {
        Row: {
          id: string
          created_at: string
          updated_at: string
          institute_id: string
          student_id: string
          batch_id: string | null
          amount: number
          due_date: string
          paid_date: string | null
          status: 'pending' | 'paid' | 'overdue' | 'partial'
          payment_method: string | null
          razorpay_payment_id: string | null
          razorpay_order_id: string | null
          notes: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          updated_at?: string
          institute_id: string
          student_id: string
          batch_id?: string | null
          amount: number
          due_date: string
          paid_date?: string | null
          status?: 'pending' | 'paid' | 'overdue' | 'partial'
          payment_method?: string | null
          razorpay_payment_id?: string | null
          razorpay_order_id?: string | null
          notes?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          updated_at?: string
          institute_id?: string
          student_id?: string
          batch_id?: string | null
          amount?: number
          due_date?: string
          paid_date?: string | null
          status?: 'pending' | 'paid' | 'overdue' | 'partial'
          payment_method?: string | null
          razorpay_payment_id?: string | null
          razorpay_order_id?: string | null
          notes?: string | null
        }
      }
      attendance: {
        Row: {
          id: string
          created_at: string
          institute_id: string
          student_id: string
          batch_id: string
          date: string
          status: 'present' | 'absent' | 'late' | 'excused'
          notes: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          institute_id: string
          student_id: string
          batch_id: string
          date: string
          status: 'present' | 'absent' | 'late' | 'excused'
          notes?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          institute_id?: string
          student_id?: string
          batch_id?: string
          date?: string
          status?: 'present' | 'absent' | 'late' | 'excused'
          notes?: string | null
        }
      }
      exams: {
        Row: {
          id: string
          created_at: string
          updated_at: string
          institute_id: string
          batch_id: string
          name: string
          exam_date: string
          total_marks: number
        }
        Insert: {
          id?: string
          created_at?: string
          updated_at?: string
          institute_id: string
          batch_id: string
          name: string
          exam_date: string
          total_marks: number
        }
        Update: {
          id?: string
          created_at?: string
          updated_at?: string
          institute_id?: string
          batch_id?: string
          name?: string
          exam_date?: string
          total_marks?: number
        }
      }
      exam_results: {
        Row: {
          id: string
          created_at: string
          updated_at: string
          exam_id: string
          student_id: string
          marks_obtained: number
          grade: string | null
          remarks: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          updated_at?: string
          exam_id: string
          student_id: string
          marks_obtained: number
          grade?: string | null
          remarks?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          updated_at?: string
          exam_id?: string
          student_id?: string
          marks_obtained?: number
          grade?: string | null
          remarks?: string | null
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
  }
}

// Helper types
export type Institute = Database['public']['Tables']['institutes']['Row']
export type InsertInstitute = Database['public']['Tables']['institutes']['Insert']
export type Batch = Database['public']['Tables']['batches']['Row']
export type InsertBatch = Database['public']['Tables']['batches']['Insert']
export type Student = Database['public']['Tables']['students']['Row']
export type InsertStudent = Database['public']['Tables']['students']['Insert']
export type Fee = Database['public']['Tables']['fees']['Row']
export type InsertFee = Database['public']['Tables']['fees']['Insert']
export type Attendance = Database['public']['Tables']['attendance']['Row']
export type InsertAttendance = Database['public']['Tables']['attendance']['Insert']
export type Exam = Database['public']['Tables']['exams']['Row']
export type InsertExam = Database['public']['Tables']['exams']['Insert']
export type ExamResult = Database['public']['Tables']['exam_results']['Row']
export type InsertExamResult = Database['public']['Tables']['exam_results']['Insert']
