import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createPaymentLink } from '@/lib/razorpay'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { feeId } = body

    if (!feeId) {
      return NextResponse.json({ error: 'Fee ID is required' }, { status: 400 })
    }

    // Get fee details with student info
    const { data: fee, error: feeError } = await supabase
      .from('fees')
      .select(`
        *,
        students (name, email, phone),
        institutes (id, name)
      `)
      .eq('id', feeId)
      .single()

    if (feeError || !fee) {
      return NextResponse.json({ error: 'Fee not found' }, { status: 404 })
    }

    // Verify user owns this institute
    const { data: institute } = await supabase
      .from('institutes')
      .select('id')
      .eq('id', fee.institute_id)
      .eq('owner_id', user.id)
      .single()

    if (!institute) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    // Create Razorpay payment link
    const paymentLink = await createPaymentLink({
      amount: Number(fee.amount),
      studentName: fee.students?.name || 'Student',
      studentEmail: fee.students?.email || undefined,
      studentPhone: fee.students?.phone || undefined,
      feeId: fee.id,
      description: `Fee payment - ${fee.institutes?.name || 'Institute'}`,
      instituteId: fee.institute_id,
    })

    // Update fee record with Razorpay order ID
    await supabase
      .from('fees')
      .update({ razorpay_order_id: paymentLink.id })
      .eq('id', feeId)

    return NextResponse.json({
      success: true,
      paymentLink: paymentLink.short_url,
      paymentLinkId: paymentLink.id,
    })
  } catch (error) {
    console.error('Error creating payment link:', error)
    return NextResponse.json(
      { error: 'Failed to create payment link' },
      { status: 500 }
    )
  }
}
