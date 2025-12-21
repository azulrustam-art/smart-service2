import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// Admin dashboard statistics
export async function GET(request: NextRequest) {
  try {
    // Get overall system statistics
    const [
      totalTenants,
      totalUsers,
      totalCustomers,
      totalJobSheets,
      totalInvoices,
      totalPayments,
      totalInventoryItems,
      activeTenants,
      recentActivity
    ] = await Promise.all([
      db.tenant.count(),
      db.user.count(),
      db.customer.count(),
      db.jobSheet.count(),
      db.invoice.count(),
      db.payment.count(),
      db.inventoryItem.count(),
      db.tenant.count({ where: { isActive: true } }),
      // Get recent activity across all tenants
      Promise.all([
        db.jobSheet.findMany({
          take: 5,
          orderBy: { createdAt: 'desc' },
          include: {
            customer: {
              select: { name: true }
            }
          }
        }),
        db.invoice.findMany({
          take: 5,
          orderBy: { createdAt: 'desc' },
          include: {
            customer: {
              select: { name: true }
            }
          }
        }),
        db.customer.findMany({
          take: 5,
          orderBy: { createdAt: 'desc' },
          select: { name: true, createdAt: true }
        })
      ])
    ])

    // Calculate financial statistics
    const [totalRevenue, monthlyRevenue] = await Promise.all([
      db.invoice.aggregate({
        _sum: { total: true },
      }),
      // Get revenue for current month
      db.invoice.aggregate({
        where: {
          createdAt: {
            gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
          },
        },
        _sum: { total: true },
      }),
    ])

    // Get tenant growth data
    const tenantGrowth = await db.$queryRaw`
      SELECT 
        strftime('%Y-%m', createdAt) as month,
        COUNT(*) as new_tenants
      FROM tenants 
      WHERE createdAt >= date('now', '-12 months')
      GROUP BY strftime('%Y-%m', createdAt)
      ORDER BY month
    ` as Array<{ month: string; new_tenants: number }>

    // Get top performing tenants
    const topTenants = await db.$queryRaw`
      SELECT 
        t.name,
        t.email,
        COUNT(DISTINCT c.id) as customer_count,
        COUNT(DISTINCT i.id) as invoice_count,
        COALESCE(SUM(i.total), 0) as total_revenue
      FROM tenants t
      LEFT JOIN customers c ON t.id = c.tenantId
      LEFT JOIN invoices i ON c.id = i.customerId
      GROUP BY t.id
      ORDER BY total_revenue DESC
      LIMIT 10
    ` as Array<{ 
      name: string; 
      email: string; 
      customer_count: number; 
      invoice_count: number; 
      total_revenue: number; 
    }>

    // Get system health metrics
    const systemHealth = {
      totalTenants,
      activeTenants,
      tenantActivationRate: totalTenants > 0 ? (activeTenants / totalTenants) * 100 : 0,
      averageCustomersPerTenant: totalTenants > 0 ? totalCustomers / totalTenants : 0,
      averageInvoicesPerTenant: totalTenants > 0 ? totalInvoices / totalTenants : 0,
    }

    // Format recent activity
    const formattedRecentActivity = [
      ...recentActivity[0].map(job => ({
        type: 'job_sheet',
        description: `New job sheet created for ${job.customer.name}`,
        timestamp: job.createdAt,
        id: job.id,
      })),
      ...recentActivity[1].map(invoice => ({
        type: 'invoice',
        description: `Invoice created for ${invoice.customer.name}`,
        timestamp: invoice.createdAt,
        id: invoice.id,
      })),
      ...recentActivity[2].map(customer => ({
        type: 'customer',
        description: `New customer registered: ${customer.name}`,
        timestamp: customer.createdAt,
        id: customer.name,
      })),
    ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
     .slice(0, 10)

    return NextResponse.json({
      overview: {
        totalTenants,
        totalUsers,
        totalCustomers,
        totalJobSheets,
        totalInvoices,
        totalPayments,
        totalInventoryItems,
        totalRevenue: totalRevenue._sum.total || 0,
        monthlyRevenue: monthlyRevenue._sum.total || 0,
      },
      systemHealth,
      tenantGrowth,
      topTenants,
      recentActivity: formattedRecentActivity,
    })

  } catch (error) {
    console.error('Error fetching admin dashboard data:', error)
    return NextResponse.json(
      { error: 'Failed to fetch dashboard data' },
      { status: 500 }
    )
  }
}