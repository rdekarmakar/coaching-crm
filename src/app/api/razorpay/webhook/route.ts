import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import crypto from 'crypto'

export async function POST(request: NextRequest) {
  try {
    const body = await request.text()
    const signature = request.headers.get('x-razorpay-signature')

    if (!signature) {
      return NextResponse.json({ error: 'Missing signature' }, { status: 400 })
    }

    // Verify webhook signature
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!)
      .update(body)
      .digest('hex')

    if (expectedSignature !== signature) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
    }

    const event = JSON.parse(body)

    // Handle payment link paid event
    if (event.event === 'payment_link.paid') {
      const paymentLinkId = event.payload.payment_link.entity.id
      const paymentId = event.payload.payment.entity.id

      const supabase = await createClient()

      await supabase
        .from('fees')
        .update({
          status: 'paid',
          paid_date: new Date().toISOString().split('T')[0],
          razorpay_payment_id: paymentId,
          payment_method: 'razorpay',
        })
        .eq('razorpay_order_id', paymentLinkId)
    }

    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('Webhook error:', error)
    return NextResponse.json({ error: 'Webhook failed' }, { status: 500 })
  }
}
