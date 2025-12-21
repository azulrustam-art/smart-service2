import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const status = searchParams.get('status')
    const method = searchParams.get('method')
    const search = searchParams.get('search') || ''
    const skip = (page - 1) * limit

    const where: any = {}

    if (search) {
      where.OR = [
        { transactionId: { contains: search, mode: 'insensitive' as const } },
        { customer: { name: { contains: search, mode: 'insensitive' as const } } },
      ]
    }

    if (status) {
      where.status = status
    }

    if (method) {
      where.method = method
    }

    const [payments, total] = await Promise.all([
      db.payment.findMany({
        where,
        include: {
          customer: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          invoice: {
            select: {
              id: true,
              invoiceNumber: true,
            },
          },
          jobSheet: {
            select: {
              id: true,
              ticketNumber: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      db.payment.count({ where }),
    ])

    return NextResponse.json({
      payments,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error('Error fetching payments:', error)
    return NextResponse.json(
      { error: 'Failed to fetch payments' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      invoiceId,
      jobSheetId,
      customerId,
      amount,
      method,
      notes,
      transactionId,
      processedBy,
    } = body

    if (!customerId || !amount || !method || !processedBy) {
      return NextResponse.json(
        { error: 'Customer, amount, method, and processed by are required' },
        { status: 400 }
      )
    }

    // For demo purposes, using a default tenant ID
    const tenantId = 'default-tenant-id'

    const payment = await db.payment.create({
      data: {
        invoiceId,
        jobSheetId,
        customerId,
        amount,
        method,
        notes,
        transactionId,
        processedBy,
        tenantId,
        status: 'COMPLETED',
      },
      include: {
        customer: true,
        invoice: true,
        jobSheet: true,
      },
    })

    // Update invoice status if fully paid
    if (invoiceId) {
      const invoice = await db.invoice.findUnique({
        where: { id: invoiceId },
        include: {
          payments: true,
        },
      })

      if (invoice) {
        const totalPaid = invoice.payments.reduce(
          (sum, p) => sum + Number(p.amount),
          0
        )

        if (totalPaid >= Number(invoice.total)) {
          await db.invoice.update({
            where: { id: invoiceId },
            data: {
              status: 'PAID',
              paidDate: new Date(),
            },
          })
        }
      }
    }

    return NextResponse.json(payment, { status: 201 })
  } catch (error: any) {
    console.error('Error creating payment:', error)
    
    if (error.code === 'P2002') {
      return NextResponse.json(
        { error: 'Transaction ID already exists' },
        { status: 409 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to create payment' },
      { status: 500 }
    )
  }
}