import Razorpay from 'razorpay'

export const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID!,
  key_secret: process.env.RAZORPAY_KEY_SECRET!,
})

export interface PaymentLinkOptions {
  amount: number // in rupees
  studentName: string
  studentEmail?: string
  studentPhone?: string
  feeId: string
  description?: string
  instituteId: string
}

export async function createPaymentLink(options: PaymentLinkOptions) {
  const {
    amount,
    studentName,
    studentEmail,
    studentPhone,
    feeId,
    description,
    instituteId,
  } = options

  // Build customer object, only include fields with values
  const customer: { name: string; email?: string; contact?: string } = {
    name: studentName,
  }
  if (studentEmail) customer.email = studentEmail
  if (studentPhone) customer.contact = studentPhone

  const paymentLinkData: Record<string, unknown> = {
    amount: amount * 100, // Razorpay expects amount in paise
    currency: 'INR',
    accept_partial: false,
    description: description || `Fee payment for ${studentName}`,
    customer,
    notify: {
      sms: !!studentPhone,
      email: !!studentEmail,
    },
    reminder_enable: true,
    notes: {
      fee_id: feeId,
      institute_id: instituteId,
    },
  }

  const paymentLink = await razorpay.paymentLink.create(paymentLinkData)

  return paymentLink
}
