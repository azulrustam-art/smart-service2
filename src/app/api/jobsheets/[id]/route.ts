import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const jobsheet = await db.jobSheet.findUnique({
      where: { id: params.id },
      include: {
        customer: true,
        vehicle: true,
        assignedTo: true,
        items: {
          include: {
            service: true,
          },
        },
        payments: true,
        invoices: true,
      },
    })

    if (!jobsheet) {
      return NextResponse.json(
        { error: 'Jobsheet not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(jobsheet)
  } catch (error) {
    console.error('Error fetching jobsheet:', error)
    return NextResponse.json(
      { error: 'Failed to fetch jobsheet' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()
    const {
      status,
      priority,
      assignedToId,
      estimatedCost,
      actualCost,
      estimatedTime,
      actualTime,
      customerNotes,
      technicianNotes,
      completionDate,
    } = body

    const jobsheet = await db.jobSheet.update({
      where: { id: params.id },
      data: {
        status,
        priority,
        assignedToId,
        estimatedCost,
        actualCost,
        estimatedTime,
        actualTime,
        customerNotes,
        technicianNotes,
        completionDate: completionDate ? new Date(completionDate) : null,
      },
      include: {
        customer: true,
        vehicle: true,
        assignedTo: true,
        items: true,
      },
    })

    return NextResponse.json(jobsheet)
  } catch (error: any) {
    console.error('Error updating jobsheet:', error)
    
    if (error.code === 'P2025') {
      return NextResponse.json(
        { error: 'Jobsheet not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to update jobsheet' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await db.jobSheet.delete({
      where: { id: params.id },
    })

    return NextResponse.json({ message: 'Jobsheet deleted successfully' })
  } catch (error: any) {
    console.error('Error deleting jobsheet:', error)
    
    if (error.code === 'P2025') {
      return NextResponse.json(
        { error: 'Jobsheet not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to delete jobsheet' },
      { status: 500 }
    )
  }
}