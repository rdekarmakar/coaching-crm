const AISENSY_API_URL = 'https://backend.aisensy.com/campaign/t1/api/v2'

export interface AisensyMessageParams {
  to: string
  templateName: string
  templateParams?: string[]
  mediaUrl?: string
  mediaFilename?: string
}

export interface AisensyResponse {
  success: boolean
  message?: string
  data?: Record<string, unknown>
}

/**
 * Format phone number for Aisensy API
 * Ensures proper Indian country code format
 */
function formatPhoneNumber(phone: string): string {
  // Remove spaces, dashes, parentheses
  let formatted = phone.replace(/[\s\-\(\)]/g, '')

  // Handle different formats
  if (formatted.startsWith('+91')) {
    formatted = formatted.substring(1) // Remove + prefix, keep 91
  } else if (formatted.startsWith('+')) {
    formatted = formatted.substring(1) // Remove + for other country codes
  } else if (formatted.length === 10) {
    // Indian 10-digit number, add country code
    formatted = `91${formatted}`
  }

  return formatted
}

/**
 * Send a WhatsApp template message via Aisensy
 */
export async function sendAisensyMessage(params: AisensyMessageParams): Promise<AisensyResponse> {
  const apiKey = process.env.AISENSY_API_KEY

  if (!apiKey) {
    throw new Error('Aisensy API key not configured')
  }

  const formattedPhone = formatPhoneNumber(params.to)

  const payload: Record<string, unknown> = {
    apiKey,
    campaignName: params.templateName,
    destination: formattedPhone,
    userName: 'Customer', // Default user name
    templateParams: params.templateParams || [],
  }

  // Add media if provided
  if (params.mediaUrl) {
    payload.mediaUrl = params.mediaUrl
    if (params.mediaFilename) {
      payload.mediaFilename = params.mediaFilename
    }
  }

  const response = await fetch(AISENSY_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })

  const data = await response.json()

  if (!response.ok) {
    console.error('Aisensy API error:', data)
    throw new Error(`Aisensy API error: ${JSON.stringify(data)}`)
  }

  return {
    success: true,
    data,
  }
}

/**
 * Send absence notification via Aisensy
 * Requires a pre-approved template named 'absence_notification' in your Aisensy account
 */
export async function sendAisensyAbsenceNotification(params: {
  parentPhone: string
  studentName: string
  batchName: string
  date: string
  instituteName: string
}): Promise<AisensyResponse> {
  const { parentPhone, studentName, batchName, date, instituteName } = params

  return sendAisensyMessage({
    to: parentPhone,
    templateName: 'absence_notification', // Create this template in Aisensy dashboard
    templateParams: [studentName, date, batchName, instituteName],
  })
}

/**
 * Send fee reminder via Aisensy
 * Requires a pre-approved template named 'fee_reminder' in your Aisensy account
 */
export async function sendAisensyFeeReminder(params: {
  parentPhone: string
  studentName: string
  amount: number
  dueDate: string
  instituteName: string
  paymentLink?: string
}): Promise<AisensyResponse> {
  const { parentPhone, studentName, amount, dueDate, instituteName, paymentLink } = params

  const templateParams = [
    studentName,
    `₹${amount.toLocaleString('en-IN')}`,
    dueDate,
    instituteName,
  ]

  if (paymentLink) {
    templateParams.push(paymentLink)
  }

  return sendAisensyMessage({
    to: parentPhone,
    templateName: 'fee_reminder', // Create this template in Aisensy dashboard
    templateParams,
  })
}
