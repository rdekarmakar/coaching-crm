import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import crypto from 'crypto'

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const razorpayPaymentId = searchParams.get('razorpay_payment_id')
  const razorpayPaymentLinkId = searchParams.get('razorpay_payment_link_id')
  const razorpayPaymentLinkStatus = searchParams.get('razorpay_payment_link_status')
  const razorpaySignature = searchParams.get('razorpay_signature')

  if (!razorpayPaymentId || !razorpayPaymentLinkId || !razorpaySignature) {
    return NextResponse.redirect(new URL('/dashboard/fees?error=invalid_callback', request.url))
  }

  // Verify signature
  const body = `${razorpayPaymentLinkId}|${razorpayPaymentId}|${razorpayPaymentLinkStatus}`
  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!)
    .update(body)
    .digest('hex')

  if (expectedSignature !== razorpaySignature) {
    return NextResponse.redirect(new URL('/dashboard/fees?error=invalid_signature', request.url))
  }

  try {
    const supabase = await createClient()

    // Find the fee by razorpay_order_id and update it
    const { error } = await supabase
      .from('fees')
      .update({
        status: 'paid',
        paid_date: new Date().toISOString().split('T')[0],
        razorpay_payment_id: razorpayPaymentId,
        payment_method: 'razorpay',
      })
      .eq('razorpay_order_id', razorpayPaymentLinkId)

    if (error) {
      console.error('Error updating fee:', error)
      return NextResponse.redirect(new URL('/dashboard/fees?error=update_failed', request.url))
    }

    return NextResponse.redirect(new URL('/dashboard/fees?success=payment_received', request.url))
  } catch (error) {
    console.error('Callback error:', error)
    return NextResponse.redirect(new URL('/dashboard/fees?error=callback_failed', request.url))
  }
}
