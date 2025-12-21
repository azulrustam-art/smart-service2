import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// Automation triggers for WhatsApp messages
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { trigger, data } = body

    switch (trigger) {
      case 'JOB_STATUS_CHANGED':
        await handleJobStatusChange(data)
        break
      
      case 'INVOICE_CREATED':
        await handleInvoiceCreated(data)
        break
      
      case 'PAYMENT_DUE':
        await handlePaymentDue(data)
        break
      
      case 'APPOINTMENT_SCHEDULED':
        await handleAppointmentScheduled(data)
        break
      
      case 'LOW_STOCK':
        await handleLowStock(data)
        break
      
      default:
        return NextResponse.json(
          { error: 'Unknown trigger type' },
          { status: 400 }
        )
    }

    return NextResponse.json({
      success: true,
      message: `Automation trigger ${trigger} processed successfully`
    })

  } catch (error) {
    console.error('Error processing automation trigger:', error)
    return NextResponse.json(
      { error: 'Failed to process automation trigger' },
      { status: 500 }
    )
  }
}

async function handleJobStatusChange(data: any) {
  const { jobSheetId, oldStatus, newStatus } = data

  // Get job sheet details
  const jobSheet = await db.jobSheet.findUnique({
    where: { id: jobSheetId },
    include: {
      customer: true,
      vehicle: true,
      assignedTo: true
    }
  })

  if (!jobSheet || !jobSheet.customer.phone) {
    return
  }

  // Send WhatsApp notification for status changes
  const response = await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/whatsapp`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      type: 'JOB_STATUS_UPDATE',
      customerId: jobSheet.customerId,
      jobSheetId: jobSheet.id,
    }),
  })

  if (!response.ok) {
    console.error('Failed to send job status WhatsApp notification')
  }
}

async function handleInvoiceCreated(data: any) {
  const { invoiceId } = data

  // Get invoice details
  const invoice = await db.invoice.findUnique({
    where: { id: invoiceId },
    include: {
      customer: true
    }
  })

  if (!invoice || !invoice.customer.phone || invoice.whatsappSent) {
    return
  }

  // Send WhatsApp notification for new invoice
  const response = await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/whatsapp`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      type: 'INVOICE_SENT',
      customerId: invoice.customerId,
      invoiceId: invoice.id,
    }),
  })

  if (!response.ok) {
    console.error('Failed to send invoice WhatsApp notification')
  }
}

async function handlePaymentDue(data: any) {
  const { invoiceId } = data

  // Get invoice details
  const invoice = await db.invoice.findUnique({
    where: { id: invoiceId },
    include: {
      customer: true
    }
  })

  if (!invoice || !invoice.customer.phone || invoice.status === 'PAID') {
    return
  }

  // Send WhatsApp payment reminder
  const response = await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/whatsapp`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      type: 'PAYMENT_REMINDER',
      customerId: invoice.customerId,
      invoiceId: invoice.id,
    }),
  })

  if (!response.ok) {
    console.error('Failed to send payment reminder WhatsApp notification')
  }
}

async function handleAppointmentScheduled(data: any) {
  const { customerId, appointmentData } = data

  // Get customer details
  const customer = await db.customer.findUnique({
    where: { id: customerId }
  })

  if (!customer || !customer.phone) {
    return
  }

  // Send WhatsApp appointment reminder
  const response = await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/whatsapp`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      type: 'APPOINTMENT_REMINDER',
      customerId: customerId,
      customMessage: `Hi ${customer.name}! Your appointment is scheduled for ${appointmentData.date} at ${appointmentData.time}. Please arrive 10 minutes early. See you soon!`,
    }),
  })

  if (!response.ok) {
    console.error('Failed to send appointment WhatsApp notification')
  }
}

async function handleLowStock(data: any) {
  const { itemId, currentStock, minStock } = data

  // Get item details
  const item = await db.inventoryItem.findUnique({
    where: { id: itemId },
    include: {
      category: true
    }
  })

  if (!item) {
    return
  }

  // Get admin users to notify
  const adminUsers = await db.user.findMany({
    where: {
      role: { in: ['ADMIN', 'MANAGER'] },
      isActive: true
    }
  })

  // In a real implementation, you would send notifications to admin users
  // For now, we'll just log the low stock alert
  console.log(`LOW STOCK ALERT: ${item.name} (SKU: ${item.sku}) - Current: ${currentStock}, Min: ${minStock}`)
  
  // You could integrate with email, SMS, or internal notification systems here
}

// Get automation rules
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type')

    // Mock automation rules - in production, these would be stored in the database
    const automationRules = [
      {
        id: 'auto-1',
        name: 'Job Status Update',
        trigger: 'JOB_STATUS_CHANGED',
        action: 'SEND_WHATSAPP',
        enabled: true,
        conditions: {
          statuses: ['IN_PROGRESS', 'COMPLETED', 'WAITING_PARTS']
        }
      },
      {
        id: 'auto-2',
        name: 'Invoice Notification',
        trigger: 'INVOICE_CREATED',
        action: 'SEND_WHATSAPP',
        enabled: true,
        conditions: {
          minAmount: 0
        }
      },
      {
        id: 'auto-3',
        name: 'Payment Reminder',
        trigger: 'PAYMENT_DUE',
        action: 'SEND_WHATSAPP',
        enabled: true,
        conditions: {
          daysBeforeDue: 3
        }
      },
      {
        id: 'auto-4',
        name: 'Low Stock Alert',
        trigger: 'LOW_STOCK',
        action: 'NOTIFY_ADMIN',
        enabled: true,
        conditions: {
          threshold: 0
        }
      }
    ]

    let filteredRules = automationRules
    
    if (type) {
      filteredRules = filteredRules.filter(rule => rule.trigger === type)
    }

    return NextResponse.json({
      rules: filteredRules,
      total: filteredRules.length
    })

  } catch (error) {
    console.error('Error fetching automation rules:', error)
    return NextResponse.json(
      { error: 'Failed to fetch automation rules' },
      { status: 500 }
    )
  }
}