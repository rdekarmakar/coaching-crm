const WHATSAPP_API_URL = 'https://graph.facebook.com/v18.0'

export interface AbsenceNotificationParams {
  parentPhone: string
  studentName: string
  batchName: string
  date: string
  instituteName: string
}

export async function sendWhatsAppMessage(to: string, message: string) {
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN

  if (!phoneNumberId || !accessToken) {
    throw new Error('WhatsApp credentials not configured')
  }

  // Format phone number: remove spaces, dashes, and ensure country code
  let formattedPhone = to.replace(/[\s\-\(\)]/g, '')

  // Add India country code if not present
  if (!formattedPhone.startsWith('+')) {
    if (formattedPhone.startsWith('91') && formattedPhone.length === 12) {
      formattedPhone = formattedPhone
    } else if (formattedPhone.length === 10) {
      formattedPhone = `91${formattedPhone}`
    }
  } else {
    formattedPhone = formattedPhone.substring(1) // Remove + prefix
  }

  const response = await fetch(
    `${WHATSAPP_API_URL}/${phoneNumberId}/messages`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: formattedPhone,
        type: 'text',
        text: {
          preview_url: false,
          body: message,
        },
      }),
    }
  )

  if (!response.ok) {
    const error = await response.json()
    console.error('WhatsApp API error:', error)
    throw new Error(`WhatsApp API error: ${JSON.stringify(error)}`)
  }

  return response.json()
}

export async function sendAbsenceNotification(params: AbsenceNotificationParams) {
  const { parentPhone, studentName, batchName, date, instituteName } = params

  const message = `Dear Parent,

This is to inform you that *${studentName}* was marked *absent* today.

📅 Date: ${date}
📚 Batch: ${batchName}
🏫 Institute: ${instituteName}

If this is incorrect, please contact the institute.

Thank you.`

  return sendWhatsAppMessage(parentPhone, message)
}
