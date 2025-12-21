import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import ZAI from 'z-ai-web-dev-sdk'

// Initialize ZAI for message generation
let zaiInstance: any = null

async function getZAIInstance() {
  if (!zaiInstance) {
    zaiInstance = await ZAI.create()
  }
  return zaiInstance
}

// Generate personalized WhatsApp message using AI
async function generateWhatsAppMessage(templateType: string, customerData: any, jobData?: any) {
  const zai = await getZAIInstance()
  
  const prompts = {
    JOB_STATUS_UPDATE: `You are a professional workshop service coordinator. Generate a friendly WhatsApp message to update a customer about their vehicle repair status. Include the job ticket number, current status, and next steps. Keep it concise and professional.`,
    
    INVOICE_SENT: `You are a billing coordinator. Generate a polite WhatsApp message to inform a customer that their invoice has been sent. Include the invoice number, total amount, and payment due date. Keep it professional and friendly.`,
    
    PAYMENT_REMINDER: `You are a billing assistant. Generate a gentle payment reminder WhatsApp message. Include the invoice number, amount due, and payment methods available. Be polite but clear about the payment deadline.`,
    
    APPOINTMENT_REMINDER: `You are a service scheduler. Generate a WhatsApp message to remind a customer about their upcoming appointment. Include the date, time, and any preparation needed. Keep it friendly and helpful.`,
    
    PROMOTION: `You are a marketing coordinator. Generate an attractive WhatsApp message for a workshop promotion. Include the offer details, benefits, and call to action. Make it engaging but not spammy.`
  }

  const systemPrompt = prompts[templateType] || prompts.JOB_STATUS_UPDATE
  
  let userData = `Customer: ${customerData.name}`
  if (customerData.vehicle) {
    userData += `\nVehicle: ${customerData.vehicle.make} ${customerData.vehicle.model} (${customerData.vehicle.year})`
  }
  
  if (jobData) {
    userData += `\nJob Ticket: ${jobData.ticketNumber}\nStatus: ${jobData.status}\n${jobData.technicianNotes ? `Notes: ${jobData.technicianNotes}` : ''}`
  }

  const completion = await zai.chat.completions.create({
    messages: [
      {
        role: 'assistant',
        content: systemPrompt
      },
      {
        role: 'user',
        content: `Generate a WhatsApp message with this customer data:\n\n${userData}`
      }
    ],
    thinking: { type: 'disabled' }
  })

  return completion.choices[0]?.message?.content || 'Message generation failed'
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { type, customerId, jobSheetId, invoiceId, customMessage } = body

    if (!type || !customerId) {
      return NextResponse.json(
        { error: 'Type and customer ID are required' },
        { status: 400 }
      )
    }

    // Get customer data
    const customer = await db.customer.findUnique({
      where: { id: customerId },
      include: {
        vehicles: true
      }
    })

    if (!customer) {
      return NextResponse.json(
        { error: 'Customer not found' },
        { status: 404 }
      )
    }

    let jobData = null
    let invoiceData = null

    // Get related data based on type
    if (jobSheetId) {
      jobData = await db.jobSheet.findUnique({
        where: { id: jobSheetId },
        include: {
          vehicle: true,
          assignedTo: true
        }
      })
    }

    if (invoiceId) {
      invoiceData = await db.invoice.findUnique({
        where: { id: invoiceId },
        include: {
          customer: true
        }
      })
    }

    // Generate message
    let message = customMessage
    if (!message) {
      message = await generateWhatsAppMessage(type, customer, jobData)
    }

    // In a real implementation, you would integrate with WhatsApp Business API here
    // For now, we'll simulate the WhatsApp send and log the message
    
    const whatsappRecord = {
      id: `WA-${Date.now()}`,
      customerId,
      customerPhone: customer.phone,
      customerName: customer.name,
      type,
      message,
      jobSheetId,
      invoiceId,
      status: 'sent',
      sentAt: new Date(),
      // In real implementation, this would include WhatsApp API response
      apiResponse: {
        messageId: `msg_${Date.now()}`,
        status: 'sent'
      }
    }

    // Update invoice WhatsApp sent status if applicable
    if (type === 'INVOICE_SENT' && invoiceId) {
      await db.invoice.update({
        where: { id: invoiceId },
        data: { whatsappSent: true }
      })
    }

    // Log the WhatsApp message (in production, you'd save to a dedicated table)
    console.log('WhatsApp Message Sent:', whatsappRecord)

    return NextResponse.json({
      success: true,
      message: 'WhatsApp message sent successfully',
      data: whatsappRecord
    })

  } catch (error) {
    console.error('Error sending WhatsApp message:', error)
    return NextResponse.json(
      { error: 'Failed to send WhatsApp message' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const customerId = searchParams.get('customerId')
    const type = searchParams.get('type')

    // In a real implementation, you'd fetch from a WhatsApp messages table
    // For now, return mock data
    const mockMessages = [
      {
        id: 'WA-001',
        customerId: 'customer-1',
        customerName: 'John Doe',
        type: 'JOB_STATUS_UPDATE',
        message: 'Hi John! Your vehicle (Toyota Camry) repair is now in progress. Estimated completion: Today 5PM. Job Ticket: JS-0001',
        status: 'sent',
        sentAt: new Date('2024-01-15T10:00:00Z')
      },
      {
        id: 'WA-002',
        customerId: 'customer-2',
        customerName: 'Jane Smith',
        type: 'INVOICE_SENT',
        message: 'Hi Jane! Your invoice INV-0002 for $180.50 has been sent. Payment due by Jan 30, 2024. Thank you!',
        status: 'sent',
        sentAt: new Date('2024-01-14T14:30:00Z')
      }
    ]

    let filteredMessages = mockMessages
    
    if (customerId) {
      filteredMessages = filteredMessages.filter(msg => msg.customerId === customerId)
    }
    
    if (type) {
      filteredMessages = filteredMessages.filter(msg => msg.type === type)
    }

    return NextResponse.json({
      messages: filteredMessages,
      total: filteredMessages.length
    })

  } catch (error) {
    console.error('Error fetching WhatsApp messages:', error)
    return NextResponse.json(
      { error: 'Failed to fetch WhatsApp messages' },
      { status: 500 }
    )
  }
}