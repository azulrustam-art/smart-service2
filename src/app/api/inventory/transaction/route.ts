import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      itemId,
      type,
      quantity,
      unitPrice,
      notes,
      referenceId,
      createdBy,
    } = body

    if (!itemId || !type || !quantity || !unitPrice || !createdBy) {
      return NextResponse.json(
        { error: 'Item ID, type, quantity, unit price, and created by are required' },
        { status: 400 }
      )
    }

    // Start a transaction to ensure data consistency
    const result = await db.$transaction(async (tx) => {
      // Get current item
      const item = await tx.inventoryItem.findUnique({
        where: { id: itemId },
      })

      if (!item) {
        throw new Error('Item not found')
      }

      // Calculate new quantity
      let newQuantity = item.quantity
      if (type === 'IN') {
        newQuantity += quantity
      } else if (type === 'OUT') {
        newQuantity -= quantity
        if (newQuantity < 0) {
          throw new Error('Insufficient stock')
        }
      } else if (type === 'ADJUSTMENT') {
        newQuantity = quantity
      }

      // Update item quantity
      const updatedItem = await tx.inventoryItem.update({
        where: { id: itemId },
        data: { quantity: newQuantity },
      })

      // Create transaction record
      const transaction = await tx.inventoryTransaction.create({
        data: {
          itemId,
          type,
          quantity,
          unitPrice,
          totalPrice: unitPrice * quantity,
          notes,
          referenceId,
          createdBy,
        },
        include: {
          item: {
            include: {
              category: true,
            },
          },
        },
      })

      return { updatedItem, transaction }
    })

    return NextResponse.json(result, { status: 201 })
  } catch (error: any) {
    console.error('Error processing inventory transaction:', error)
    
    if (error.message === 'Item not found') {
      return NextResponse.json(
        { error: 'Item not found' },
        { status: 404 }
      )
    }

    if (error.message === 'Insufficient stock') {
      return NextResponse.json(
        { error: 'Insufficient stock for this transaction' },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to process inventory transaction' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const itemId = searchParams.get('itemId')
    const type = searchParams.get('type')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const skip = (page - 1) * limit

    const where: any = {}

    if (itemId) {
      where.itemId = itemId
    }

    if (type) {
      where.type = type
    }

    const [transactions, total] = await Promise.all([
      db.inventoryTransaction.findMany({
        where,
        include: {
          item: {
            include: {
              category: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      db.inventoryTransaction.count({ where }),
    ])

    return NextResponse.json({
      transactions,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error('Error fetching inventory transactions:', error)
    return NextResponse.json(
      { error: 'Failed to fetch inventory transactions' },
      { status: 500 }
    )
  }
}