import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { sendAisensyAbsenceNotification } from '@/lib/aisensy'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { studentId, batchId, date } = body

    if (!studentId || !batchId || !date) {
      return NextResponse.json(
        { error: 'studentId, batchId, and date are required' },
        { status: 400 }
      )
    }

    // Get student details
    const { data: student, error: studentError } = await supabase
      .from('students')
      .select('name, parent_phone, institute_id')
      .eq('id', studentId)
      .single()

    if (studentError || !student) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 })
    }

    if (!student.parent_phone) {
      return NextResponse.json(
        { error: 'Parent phone number not available', sent: false },
        { status: 200 }
      )
    }

    // Verify user owns this institute
    const { data: institute } = await supabase
      .from('institutes')
      .select('id, name')
      .eq('id', student.institute_id)
      .eq('owner_id', user.id)
      .single()

    if (!institute) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    // Get batch name
    const { data: batch } = await supabase
      .from('batches')
      .select('name')
      .eq('id', batchId)
      .single()

    // Format date
    const formattedDate = new Date(date).toLocaleDateString('en-IN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })

    // Send WhatsApp notification via Aisensy
    await sendAisensyAbsenceNotification({
      parentPhone: student.parent_phone,
      studentName: student.name,
      batchName: batch?.name || 'Class',
      date: formattedDate,
      instituteName: institute.name,
    })

    return NextResponse.json({ success: true, sent: true })
  } catch (error) {
    console.error('Error sending absence notification:', error)
    return NextResponse.json(
      { error: 'Failed to send notification', details: String(error) },
      { status: 500 }
    )
  }
}
