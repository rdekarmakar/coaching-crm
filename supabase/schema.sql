-- =============================================
-- Coaching CRM Database Schema
-- Run this in Supabase SQL Editor
-- =============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- TABLES
-- =============================================

-- Institutes Table
CREATE TABLE institutes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('coaching', 'school', 'college', 'training')),
    address TEXT,
    city TEXT,
    state TEXT,
    phone TEXT,
    email TEXT,
    logo_url TEXT,
    owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'basic', 'pro', 'enterprise')),
    is_onboarded BOOLEAN DEFAULT FALSE NOT NULL
);

-- Batches Table
CREATE TABLE batches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    subject TEXT,
    start_date DATE,
    end_date DATE,
    timing TEXT,
    max_students INTEGER,
    fee_amount DECIMAL(10, 2),
    is_active BOOLEAN DEFAULT TRUE NOT NULL
);

-- Students Table
CREATE TABLE students (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    batch_id UUID REFERENCES batches(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    parent_name TEXT,
    parent_phone TEXT,
    address TEXT,
    date_of_birth DATE,
    enrollment_date DATE DEFAULT CURRENT_DATE NOT NULL,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'graduated', 'dropped'))
);

-- Fees Table
CREATE TABLE fees (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    batch_id UUID REFERENCES batches(id) ON DELETE SET NULL,
    amount DECIMAL(10, 2) NOT NULL,
    due_date DATE NOT NULL,
    paid_date DATE,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'overdue', 'partial')),
    payment_method TEXT,
    razorpay_payment_id TEXT,
    razorpay_order_id TEXT,
    notes TEXT
);

-- Attendance Table
CREATE TABLE attendance (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    batch_id UUID NOT NULL REFERENCES batches(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('present', 'absent', 'late', 'excused')),
    notes TEXT,
    UNIQUE(student_id, batch_id, date)
);

-- Exams Table
CREATE TABLE exams (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    institute_id UUID NOT NULL REFERENCES institutes(id) ON DELETE CASCADE,
    batch_id UUID NOT NULL REFERENCES batches(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    exam_date DATE NOT NULL,
    total_marks INTEGER NOT NULL
);

-- Exam Results Table
CREATE TABLE exam_results (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    exam_id UUID NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    marks_obtained INTEGER NOT NULL,
    grade TEXT,
    remarks TEXT,
    UNIQUE(exam_id, student_id)
);

-- =============================================
-- INDEXES
-- =============================================

CREATE INDEX idx_institutes_owner_id ON institutes(owner_id);
CREATE INDEX idx_batches_institute_id ON batches(institute_id);
CREATE INDEX idx_students_institute_id ON students(institute_id);
CREATE INDEX idx_students_batch_id ON students(batch_id);
CREATE INDEX idx_fees_institute_id ON fees(institute_id);
CREATE INDEX idx_fees_student_id ON fees(student_id);
CREATE INDEX idx_fees_status ON fees(status);
CREATE INDEX idx_attendance_institute_id ON attendance(institute_id);
CREATE INDEX idx_attendance_student_id ON attendance(student_id);
CREATE INDEX idx_attendance_date ON attendance(date);
CREATE INDEX idx_exams_institute_id ON exams(institute_id);
CREATE INDEX idx_exams_batch_id ON exams(batch_id);
CREATE INDEX idx_exams_exam_date ON exams(exam_date);
CREATE INDEX idx_exam_results_exam_id ON exam_results(exam_id);
CREATE INDEX idx_exam_results_student_id ON exam_results(student_id);

-- =============================================
-- UPDATED_AT TRIGGER
-- =============================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_institutes_updated_at
    BEFORE UPDATE ON institutes
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_batches_updated_at
    BEFORE UPDATE ON batches
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_students_updated_at
    BEFORE UPDATE ON students
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_fees_updated_at
    BEFORE UPDATE ON fees
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_exams_updated_at
    BEFORE UPDATE ON exams
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_exam_results_updated_at
    BEFORE UPDATE ON exam_results
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- =============================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =============================================

-- Enable RLS on all tables
ALTER TABLE institutes ENABLE ROW LEVEL SECURITY;
ALTER TABLE batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE fees ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE exam_results ENABLE ROW LEVEL SECURITY;

-- =============================================
-- INSTITUTES POLICIES
-- =============================================

-- Users can view their own institutes
CREATE POLICY "Users can view own institutes"
    ON institutes FOR SELECT
    USING (auth.uid() = owner_id);

-- Users can insert their own institutes
CREATE POLICY "Users can insert own institutes"
    ON institutes FOR INSERT
    WITH CHECK (auth.uid() = owner_id);

-- Users can update their own institutes
CREATE POLICY "Users can update own institutes"
    ON institutes FOR UPDATE
    USING (auth.uid() = owner_id)
    WITH CHECK (auth.uid() = owner_id);

-- Users can delete their own institutes
CREATE POLICY "Users can delete own institutes"
    ON institutes FOR DELETE
    USING (auth.uid() = owner_id);

-- =============================================
-- BATCHES POLICIES
-- =============================================

-- Users can view batches of their institutes
CREATE POLICY "Users can view batches of own institutes"
    ON batches FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM institutes
            WHERE institutes.id = batches.institute_id
            AND institutes.owner_id = auth.uid()
        )
    );

