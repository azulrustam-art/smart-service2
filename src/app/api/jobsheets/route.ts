import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const status = searchParams.get('status')
    const priority = searchParams.get('priority')
    const search = searchParams.get('search') || ''
    const skip = (page - 1) * limit

    const where: any = {}

    if (search) {
      where.OR = [
        { ticketNumber: { contains: search, mode: 'insensitive' as const } },
        { customer: { name: { contains: search, mode: 'insensitive' as const } } },
        { vehicle: { make: { contains: search, mode: 'insensitive' as const } } },
        { vehicle: { model: { contains: search, mode: 'insensitive' as const } } },
      ]
    }

    if (status) {
      where.status = status
    }

    if (priority) {
      where.priority = priority
    }

    const [jobsheets, total] = await Promise.all([
      db.jobSheet.findMany({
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
          vehicle: {
            select: {
              id: true,
              make: true,
              model: true,
              year: true,
              licensePlate: true,
            },
          },
          assignedTo: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          _count: {
            select: {
              items: true,
              payments: true,
              invoices: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      db.jobSheet.count({ where }),
    ])

    return NextResponse.json({
      jobsheets,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error('Error fetching jobsheets:', error)
    return NextResponse.json(
      { error: 'Failed to fetch jobsheets' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      customerId,
      vehicleId,
      assignedToId,
      priority,
      estimatedCost,
      estimatedTime,
      customerNotes,
      technicianNotes,
    } = body

    if (!customerId || !vehicleId) {
      return NextResponse.json(
        { error: 'Customer and Vehicle are required' },
        { status: 400 }
      )
    }

    // Generate ticket number
    const ticketCount = await db.jobSheet.count()
    const ticketNumber = `JS-${String(ticketCount + 1).padStart(4, '0')}`

    // For demo purposes, using a default tenant ID
    const tenantId = 'default-tenant-id'

    const jobsheet = await db.jobSheet.create({
      data: {
        ticketNumber,
        customerId,
        vehicleId,
        assignedToId,
        tenantId,
        priority: priority || 'MEDIUM',
        estimatedCost,
        estimatedTime,
        customerNotes,
        technicianNotes,
      },
      include: {
        customer: true,
        vehicle: true,
        assignedTo: true,
      },
    })

    return NextResponse.json(jobsheet, { status: 201 })
  } catch (error: any) {
    console.error('Error creating jobsheet:', error)
    
    if (error.code === 'P2002') {
      return NextResponse.json(
        { error: 'Ticket number already exists' },
        { status: 409 }
      )
    }

    if (error.code === 'P2025') {
      return NextResponse.json(
        { error: 'Customer or Vehicle not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to create jobsheet' },
      { status: 500 }
    )
  }
}