import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const search = searchParams.get('search') || ''
    const lowStock = searchParams.get('lowStock') === 'true'
    const skip = (page - 1) * limit

    const where: any = {}

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' as const } },
        { sku: { contains: search, mode: 'insensitive' as const } },
        { barcode: { contains: search, mode: 'insensitive' as const } },
      ]
    }

    if (lowStock) {
      where.quantity = {
        lte: db.inventoryItem.fields.minStock,
      }
    }

    const [items, total] = await Promise.all([
      db.inventoryItem.findMany({
        where,
        include: {
          category: {
            select: {
              id: true,
              name: true,
              type: true,
            },
          },
          _count: {
            select: {
              transactions: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      db.inventoryItem.count({ where }),
    ])

    return NextResponse.json({
      items,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error('Error fetching inventory:', error)
    return NextResponse.json(
      { error: 'Failed to fetch inventory' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      name,
      description,
      sku,
      barcode,
      categoryId,
      quantity,
      minStock,
      maxStock,
      unitPrice,
      sellingPrice,
      supplier,
      location,
    } = body

    if (!name || !categoryId || !unitPrice || !sellingPrice) {
      return NextResponse.json(
        { error: 'Name, category, unit price, and selling price are required' },
        { status: 400 }
      )
    }

    // For demo purposes, using a default tenant ID
    const tenantId = 'default-tenant-id'

    const item = await db.inventoryItem.create({
      data: {
        name,
        description,
        sku,
        barcode,
        categoryId,
        quantity: quantity || 0,
        minStock: minStock || 0,
        maxStock,
        unitPrice,
        sellingPrice,
        supplier,
        location,
        tenantId,
      },
      include: {
        category: true,
      },
    })

    return NextResponse.json(item, { status: 201 })
  } catch (error: any) {
    console.error('Error creating inventory item:', error)
    
    if (error.code === 'P2002') {
      return NextResponse.json(
        { error: 'Item with this SKU or barcode already exists' },
        { status: 409 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to create inventory item' },
      { status: 500 }
    )
  }
}