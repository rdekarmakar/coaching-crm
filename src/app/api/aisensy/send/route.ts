import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { sendAisensyMessage, sendAisensyAbsenceNotification, sendAisensyFeeReminder } from '@/lib/aisensy'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()

    // Verify user is authenticated
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { type, ...params } = body

    let result

    switch (type) {
      case 'absence':
        result = await sendAisensyAbsenceNotification({
          parentPhone: params.parentPhone,
          studentName: params.studentName,
          batchName: params.batchName,
          date: params.date,
          instituteName: params.instituteName,
        })
        break

      case 'fee_reminder':
        result = await sendAisensyFeeReminder({
          parentPhone: params.parentPhone,
          studentName: params.studentName,
          amount: params.amount,
          dueDate: params.dueDate,
          instituteName: params.instituteName,
          paymentLink: params.paymentLink,
        })
        break

      case 'custom':
        result = await sendAisensyMessage({
          to: params.to,
          templateName: params.templateName,
          templateParams: params.templateParams,
          mediaUrl: params.mediaUrl,
          mediaFilename: params.mediaFilename,
        })
        break

      default:
        return NextResponse.json(
          { error: 'Invalid message type' },
          { status: 400 }
        )
    }

    return NextResponse.json(result)
  } catch (error) {
    console.error('Aisensy API error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to send message' },
      { status: 500 }
    )
  }
}
