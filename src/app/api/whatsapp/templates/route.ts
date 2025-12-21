import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import ZAI from 'z-ai-web-dev-sdk'

// Initialize ZAI for template generation
let zaiInstance: any = null

async function getZAIInstance() {
  if (!zaiInstance) {
    zaiInstance = await ZAI.create()
  }
  return zaiInstance
}

// Generate WhatsApp template using AI
async function generateTemplate(type: string, businessInfo: any) {
  const zai = await getZAIInstance()
  
  const prompts = {
    JOB_STATUS_UPDATE: `You are a professional workshop service coordinator. Create a WhatsApp message template for updating customers about their vehicle repair status. Include placeholders for customer name, vehicle details, job ticket number, current status, and next steps. Make it professional yet friendly.`,
    
    INVOICE_SENT: `You are a billing coordinator. Create a WhatsApp message template for sending invoices. Include placeholders for customer name, invoice number, total amount, due date, and payment methods. Keep it professional and clear.`,
    
    PAYMENT_REMINDER: `You are a billing assistant. Create a polite WhatsApp message template for payment reminders. Include placeholders for customer name, invoice number, amount due, due date, and payment options. Be gentle but clear.`,
    
    APPOINTMENT_REMINDER: `You are a service scheduler. Create a WhatsApp message template for appointment reminders. Include placeholders for customer name, appointment date, time, service type, and any preparation needed. Make it helpful and friendly.`,
    
    PROMOTION: `You are a marketing coordinator. Create an engaging WhatsApp message template for workshop promotions. Include placeholders for customer name, promotion details, offer validity, and call to action. Make it attractive but professional.`,
    
    WELCOME: `You are a customer service representative. Create a warm WhatsApp message template for welcoming new customers. Include placeholders for customer name, business name, and key services offered. Make it inviting and informative.`
  }

  const systemPrompt = prompts[type] || prompts.JOB_STATUS_UPDATE
  
  const businessContext = `
Business: ${businessInfo.name}
Services: Vehicle repair and maintenance
Contact: ${businessInfo.phone || 'N/A'}
Address: ${businessInfo.address || 'N/A'}
  `

  const completion = await zai.chat.completions.create({
    messages: [
      {
        role: 'assistant',
        content: systemPrompt
      },
      {
        role: 'user',
        content: `Create a WhatsApp message template for this business:\n\n${businessContext}\n\nUse these placeholders: {customer_name}, {vehicle_details}, {job_ticket}, {status}, {next_steps}, {invoice_number}, {amount}, {due_date}, {appointment_date}, {appointment_time}, {service_type}, {promotion_details}, {business_name}, {contact_info}`
      }
    ],
    thinking: { type: 'disabled' }
  })

  return completion.choices[0]?.message?.content || 'Template generation failed'
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type')

    const where = type ? { type } : {}

    const templates = await db.whatsappTemplate.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({
      templates,
      total: templates.length
    })

  } catch (error) {
    console.error('Error fetching WhatsApp templates:', error)
    return NextResponse.json(
      { error: 'Failed to fetch WhatsApp templates' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, type, content, autoGenerate } = body

    if (!name || !type) {
      return NextResponse.json(
        { error: 'Name and type are required' },
        { status: 400 }
      )
    }

    let templateContent = content

    // Auto-generate content if requested
    if (autoGenerate || !content) {
      // Get business info for context
      const businessInfo = {
        name: 'Workshop Pro',
        phone: '+1234567890',
        address: '123 Main St, City, State 12345'
      }

      templateContent = await generateTemplate(type, businessInfo)
    }

    const template = await db.whatsappTemplate.create({
      data: {
        name,
        type,
        content: templateContent,
        isActive: true,
      },
    })

    return NextResponse.json(template, { status: 201 })

  } catch (error: any) {
    console.error('Error creating WhatsApp template:', error)
    
    if (error.code === 'P2002') {
      return NextResponse.json(
        { error: 'Template with this name already exists' },
        { status: 409 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to create WhatsApp template' },
      { status: 500 }
    )
  }
}