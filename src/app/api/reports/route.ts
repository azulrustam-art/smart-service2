import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import ZAI from 'z-ai-web-dev-sdk'

// Initialize ZAI for report analysis
let zaiInstance: any = null

async function getZAIInstance() {
  if (!zaiInstance) {
    zaiInstance = await ZAI.create()
  }
  return zaiInstance
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const format = searchParams.get('format') || 'json'

    let reportData: any = {}

    switch (type) {
      case 'SALES':
        reportData = await generateSalesReport(startDate, endDate)
        break
      
      case 'INVENTORY':
        reportData = await generateInventoryReport()
        break
      
      case 'CUSTOMER':
        reportData = await generateCustomerReport(startDate, endDate)
        break
      
      case 'STAFF_PERFORMANCE':
        reportData = await generateStaffPerformanceReport(startDate, endDate)
        break
      
      case 'FINANCIAL':
        reportData = await generateFinancialReport(startDate, endDate)
        break
      
      case 'JOBSHEET':
        reportData = await generateJobsheetReport(startDate, endDate)
        break
      
      default:
        return NextResponse.json(
          { error: 'Invalid report type' },
          { status: 400 }
        )
    }

    // Generate AI insights for the report
    const insights = await generateReportInsights(type, reportData)

    // Save report to database
    const report = await db.report.create({
      data: {
        name: `${type} Report`,
        type: type as any,
        parameters: { startDate, endDate, format },
        data: { ...reportData, insights },
        generatedBy: 'system', // In production, this would be the user ID
        tenantId: 'default-tenant-id',
      },
    })

    // Format response based on requested format
    if (format === 'csv') {
      return generateCSVResponse(reportData, type)
    }

    return NextResponse.json({
      report: {
        id: report.id,
        name: report.name,
        type: report.type,
        generatedAt: report.createdAt,
        data: report.data,
      }
    })

  } catch (error) {
    console.error('Error generating report:', error)
    return NextResponse.json(
      { error: 'Failed to generate report' },
      { status: 500 }
    )
  }
}

async function generateSalesReport(startDate?: string, endDate?: string) {
  const dateFilter = {
    createdAt: {
      gte: startDate ? new Date(startDate) : undefined,
      lte: endDate ? new Date(endDate) : undefined,
    },
  }

  // Remove undefined values
  Object.keys(dateFilter.createdAt).forEach(key => 
    dateFilter.createdAt[key] === undefined && delete dateFilter.createdAt[key]
  )

  const [invoices, payments, totalRevenue, totalInvoices] = await Promise.all([
    db.invoice.findMany({
      where: dateFilter,
      include: {
        customer: true,
        items: true,
      },
    }),
    db.payment.findMany({
      where: dateFilter,
      include: {
        customer: true,
      },
    }),
    db.invoice.aggregate({
      where: dateFilter,
      _sum: { total: true },
    }),
    db.invoice.count({
      where: dateFilter,
    }),
  ])

  // Monthly sales data
  const monthlySales = await db.$queryRaw`
    SELECT 
      strftime('%Y-%m', createdAt) as month,
      COUNT(*) as invoice_count,
      SUM(total) as revenue
    FROM invoices 
    WHERE createdAt >= ${startDate || '1970-01-01'}
    AND createdAt <= ${endDate || '2100-12-31'}
    GROUP BY strftime('%Y-%m', createdAt)
    ORDER BY month
  ` as Array<{ month: string; invoice_count: number; revenue: number }>

  // Top customers by revenue
  const topCustomers = await db.$queryRaw`
    SELECT 
      c.name,
      c.email,
      COUNT(i.id) as invoice_count,
      SUM(i.total) as total_revenue
    FROM customers c
    JOIN invoices i ON c.id = i.customerId
    WHERE i.createdAt >= ${startDate || '1970-01-01'}
    AND i.createdAt <= ${endDate || '2100-12-31'}
    GROUP BY c.id
    ORDER BY total_revenue DESC
    LIMIT 10
  ` as Array<{ name: string; email: string; invoice_count: number; total_revenue: number }>

  return {
    summary: {
      totalRevenue: totalRevenue._sum.total || 0,
      totalInvoices,
      averageInvoiceValue: totalInvoices > 0 ? (totalRevenue._sum.total || 0) / totalInvoices : 0,
    },
    monthlySales,
    topCustomers,
    recentInvoices: invoices.slice(0, 10),
    paymentMethods: payments.reduce((acc, payment) => {
      acc[payment.method] = (acc[payment.method] || 0) + Number(payment.amount)
      return acc
    }, {} as Record<string, number>),
  }
}

