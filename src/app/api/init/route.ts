import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST() {
  try {
    console.log('Initializing database with sample data...')

    // Create default tenant
    const tenant = await db.tenant.upsert({
      where: { id: 'default-tenant-id' },
      update: {},
      create: {
        id: 'default-tenant-id',
        name: 'Default Workshop',
        email: 'info@workshop.com',
        phone: '+1234567890',
        address: '123 Main St, City, State 12345',
      },
    })

    console.log('Created tenant:', tenant.name)

    // Create categories
    const serviceCategory = await db.category.create({
      data: {
        name: 'Services',
        description: 'Repair and maintenance services',
        type: 'SERVICE',
        tenantId: tenant.id,
      },
    })

    const partsCategory = await db.category.create({
      data: {
        name: 'Parts',
        description: 'Spare parts and components',
        type: 'PART',
        tenantId: tenant.id,
      },
    })

    console.log('Created categories')

    // Create sample users
    const adminUser = await db.user.create({
      data: {
        email: 'admin@workshop.com',
        name: 'Admin User',
        password: 'password123', // In production, this should be hashed
        role: 'ADMIN',
        tenantId: tenant.id,
      },
    })

    const technicianUser = await db.user.create({
      data: {
        email: 'tech@workshop.com',
        name: 'John Technician',
        password: 'password123',
        role: 'TECHNICIAN',
        tenantId: tenant.id,
      },
    })

    console.log('Created users')

    // Create sample customers
    const customer1 = await db.customer.create({
      data: {
        name: 'John Doe',
        email: 'john.doe@example.com',
        phone: '+1234567890',
        address: '456 Oak Ave, Town, State 67890',
        tenantId: tenant.id,
      },
    })

    const customer2 = await db.customer.create({
      data: {
        name: 'Jane Smith',
        email: 'jane.smith@example.com',
        phone: '+1234567891',
        address: '789 Pine St, Village, State 11111',
        tenantId: tenant.id,
      },
    })

    console.log('Created customers')

    // Create vehicles
    const vehicle1 = await db.vehicle.create({
      data: {
        make: 'Toyota',
        model: 'Camry',
        year: 2020,
        vin: '1HGBH41JXMN109186',
        licensePlate: 'ABC-123',
        mileage: 45000,
        color: 'Silver',
        customerId: customer1.id,
      },
    })

    const vehicle2 = await db.vehicle.create({
      data: {
        make: 'Honda',
        model: 'Civic',
        year: 2019,
        vin: '2HGBH41JXMN109187',
        licensePlate: 'XYZ-789',
        mileage: 38000,
        color: 'Blue',
        customerId: customer2.id,
      },
    })

    console.log('Created vehicles')

    // Create services
    const oilChange = await db.service.create({
      data: {
        name: 'Oil Change',
        description: 'Full synthetic oil change service',
        price: 49.99,
        duration: 30,
        categoryId: serviceCategory.id,
      },
    })

    const brakeService = await db.service.create({
      data: {
        name: 'Brake Service',
        description: 'Complete brake inspection and service',
        price: 199.99,
        duration: 120,
        categoryId: serviceCategory.id,
      },
    })

    console.log('Created services')

    // Create inventory items
    const engineOil = await db.inventoryItem.create({
      data: {
        name: 'Engine Oil 5W-30',
        description: 'Full synthetic engine oil',
        sku: 'EO-001',
        quantity: 12,
        minStock: 5,
        unitPrice: 6.99,
        sellingPrice: 8.99,
        categoryId: partsCategory.id,
        tenantId: tenant.id,
      },
    })

    const oilFilter = await db.inventoryItem.create({
      data: {
        name: 'Oil Filter',
        description: 'High-quality oil filter',
        sku: 'OF-002',
        quantity: 8,
        minStock: 10,
        unitPrice: 9.99,
        sellingPrice: 12.99,
        categoryId: partsCategory.id,
        tenantId: tenant.id,
      },
    })

    console.log('Created inventory items')

    // Create a sample job sheet
    const jobSheet = await db.jobSheet.create({
      data: {
        ticketNumber: 'JS-0001',
        customerId: customer1.id,
        vehicleId: vehicle1.id,
        assignedToId: technicianUser.id,
        tenantId: tenant.id,
        status: 'IN_PROGRESS',
        priority: 'MEDIUM',
        estimatedCost: 149.99,
        estimatedTime: 60,
        customerNotes: 'Customer reports unusual noise when braking',
        technicianNotes: 'Inspected brakes - pads need replacement',
      },
    })

    // Add job items
    await db.jobItem.create({
      data: {
        jobSheetId: jobSheet.id,
        serviceId: brakeService.id,
        description: 'Front Brake Pad Replacement',
        quantity: 1,
        unitPrice: 199.99,
        totalPrice: 199.99,
        itemType: 'SERVICE',
      },
    })

    console.log('Created job sheet')

    // Create a sample invoice
    const invoice = await db.invoice.create({
      data: {
        invoiceNumber: 'INV-0001',
        customerId: customer1.id,
        jobSheetId: jobSheet.id,
        subtotal: 199.99,
        tax: 16.00,
        discount: 0,
        total: 215.99,
        status: 'SENT',
        tenantId: tenant.id,
        createdBy: adminUser.id,
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
      },
    })

    // Add invoice items
    await db.invoiceItem.create({
      data: {
        invoiceId: invoice.id,
        description: 'Front Brake Pad Replacement',
        quantity: 1,
        unitPrice: 199.99,
        totalPrice: 199.99,
      },
    })

    console.log('Created invoice')

    // Create a sample payment
    await db.payment.create({
      data: {
        invoiceId: invoice.id,
        customerId: customer1.id,
        amount: 215.99,
        method: 'CARD',
        status: 'COMPLETED',
        transactionId: 'TXN-001',
        processedBy: adminUser.id,
        tenantId: tenant.id,
      },
    })

    console.log('Created payment')

    return NextResponse.json({
      message: 'Database initialized successfully!',
      data: {
        tenant: tenant.name,
        users: 2,
        customers: 2,
        vehicles: 2,
        services: 2,
        inventoryItems: 2,
        jobSheets: 1,
        invoices: 1,
        payments: 1,
      },
    })
  } catch (error: any) {
    console.error('Error initializing database:', error)
    return NextResponse.json(
      { error: 'Failed to initialize database', details: error.message },
      { status: 500 }
    )
  }
}