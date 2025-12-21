import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// Admin-only endpoint for tenant management
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const search = searchParams.get('search') || ''
    const skip = (page - 1) * limit

    const where = search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' as const } },
            { email: { contains: search, mode: 'insensitive' as const } },
            { domain: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {}

    const [tenants, total] = await Promise.all([
      db.tenant.findMany({
        where,
        include: {
          _count: {
            select: {
              users: true,
              customers: true,
              jobsheets: true,
              invoices: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      db.tenant.count({ where }),
    ])

    return NextResponse.json({
      tenants,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error('Error fetching tenants:', error)
    return NextResponse.json(
      { error: 'Failed to fetch tenants' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, domain, logo, address, phone, email } = body

    if (!name) {
      return NextResponse.json(
        { error: 'Name is required' },
        { status: 400 }
      )
    }

    const tenant = await db.tenant.create({
      data: {
        name,
        domain,
        logo,
        address,
        phone,
        email,
      },
      include: {
        _count: {
          select: {
            users: true,
            customers: true,
            jobsheets: true,
            invoices: true,
          },
        },
      },
    })

    return NextResponse.json(tenant, { status: 201 })
  } catch (error: any) {
    console.error('Error creating tenant:', error)
    
    if (error.code === 'P2002') {
      return NextResponse.json(
        { error: 'Tenant with this domain already exists' },
        { status: 409 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to create tenant' },
      { status: 500 }
    )
  }
}