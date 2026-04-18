import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

/**
 * Aisensy Webhook Handler
 *
 * Configure this webhook URL in your Aisensy dashboard:
 * https://your-domain.com/api/aisensy/webhook
 *
 * Aisensy sends delivery status updates for messages:
 * - sent: Message sent to WhatsApp servers
 * - delivered: Message delivered to recipient's device
 * - read: Message read by recipient
 * - failed: Message delivery failed
 */

interface AisensyWebhookPayload {
  messageId: string
  status: 'sent' | 'delivered' | 'read' | 'failed'
  timestamp: string
  destination: string
  campaignName?: string
  errorCode?: string
  errorMessage?: string
}

export async function POST(request: NextRequest) {
  try {
    const payload: AisensyWebhookPayload = await request.json()

    console.log('Aisensy webhook received:', {
      messageId: payload.messageId,
      status: payload.status,
      destination: payload.destination,
      campaignName: payload.campaignName,
    })

    // Optional: Store delivery status in database
    // Uncomment and modify based on your needs
    /*
    const supabase = await createClient()

    await supabase.from('notification_logs').upsert({
      message_id: payload.messageId,
      status: payload.status,
      destination: payload.destination,
      campaign_name: payload.campaignName,
      error_code: payload.errorCode,
      error_message: payload.errorMessage,
      updated_at: payload.timestamp,
    }, {
      onConflict: 'message_id'
    })
    */

    // Handle specific statuses
    switch (payload.status) {
      case 'sent':
        console.log(`Message ${payload.messageId} sent successfully`)
        break

      case 'delivered':
        console.log(`Message ${payload.messageId} delivered to ${payload.destination}`)
        break

      case 'read':
        console.log(`Message ${payload.messageId} read by ${payload.destination}`)
        break

      case 'failed':
        console.error(`Message ${payload.messageId} failed:`, {
          errorCode: payload.errorCode,
          errorMessage: payload.errorMessage,
        })
        // You might want to implement retry logic or alert the user
        break
    }

    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('Aisensy webhook error:', error)
    return NextResponse.json(
      { error: 'Webhook processing failed' },
      { status: 500 }
    )
  }
}

// Aisensy may send a GET request to verify the webhook URL
export async function GET() {
  return NextResponse.json({ status: 'Webhook endpoint active' })
}