-- Users can insert batches into their institutes
CREATE POLICY "Users can insert batches into own institutes"
    ON batches FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM institutes
            WHERE institutes.id = batches.institute_id
            AND institutes.owner_id = auth.uid()
        )
    );

-- Users can update batches in their institutes
CREATE POLICY "Users can update batches in own institutes"
    ON batches FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM institutes
            WHERE institutes.id = batches.institute_id
            AND institutes.owner_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM institutes
            WHERE institutes.id = batches.institute_id
            AND institutes.owner_id = auth.uid()
        )
    );

-- Users can delete batches from their institutes
CREATE POLICY "Users can delete batches from own institutes"
    ON batches FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM institutes
            WHERE institutes.id = batches.institute_id
            AND institutes.owner_id = auth.uid()
        )
    );

-- =============================================
-- STUDENTS POLICIES
-- =============================================

-- Users can view students of their institutes
CREATE POLICY "Users can view students of own institutes"
    ON students FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM institutes
            WHERE institutes.id = students.institute_id
            AND institutes.owner_id = auth.uid()
        )
    );

-- Users can insert students into their institutes
CREATE POLICY "Users can insert students into own institutes"
    ON students FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM institutes
            WHERE institutes.id = students.institute_id
            AND institutes.owner_id = auth.uid()
        )
    );

-- Users can update students in their institutes
CREATE POLICY "Users can update students in own institutes"
    ON students FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM institutes
            WHERE institutes.id = students.institute_id
            AND institutes.owner_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM institutes
            WHERE institutes.id = students.institute_id
            AND institutes.owner_id = auth.uid()
        )
    );

-- Users can delete students from their institutes
CREATE POLICY "Users can delete students from own institutes"
    ON students FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM institutes
            WHERE institutes.id = students.institute_id
            AND institutes.owner_id = auth.uid()
        )
    );

-- =============================================
-- FEES POLICIES
-- =============================================

-- Users can view fees of their institutes
CREATE POLICY "Users can view fees of own institutes"
    ON fees FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM institutes
            WHERE institutes.id = fees.institute_id
            AND institutes.owner_id = auth.uid()
        )
    );

-- Users can insert fees into their institutes
CREATE POLICY "Users can insert fees into own institutes"
    ON fees FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM institutes
            WHERE institutes.id = fees.institute_id
            AND institutes.owner_id = auth.uid()
        )
    );

-- Users can update fees in their institutes
CREATE POLICY "Users can update fees in own institutes"
    ON fees FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM institutes
            WHERE institutes.id = fees.institute_id
            AND institutes.owner_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM institutes
            WHERE institutes.id = fees.institute_id
            AND institutes.owner_id = auth.uid()
        )
    );

-- Users can delete fees from their institutes
CREATE POLICY "Users can delete fees from own institutes"
    ON fees FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM institutes
            WHERE institutes.id = fees.institute_id
            AND institutes.owner_id = auth.uid()
        )
    );

-- =============================================
-- ATTENDANCE POLICIES
-- =============================================

-- Users can view attendance of their institutes
CREATE POLICY "Users can view attendance of own institutes"
    ON attendance FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM institutes
            WHERE institutes.id = attendance.institute_id
            AND institutes.owner_id = auth.uid()
        )
    );

-- Users can insert attendance into their institutes
CREATE POLICY "Users can insert attendance into own institutes"
    ON attendance FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM institutes
            WHERE institutes.id = attendance.institute_id
            AND institutes.owner_id = auth.uid()
        )
    );