async function generateInventoryReport() {
  const [items, lowStockItems, totalValue, categories] = await Promise.all([
    db.inventoryItem.findMany({
      include: {
        category: true,
        _count: {
          select: {
            transactions: true,
          },
        },
      },
    }),
    db.inventoryItem.findMany({
      where: {
        quantity: {
          lte: db.inventoryItem.fields.minStock,
        },
      },
      include: {
        category: true,
      },
    }),
    db.inventoryItem.aggregate({
      _sum: { quantity: true },
    }),
    db.category.findMany({
      where: {
        type: 'PART',
      },
      include: {
        _count: {
          select: {
            inventory: true,
          },
        },
      },
    }),
  ])

  const categoryBreakdown = await db.$queryRaw`
    SELECT 
      c.name as category_name,
      COUNT(i.id) as item_count,
      SUM(i.quantity) as total_quantity,
      SUM(i.quantity * i.sellingPrice) as total_value
    FROM categories c
    LEFT JOIN inventory_items i ON c.id = i.categoryId
    WHERE c.type = 'PART'
    GROUP BY c.id
    ORDER BY total_value DESC
  ` as Array<{ category_name: string; item_count: number; total_quantity: number; total_value: number }>

  return {
    summary: {
      totalItems: items.length,
      lowStockItems: lowStockItems.length,
      totalQuantity: totalValue._sum.quantity || 0,
      totalCategories: categories.length,
    },
    lowStockItems,
    categoryBreakdown,
    topValueItems: items
      .sort((a, b) => (b.quantity * b.sellingPrice) - (a.quantity * a.sellingPrice))
      .slice(0, 10),
    recentTransactions: await db.inventoryTransaction.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: {
        item: {
          include: {
            category: true,
          },
        },
      },
    }),
  }
}

async function generateCustomerReport(startDate?: string, endDate?: string) {
  const dateFilter = {
    createdAt: {
      gte: startDate ? new Date(startDate) : undefined,
      lte: endDate ? new Date(endDate) : undefined,
    },
  }

  const [customers, newCustomers, totalCustomers] = await Promise.all([
    db.customer.findMany({
      include: {
        vehicles: true,
        _count: {
          select: {
            jobsheets: true,
            invoices: true,
          },
        },
      },
    }),
    db.customer.count({
      where: dateFilter,
    }),
    db.customer.count(),
  ])

  // Customer acquisition by month
  const acquisitionByMonth = await db.$queryRaw`
    SELECT 
      strftime('%Y-%m', createdAt) as month,
      COUNT(*) as new_customers
    FROM customers 
    WHERE createdAt >= ${startDate || '1970-01-01'}
    AND createdAt <= ${endDate || '2100-12-31'}
    GROUP BY strftime('%Y-%m', createdAt)
    ORDER BY month
  ` as Array<{ month: string; new_customers: number }>

  // Top customers by jobs
  const topCustomersByJobs = await db.$queryRaw`
    SELECT 
      c.name,
      c.email,
      COUNT(js.id) as total_jobs,
      SUM(js.actualCost) as total_spent
    FROM customers c
    LEFT JOIN jobsheets js ON c.id = js.customerId
    GROUP BY c.id
    ORDER BY total_jobs DESC
    LIMIT 10
  ` as Array<{ name: string; email: string; total_jobs: number; total_spent: number }>

  return {
    summary: {
      totalCustomers,
      newCustomers,
      averageJobsPerCustomer: customers.length > 0 ? 
        customers.reduce((sum, c) => sum + c._count.jobsheets, 0) / customers.length : 0,
    },
    acquisitionByMonth,
    topCustomersByJobs,
    customerStats: {
      withVehicles: customers.filter(c => c.vehicles.length > 0).length,
      withJobs: customers.filter(c => c._count.jobsheets > 0).length,
      withInvoices: customers.filter(c => c._count.invoices > 0).length,
    },
  }
}

async function generateStaffPerformanceReport(startDate?: string, endDate?: string) {
  const dateFilter = {
    createdAt: {
      gte: startDate ? new Date(startDate) : undefined,
      lte: endDate ? new Date(endDate) : undefined,
    },
  }

  const [users, jobSheets] = await Promise.all([
    db.user.findMany({
      where: {
        role: { in: ['TECHNICIAN', 'STAFF'] },
      },
    }),
    db.jobSheet.findMany({
      where: dateFilter,
      include: {
        assignedTo: true,
        items: true,
      },
    }),
  ])

  // Staff performance metrics
  const staffPerformance = await db.$queryRaw`
    SELECT 
      u.name,
      u.role,
      COUNT(js.id) as total_jobs,
      AVG(js.actualTime) as avg_completion_time,
      SUM(js.actualCost) as total_revenue
    FROM users u
    LEFT JOIN jobsheets js ON u.id = js.assignedToId
    WHERE js.createdAt >= ${startDate || '1970-01-01'}
    AND js.createdAt <= ${endDate || '2100-12-31'}
    GROUP BY u.id
    ORDER BY total_jobs DESC
  ` as Array<{ name: string; role: string; total_jobs: number; avg_completion_time: number; total_revenue: number }>

  return {
    summary: {
      totalStaff: users.length,
      activeStaff: staffPerformance.length,
      totalJobsCompleted: jobSheets.filter(js => js.status === 'COMPLETED').length,
    },
    staffPerformance,
    jobStatusBreakdown: jobSheets.reduce((acc, job) => {
      acc[job.status] = (acc[job.status] || 0) + 1
      return acc
    }, {} as Record<string, number>),
  }
}

