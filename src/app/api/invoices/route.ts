import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const status = searchParams.get('status')
    const search = searchParams.get('search') || ''
    const skip = (page - 1) * limit

    const where: any = {}

    if (search) {
      where.OR = [
        { invoiceNumber: { contains: search, mode: 'insensitive' as const } },
        { customer: { name: { contains: search, mode: 'insensitive' as const } } },
      ]
    }

    if (status) {
      where.status = status
    }

    const [invoices, total] = await Promise.all([
      db.invoice.findMany({
        where,
        include: {
          customer: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
            },
          },
          jobSheet: {
            select: {
              id: true,
              ticketNumber: true,
            },
          },
          creator: {
            select: {
              id: true,
              name: true,
            },
          },
          items: true,
          payments: true,
          _count: {
            select: {
              items: true,
              payments: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      db.invoice.count({ where }),
    ])

    return NextResponse.json({
      invoices,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error('Error fetching invoices:', error)
    return NextResponse.json(
      { error: 'Failed to fetch invoices' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      customerId,
      jobSheetId,
      items,
      subtotal,
      tax,
      discount,
      dueDate,
      notes,
      createdBy,
    } = body

    if (!customerId || !items || !items.length || !createdBy) {
      return NextResponse.json(
        { error: 'Customer, items, and created by are required' },
        { status: 400 }
      )
    }

    // Calculate total
    const total = subtotal + tax - discount

    // Generate invoice number
    const invoiceCount = await db.invoice.count()
    const invoiceNumber = `INV-${String(invoiceCount + 1).padStart(4, '0')}`

    // For demo purposes, using a default tenant ID
    const tenantId = 'default-tenant-id'

    const invoice = await db.$transaction(async (tx) => {
      // Create invoice
      const newInvoice = await tx.invoice.create({
        data: {
          invoiceNumber,
          customerId,
          jobSheetId,
          subtotal,
          tax,
          discount,
          total,
          dueDate: dueDate ? new Date(dueDate) : null,
          notes,
          tenantId,
          createdBy,
        },
        include: {
          customer: true,
          jobSheet: true,
          creator: true,
        },
      })

      // Create invoice items
      const invoiceItems = await Promise.all(
        items.map((item: any) =>
          tx.invoiceItem.create({
            data: {
              invoiceId: newInvoice.id,
              description: item.description,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              totalPrice: item.totalPrice,
            },
          })
        )
      )

      return {
        ...newInvoice,
        items: invoiceItems,
      }
    })

    return NextResponse.json(invoice, { status: 201 })
  } catch (error: any) {
    console.error('Error creating invoice:', error)
    
    if (error.code === 'P2002') {
      return NextResponse.json(
        { error: 'Invoice number already exists' },
        { status: 409 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to create invoice' },
      { status: 500 }
    )
  }
}