-- Users can update attendance in their institutes
CREATE POLICY "Users can update attendance in own institutes"
    ON attendance FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM institutes
            WHERE institutes.id = attendance.institute_id
            AND institutes.owner_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM institutes
            WHERE institutes.id = attendance.institute_id
            AND institutes.owner_id = auth.uid()
        )
    );

-- Users can delete attendance from their institutes
CREATE POLICY "Users can delete attendance from own institutes"
    ON attendance FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM institutes
            WHERE institutes.id = attendance.institute_id
            AND institutes.owner_id = auth.uid()
        )
    );

-- =============================================
-- EXAMS POLICIES
-- =============================================

-- Users can view exams of their institutes
CREATE POLICY "Users can view exams of own institutes"
    ON exams FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM institutes
            WHERE institutes.id = exams.institute_id
            AND institutes.owner_id = auth.uid()
        )
    );

-- Users can insert exams into their institutes
CREATE POLICY "Users can insert exams into own institutes"
    ON exams FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM institutes
            WHERE institutes.id = exams.institute_id
            AND institutes.owner_id = auth.uid()
        )
    );

-- Users can update exams in their institutes
CREATE POLICY "Users can update exams in own institutes"
    ON exams FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM institutes
            WHERE institutes.id = exams.institute_id
            AND institutes.owner_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM institutes
            WHERE institutes.id = exams.institute_id
            AND institutes.owner_id = auth.uid()
        )
    );

-- Users can delete exams from their institutes
CREATE POLICY "Users can delete exams from own institutes"
    ON exams FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM institutes
            WHERE institutes.id = exams.institute_id
            AND institutes.owner_id = auth.uid()
        )
    );

-- =============================================
-- EXAM RESULTS POLICIES
-- =============================================

-- Users can view exam results of their institutes (via exams table)
CREATE POLICY "Users can view exam results of own institutes"
    ON exam_results FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM exams
            JOIN institutes ON institutes.id = exams.institute_id
            WHERE exams.id = exam_results.exam_id
            AND institutes.owner_id = auth.uid()
        )
    );

-- Users can insert exam results into their institutes
CREATE POLICY "Users can insert exam results into own institutes"
    ON exam_results FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM exams
            JOIN institutes ON institutes.id = exams.institute_id
            WHERE exams.id = exam_results.exam_id
            AND institutes.owner_id = auth.uid()
        )
    );

-- Users can update exam results in their institutes
CREATE POLICY "Users can update exam results in own institutes"
    ON exam_results FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM exams
            JOIN institutes ON institutes.id = exams.institute_id
            WHERE exams.id = exam_results.exam_id
            AND institutes.owner_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM exams
            JOIN institutes ON institutes.id = exams.institute_id
            WHERE exams.id = exam_results.exam_id
            AND institutes.owner_id = auth.uid()
        )
    );

-- Users can delete exam results from their institutes
CREATE POLICY "Users can delete exam results from own institutes"
    ON exam_results FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM exams
            JOIN institutes ON institutes.id = exams.institute_id
            WHERE exams.id = exam_results.exam_id
            AND institutes.owner_id = auth.uid()
        )
    );

-- =============================================
-- AUTO-CALCULATE GRADE FUNCTION FOR EXAM RESULTS
-- =============================================

CREATE OR REPLACE FUNCTION calculate_exam_grade()
RETURNS TRIGGER AS $$
DECLARE
    total INTEGER;
    percentage DECIMAL;
BEGIN
    -- Get total marks from the exam
    SELECT total_marks INTO total FROM exams WHERE id = NEW.exam_id;

    -- Calculate percentage
    percentage := (NEW.marks_obtained::DECIMAL / total) * 100;

    -- Assign grade based on percentage
    NEW.grade := CASE
        WHEN percentage >= 90 THEN 'A+'
        WHEN percentage >= 80 THEN 'A'
        WHEN percentage >= 70 THEN 'B+'
        WHEN percentage >= 60 THEN 'B'
        WHEN percentage >= 50 THEN 'C'
        WHEN percentage >= 40 THEN 'D'
        ELSE 'F'
    END;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER auto_calculate_grade
    BEFORE INSERT OR UPDATE ON exam_results
    FOR EACH ROW
    EXECUTE FUNCTION calculate_exam_grade();