async function generateFinancialReport(startDate?: string, endDate?: string) {
  const dateFilter = {
    createdAt: {
      gte: startDate ? new Date(startDate) : undefined,
      lte: endDate ? new Date(endDate) : undefined,
    },
  }

  const [invoices, payments, expenses] = await Promise.all([
    db.invoice.findMany({
      where: dateFilter,
    }),
    db.payment.findMany({
      where: dateFilter,
    }),
    // Mock expenses - in production, this would come from an expenses table
    [],
  ])

  const totalRevenue = invoices.reduce((sum, inv) => sum + Number(inv.total), 0)
  const totalPaid = payments.reduce((sum, pay) => sum + Number(pay.amount), 0)
  const outstanding = totalRevenue - totalPaid

  return {
    summary: {
      totalRevenue,
      totalPaid,
      outstanding,
      profit: totalPaid - 0, // Subtract expenses when available
    },
    revenueByMonth: await db.$queryRaw`
      SELECT 
        strftime('%Y-%m', createdAt) as month,
        SUM(total) as revenue
      FROM invoices 
      WHERE createdAt >= ${startDate || '1970-01-01'}
      AND createdAt <= ${endDate || '2100-12-31'}
      GROUP BY strftime('%Y-%m', createdAt)
      ORDER BY month
    ` as Array<{ month: string; revenue: number }>,
    paymentBreakdown: payments.reduce((acc, payment) => {
      acc[payment.method] = (acc[payment.method] || 0) + Number(payment.amount)
      return acc
    }, {} as Record<string, number>),
  }
}

async function generateJobsheetReport(startDate?: string, endDate?: string) {
  const dateFilter = {
    createdAt: {
      gte: startDate ? new Date(startDate) : undefined,
      lte: endDate ? new Date(endDate) : undefined,
    },
  }

  const [jobSheets, services] = await Promise.all([
    db.jobSheet.findMany({
      where: dateFilter,
      include: {
        customer: true,
        vehicle: true,
        assignedTo: true,
        items: {
          include: {
            service: true,
          },
        },
      },
    }),
    db.service.findMany({
      include: {
        _count: {
          select: {
            jobItems: true,
          },
        },
      },
    }),
  ])

  return {
    summary: {
      totalJobs: jobSheets.length,
      completedJobs: jobSheets.filter(js => js.status === 'COMPLETED').length,
      inProgressJobs: jobSheets.filter(js => js.status === 'IN_PROGRESS').length,
      pendingJobs: jobSheets.filter(js => js.status === 'PENDING').length,
    },
    statusBreakdown: jobSheets.reduce((acc, job) => {
      acc[job.status] = (acc[job.status] || 0) + 1
      return acc
    }, {} as Record<string, number>),
    priorityBreakdown: jobSheets.reduce((acc, job) => {
      acc[job.priority] = (acc[job.priority] || 0) + 1
      return acc
    }, {} as Record<string, number>),
    topServices: services
      .sort((a, b) => b._count.jobItems - a._count.jobItems)
      .slice(0, 10),
    recentJobs: jobSheets.slice(0, 10),
  }
}

async function generateReportInsights(type: string, data: any) {
  const zai = await getZAIInstance()
  
  const prompts = {
    SALES: 'You are a business analyst. Analyze this sales data and provide key insights, trends, and recommendations for improving sales performance.',
    INVENTORY: 'You are an inventory manager. Analyze this inventory data and provide insights about stock levels, low stock items, and recommendations for inventory optimization.',
    CUSTOMER: 'You are a customer relationship manager. Analyze this customer data and provide insights about customer behavior, acquisition trends, and retention strategies.',
    STAFF_PERFORMANCE: 'You are an HR manager. Analyze this staff performance data and provide insights about productivity, efficiency, and areas for improvement.',
    FINANCIAL: 'You are a financial analyst. Analyze this financial data and provide insights about revenue, profitability, and financial health indicators.',
    JOBSHEET: 'You are an operations manager. Analyze this jobsheet data and provide insights about workflow efficiency, completion rates, and process improvements.',
  }

  const completion = await zai.chat.completions.create({
    messages: [
      {
        role: 'assistant',
        content: prompts[type] || prompts.SALES
      },
      {
        role: 'user',
        content: `Analyze this ${type.toLowerCase()} data and provide 3-5 key insights with actionable recommendations:\n\n${JSON.stringify(data, null, 2)}`
      }
    ],
    thinking: { type: 'disabled' }
  })

  return completion.choices[0]?.message?.content || 'Insights generation failed'
}

function generateCSVResponse(data: any, type: string) {
  // Convert data to CSV format
  const csvContent = convertToCSV(data)
  
  return new NextResponse(csvContent, {
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="${type.toLowerCase()}_report_${new Date().toISOString().split('T')[0]}.csv"`,
    },
  })
}

function convertToCSV(data: any): string {
  // Simple CSV conversion - in production, you'd want a more robust solution
  const headers = Object.keys(data)
  const values = Object.values(data)
  
  return [
    headers.join(','),
    values.map(v => `"${v}"`).join(',')
  ].join('\n')
}