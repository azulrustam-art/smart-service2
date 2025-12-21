'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { 
  Users, 
  Wrench, 
  Package, 
  ShoppingCart, 
  FileText, 
  Settings, 
  BarChart3,
  MessageSquare,
  Plus,
  Search,
  Filter,
  Zap,
  TrendingUp,
  Bell,
  Crown,
  Edit,
  Trash2,
  Eye,
  Send,
  Download,
  RefreshCw
} from 'lucide-react'

interface Customer {
  id: string
  name: string
  email: string
  phone: string
  address: string
  vehicles: any[]
  _count: { jobsheets: number; invoices: number }
}

interface JobSheet {
  id: string
  ticketNumber: string
  customer: { name: string }
  vehicle: { make: string; model: string; year: number }
  status: string
  priority: string
  assignedTo?: { name: string }
  createdAt: string
}

interface InventoryItem {
  id: string
  name: string
  sku: string
  quantity: number
  minStock: number
  unitPrice: number | string
  sellingPrice: number | string
  category: { name: string }
}

interface Invoice {
  id: string
  invoiceNumber: string
  customer: { name: string }
  total: number | string
  status: string
  createdAt: string
}

export default function Home() {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [customers, setCustomers] = useState<Customer[]>([])
  const [jobsheets, setJobsheets] = useState<JobSheet[]>([])
  const [inventory, setInventory] = useState<InventoryItem[]>([])
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [showCustomerDialog, setShowCustomerDialog] = useState(false)
  const [showJobSheetDialog, setShowJobSheetDialog] = useState(false)
  const [showInventoryDialog, setShowInventoryDialog] = useState(false)
  const [showInvoiceDialog, setShowInvoiceDialog] = useState(false)

  // Helper function to safely format price
  const formatPrice = (price: number | string): string => {
    const numPrice = typeof price === 'number' ? price : parseFloat(price)
    return isNaN(numPrice) ? '0.00' : numPrice.toFixed(2)
  }

  // Form states
  const [customerForm, setCustomerForm] = useState({
    name: '',
    email: '',
    phone: '',
    address: ''
  })

  const [jobSheetForm, setJobSheetForm] = useState({
    customerId: '',
    vehicleId: '',
    priority: 'MEDIUM',
    customerNotes: ''
  })

  const [inventoryForm, setInventoryForm] = useState({
    name: '',
    sku: '',
    quantity: 0,
    minStock: 0,
    unitPrice: 0,
    sellingPrice: 0,
    categoryId: ''
  })

  // Fetch data on component mount
  useEffect(() => {
    fetchCustomers()
    fetchJobsheets()
    fetchInventory()
    fetchInvoices()
  }, [])

  const fetchCustomers = async () => {
    try {
      const response = await fetch('/api/customers')
      const data = await response.json()
      setCustomers(data.customers || [])
    } catch (error) {
      console.error('Error fetching customers:', error)
    }
  }

  const fetchJobsheets = async () => {
    try {
      const response = await fetch('/api/jobsheets')
      const data = await response.json()
      setJobsheets(data.jobsheets || [])
    } catch (error) {
      console.error('Error fetching jobsheets:', error)
    }
  }

  const fetchInventory = async () => {
    try {
      const response = await fetch('/api/inventory')
      const data = await response.json()
      setInventory(data.items || [])
    } catch (error) {
      console.error('Error fetching inventory:', error)
    }
  }

  const fetchInvoices = async () => {
    try {
      const response = await fetch('/api/invoices')
      const data = await response.json()
      setInvoices(data.invoices || [])
    } catch (error) {
      console.error('Error fetching invoices:', error)
    }
  }

  const handleCreateCustomer = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(customerForm)
      })
      
      if (response.ok) {
        setShowCustomerDialog(false)
        setCustomerForm({ name: '', email: '', phone: '', address: '' })
        fetchCustomers()
      }
    } catch (error) {
      console.error('Error creating customer:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateJobSheet = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/jobsheets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(jobSheetForm)
      })
      
      if (response.ok) {
        setShowJobSheetDialog(false)
        setJobSheetForm({ customerId: '', vehicleId: '', priority: 'MEDIUM', customerNotes: '' })
        fetchJobsheets()
      }
    } catch (error) {
      console.error('Error creating jobsheet:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateInventoryItem = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(inventoryForm)
      })
      
      if (response.ok) {
        setShowInventoryDialog(false)
        setInventoryForm({ name: '', sku: '', quantity: 0, minStock: 0, unitPrice: 0, sellingPrice: 0, categoryId: '' })
        fetchInventory()
      }
    } catch (error) {
      console.error('Error creating inventory item:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSendWhatsApp = async (customerId: string, type: string) => {
    try {
      const response = await fetch('/api/whatsapp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, customerId })
      })
      
      if (response.ok) {
        alert('WhatsApp message sent successfully!')
      }
    } catch (error) {
      console.error('Error sending WhatsApp:', error)
      alert('Failed to send WhatsApp message')
    }
  }

  const handleGenerateReport = async (type: string) => {
    try {
      const response = await fetch(`/api/reports?type=${type}`)
      const data = await response.json()
      
      if (response.ok) {
        alert(`${type} report generated successfully!`)
      }
    } catch (error) {
      console.error('Error generating report:', error)
      alert('Failed to generate report')
    }
  }

  const filteredCustomers = customers.filter(customer => 
    customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    customer.email.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const filteredJobsheets = jobsheets.filter(jobsheet =>
    jobsheet.ticketNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
    jobsheet.customer.name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const filteredInventory = inventory.filter(item =>
    item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.sku.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <img src="/logo.svg" alt="Workshop Pro" className="h-8 w-8" />
              <h1 className="text-2xl font-bold">Workshop Pro</h1>
            </div>
            <div className="flex items-center space-x-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-64"
                />
              </div>
              <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </Button>
              <Button variant="outline" size="sm">
                <Settings className="h-4 w-4 mr-2" />
                Settings
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-6 lg:grid-cols-9">
            <TabsTrigger value="dashboard" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger value="customers" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Customers
            </TabsTrigger>
            <TabsTrigger value="jobsheets" className="flex items-center gap-2">
              <Wrench className="h-4 w-4" />
              Job Sheets
            </TabsTrigger>
            <TabsTrigger value="inventory" className="flex items-center gap-2">
              <Package className="h-4 w-4" />
              Inventory
            </TabsTrigger>
            <TabsTrigger value="billing" className="flex items-center gap-2">
              <ShoppingCart className="h-4 w-4" />
              POS/Billing
            </TabsTrigger>
            <TabsTrigger value="invoices" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Invoices
            </TabsTrigger>
            <TabsTrigger value="whatsapp" className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              WhatsApp
            </TabsTrigger>
            <TabsTrigger value="automation" className="flex items-center gap-2">
              <Zap className="h-4 w-4" />
              Automation
            </TabsTrigger>
            <TabsTrigger value="reports" className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Reports
            </TabsTrigger>
          </TabsList>

          {/* Dashboard Tab */}
          <TabsContent value="dashboard" className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Customers</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{customers.length}</div>
                  <p className="text-xs text-muted-foreground">+12% from last month</p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Active Jobs</CardTitle>
                  <Wrench className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{jobsheets.filter(js => js.status === 'IN_PROGRESS').length}</div>
                  <p className="text-xs text-muted-foreground">+3 from yesterday</p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Low Stock Items</CardTitle>
                  <Package className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{inventory.filter(item => item.quantity <= item.minStock).length}</div>
                  <p className="text-xs text-muted-foreground">Needs restocking</p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Monthly Revenue</CardTitle>
                  <BarChart3 className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">${invoices.reduce((sum, inv) => sum + parseFloat(formatPrice(inv.total)), 0).toFixed(2)}</div>
                  <p className="text-xs text-muted-foreground">+8% from last month</p>
                </CardContent>
              </Card>
            </div>

            {/* Recent Activity */}
            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Recent Job Sheets</CardTitle>
                  <CardDescription>Latest repair tickets and their status</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {filteredJobsheets.slice(0, 5).map((job) => (
                      <div key={job.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <p className="font-medium">{job.ticketNumber}</p>
                          <p className="text-sm text-muted-foreground">{job.customer.name}</p>
                          <p className="text-sm text-muted-foreground">{job.vehicle.make} {job.vehicle.model}</p>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Badge variant={job.priority === 'HIGH' ? 'destructive' : job.priority === 'MEDIUM' ? 'default' : 'secondary'}>
                            {job.priority}
                          </Badge>
                          <Badge variant="outline">{job.status}</Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Low Stock Alerts</CardTitle>
                  <CardDescription>Items that need restocking</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {filteredInventory.filter(item => item.quantity <= item.minStock).slice(0, 5).map((item) => (
                      <div key={item.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <p className="font-medium">{item.name}</p>
                          <p className="text-sm text-muted-foreground">SKU: {item.sku}</p>
                          <p className="text-sm text-muted-foreground">Stock: {item.quantity} (Min: {item.minStock})</p>
                        </div>
                        <Badge variant="destructive">Low Stock</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Customers Tab */}
          <TabsContent value="customers" className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-3xl font-bold tracking-tight">Customer Management</h2>
                <p className="text-muted-foreground">Manage your customers and their vehicles</p>
              </div>
              <Dialog open={showCustomerDialog} onOpenChange={setShowCustomerDialog}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Customer
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add New Customer</DialogTitle>
                    <DialogDescription>
                      Create a new customer record in the system.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                      <Label htmlFor="name">Name</Label>
                      <Input
                        id="name"
                        value={customerForm.name}
                        onChange={(e) => setCustomerForm({...customerForm, name: e.target.value})}
                        placeholder="Enter customer name"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        value={customerForm.email}
                        onChange={(e) => setCustomerForm({...customerForm, email: e.target.value})}
                        placeholder="Enter email address"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="phone">Phone</Label>
                      <Input
                        id="phone"
                        value={customerForm.phone}
                        onChange={(e) => setCustomerForm({...customerForm, phone: e.target.value})}
                        placeholder="Enter phone number"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="address">Address</Label>
                      <Textarea
                        id="address"
                        value={customerForm.address}
                        onChange={(e) => setCustomerForm({...customerForm, address: e.target.value})}
                        placeholder="Enter address"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end space-x-2">
                    <Button variant="outline" onClick={() => setShowCustomerDialog(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleCreateCustomer} disabled={loading}>
                      {loading ? 'Creating...' : 'Create Customer'}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Customers</CardTitle>
                    <CardDescription>A list of all your customers</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {filteredCustomers.map((customer) => (
                    <div key={customer.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center space-x-4">
                        <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                          <Users className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-medium">{customer.name}</p>
                          <p className="text-sm text-muted-foreground">{customer.email}</p>
                          <p className="text-sm text-muted-foreground">{customer.phone}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge variant="outline">{customer._count.jobsheets} jobs</Badge>
                        <Button variant="outline" size="sm" onClick={() => handleSendWhatsApp(customer.id, 'JOB_STATUS_UPDATE')}>
                          <Send className="h-4 w-4 mr-1" />
                          WhatsApp
                        </Button>
                        <Button variant="outline" size="sm">
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                        <Button variant="outline" size="sm">
                          <Edit className="h-4 w-4 mr-1" />
                          Edit
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Job Sheets Tab */}
          <TabsContent value="jobsheets" className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-3xl font-bold tracking-tight">Job Sheets</h2>
                <p className="text-muted-foreground">Manage repair tickets and work orders</p>
              </div>
              <Dialog open={showJobSheetDialog} onOpenChange={setShowJobSheetDialog}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    New Job Sheet
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create New Job Sheet</DialogTitle>
                    <DialogDescription>
                      Create a new repair ticket for a customer.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                      <Label htmlFor="customerId">Customer</Label>
                      <Select value={jobSheetForm.customerId} onValueChange={(value) => setJobSheetForm({...jobSheetForm, customerId: value})}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select customer" />
                        </SelectTrigger>
                        <SelectContent>
                          {customers.map((customer) => (
                            <SelectItem key={customer.id} value={customer.id}>
                              {customer.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="priority">Priority</Label>
                      <Select value={jobSheetForm.priority} onValueChange={(value) => setJobSheetForm({...jobSheetForm, priority: value})}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select priority" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="LOW">Low</SelectItem>
                          <SelectItem value="MEDIUM">Medium</SelectItem>
                          <SelectItem value="HIGH">High</SelectItem>
                          <SelectItem value="URGENT">Urgent</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="customerNotes">Customer Notes</Label>
                      <Textarea
                        id="customerNotes"
                        value={jobSheetForm.customerNotes}
                        onChange={(e) => setJobSheetForm({...jobSheetForm, customerNotes: e.target.value})}
                        placeholder="Enter customer notes or issues"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end space-x-2">
                    <Button variant="outline" onClick={() => setShowJobSheetDialog(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleCreateJobSheet} disabled={loading}>
                      {loading ? 'Creating...' : 'Create Job Sheet'}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Active Job Sheets</CardTitle>
                <CardDescription>Current repair tickets in progress</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {filteredJobsheets.map((job) => (
                    <div key={job.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center space-x-4">
                        <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                          <Wrench className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-medium">{job.ticketNumber}</p>
                          <p className="text-sm text-muted-foreground">{job.customer.name}</p>
                          <p className="text-sm text-muted-foreground">{job.vehicle.make} {job.vehicle.model} ({job.vehicle.year})</p>
                          {job.assignedTo && (
                            <p className="text-sm text-muted-foreground">Assigned to: {job.assignedTo.name}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge variant={job.priority === 'HIGH' ? 'destructive' : job.priority === 'MEDIUM' ? 'default' : 'secondary'}>
                          {job.priority}
                        </Badge>
                        <Badge variant="outline">{job.status}</Badge>
                        <Button variant="outline" size="sm">
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                        <Button variant="outline" size="sm">
                          <Edit className="h-4 w-4 mr-1" />
                          Edit
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Inventory Tab */}
          <TabsContent value="inventory" className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-3xl font-bold tracking-tight">Inventory Management</h2>
                <p className="text-muted-foreground">Manage parts, products, and stock levels</p>
              </div>
              <Dialog open={showInventoryDialog} onOpenChange={setShowInventoryDialog}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Item
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add Inventory Item</DialogTitle>
                    <DialogDescription>
                      Add a new item to your inventory.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                      <Label htmlFor="itemName">Item Name</Label>
                      <Input
                        id="itemName"
                        value={inventoryForm.name}
                        onChange={(e) => setInventoryForm({...inventoryForm, name: e.target.value})}
                        placeholder="Enter item name"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="sku">SKU</Label>
                      <Input
                        id="sku"
                        value={inventoryForm.sku}
                        onChange={(e) => setInventoryForm({...inventoryForm, sku: e.target.value})}
                        placeholder="Enter SKU"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="grid gap-2">
                        <Label htmlFor="quantity">Quantity</Label>
                        <Input
                          id="quantity"
                          type="number"
                          value={inventoryForm.quantity}
                          onChange={(e) => setInventoryForm({...inventoryForm, quantity: parseInt(e.target.value)})}
                          placeholder="0"
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="minStock">Min Stock</Label>
                        <Input
                          id="minStock"
                          type="number"
                          value={inventoryForm.minStock}
                          onChange={(e) => setInventoryForm({...inventoryForm, minStock: parseInt(e.target.value)})}
                          placeholder="0"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="grid gap-2">
                        <Label htmlFor="unitPrice">Unit Price</Label>
                        <Input
                          id="unitPrice"
                          type="number"
                          step="0.01"
                          value={inventoryForm.unitPrice}
                          onChange={(e) => setInventoryForm({...inventoryForm, unitPrice: parseFloat(e.target.value)})}
                          placeholder="0.00"
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="sellingPrice">Selling Price</Label>
                        <Input
                          id="sellingPrice"
                          type="number"
                          step="0.01"
                          value={inventoryForm.sellingPrice}
                          onChange={(e) => setInventoryForm({...inventoryForm, sellingPrice: parseFloat(e.target.value)})}
                          placeholder="0.00"
                        />
                      </div>
                    </div>
                  </div>
                  <div className="flex justify-end space-x-2">
                    <Button variant="outline" onClick={() => setShowInventoryDialog(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleCreateInventoryItem} disabled={loading}>
                      {loading ? 'Adding...' : 'Add Item'}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Inventory Items</CardTitle>
                <CardDescription>Current stock levels and item details</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {filteredInventory.map((item) => (
                    <div key={item.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center space-x-4">
                        <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                          <Package className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-medium">{item.name}</p>
                          <p className="text-sm text-muted-foreground">SKU: {item.sku}</p>
                          <p className="text-sm text-muted-foreground">Category: {item.category.name}</p>
                          <p className="text-sm text-muted-foreground">Price: ${formatPrice(item.sellingPrice)}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge variant={item.quantity <= item.minStock ? 'destructive' : 'default'}>
                          Stock: {item.quantity}
                        </Badge>
                        <Button variant="outline" size="sm">
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                        <Button variant="outline" size="sm">
                          <Edit className="h-4 w-4 mr-1" />
                          Edit
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* POS/Billing Tab */}
          <TabsContent value="billing" className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-3xl font-bold tracking-tight">POS & Billing</h2>
                <p className="text-muted-foreground">Process payments and manage transactions</p>
              </div>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                New Sale
              </Button>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Point of Sale</CardTitle>
                <CardDescription>Quick sales and payment processing</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12">
                  <ShoppingCart className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium mb-2">POS System</h3>
                  <p className="text-muted-foreground mb-4">Click "New Sale" to start processing payments</p>
                  <Button>Start New Sale</Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Invoices Tab */}
          <TabsContent value="invoices" className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-3xl font-bold tracking-tight">Invoice Management</h2>
                <p className="text-muted-foreground">Create and manage invoices with PDF/WhatsApp integration</p>
              </div>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                New Invoice
              </Button>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Recent Invoices</CardTitle>
                <CardDescription>Latest invoices and their payment status</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[
                    { id: 'INV-001', customer: 'John Doe', amount: '$250.00', status: 'Paid', date: '2024-01-15' },
                    { id: 'INV-002', customer: 'Jane Smith', amount: '$180.50', status: 'Pending', date: '2024-01-14' },
                    { id: 'INV-003', customer: 'Bob Johnson', amount: '$420.00', status: 'Overdue', date: '2024-01-10' },
                  ].map((invoice) => (
                    <div key={invoice.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center space-x-4">
                        <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                          <FileText className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-medium">{invoice.id}</p>
                          <p className="text-sm text-muted-foreground">{invoice.customer}</p>
                          <p className="text-sm text-muted-foreground">{invoice.date}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="font-medium">{invoice.amount}</span>
                        <Badge variant={invoice.status === 'Paid' ? 'default' : invoice.status === 'Overdue' ? 'destructive' : 'secondary'}>
                          {invoice.status}
                        </Badge>
                        <Button variant="outline" size="sm">View</Button>
                        <Button variant="outline" size="sm">Send</Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* WhatsApp Tab */}
          <TabsContent value="whatsapp" className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-3xl font-bold tracking-tight">WhatsApp Integration</h2>
                <p className="text-muted-foreground">Manage WhatsApp templates and message history</p>
              </div>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                New Template
              </Button>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Message Templates</CardTitle>
                  <CardDescription>Pre-defined WhatsApp message templates</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {[
                      { name: 'Job Status Update', type: 'JOB_STATUS_UPDATE', active: true },
                      { name: 'Invoice Sent', type: 'INVOICE_SENT', active: true },
                      { name: 'Payment Reminder', type: 'PAYMENT_REMINDER', active: true },
                      { name: 'Appointment Reminder', type: 'APPOINTMENT_REMINDER', active: false },
                    ].map((template) => (
                      <div key={template.type} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <p className="font-medium">{template.name}</p>
                          <p className="text-sm text-muted-foreground">{template.type}</p>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Badge variant={template.active ? 'default' : 'secondary'}>
                            {template.active ? 'Active' : 'Inactive'}
                          </Badge>
                          <Button variant="outline" size="sm">Edit</Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Recent Messages</CardTitle>
                  <CardDescription>Latest WhatsApp messages sent</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {[
                      { customer: 'John Doe', type: 'Job Status Update', time: '2 hours ago', status: 'sent' },
                      { customer: 'Jane Smith', type: 'Invoice Sent', time: '5 hours ago', status: 'sent' },
                      { customer: 'Bob Johnson', type: 'Payment Reminder', time: '1 day ago', status: 'delivered' },
                    ].map((message) => (
                      <div key={message.customer} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <p className="font-medium">{message.customer}</p>
                          <p className="text-sm text-muted-foreground">{message.type}</p>
                          <p className="text-sm text-muted-foreground">{message.time}</p>
                        </div>
                        <Badge variant="outline">{message.status}</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Automation Tab */}
          <TabsContent value="automation" className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-3xl font-bold tracking-tight">Automation Rules</h2>
                <p className="text-muted-foreground">Configure automated triggers and actions</p>
              </div>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                New Rule
              </Button>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Active Automation Rules</CardTitle>
                <CardDescription>Triggers that automatically perform actions</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[
                    { 
                      name: 'Job Status Update Notifications', 
                      trigger: 'When job status changes', 
                      action: 'Send WhatsApp to customer',
                      enabled: true 
                    },
                    { 
                      name: 'Invoice Notifications', 
                      trigger: 'When invoice is created', 
                      action: 'Send WhatsApp with invoice details',
                      enabled: true 
                    },
                    { 
                      name: 'Payment Reminders', 
                      trigger: '3 days before payment due', 
                      action: 'Send WhatsApp reminder',
                      enabled: true 
                    },
                    { 
                      name: 'Low Stock Alerts', 
                      trigger: 'When item stock is below minimum', 
                      action: 'Notify admin users',
                      enabled: false 
                    },
                  ].map((rule) => (
                    <div key={rule.name} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center space-x-4">
                        <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                          <Zap className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-medium">{rule.name}</p>
                          <p className="text-sm text-muted-foreground">Trigger: {rule.trigger}</p>
                          <p className="text-sm text-muted-foreground">Action: {rule.action}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge variant={rule.enabled ? 'default' : 'secondary'}>
                          {rule.enabled ? 'Active' : 'Inactive'}
                        </Badge>
                        <Button variant="outline" size="sm">Edit</Button>
                        <Button variant="outline" size="sm">Test</Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

                {/* Reports Tab */}
          <TabsContent value="reports" className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-3xl font-bold tracking-tight">Reports & Analytics</h2>
                <p className="text-muted-foreground">Generate comprehensive reports with AI insights</p>
              </div>
              <div className="flex items-center space-x-2">
                <Button variant="outline">
                  <Download className="h-4 w-4 mr-2" />
                  Export
                </Button>
                <Button onClick={() => handleGenerateReport('SALES')}>
                  <Plus className="h-4 w-4 mr-2" />
                  Generate Report
                </Button>
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[
                { 
                  name: 'Sales Report', 
                  description: 'Revenue, invoices, and customer insights',
                  icon: BarChart3,
                  color: 'text-blue-600',
                  type: 'SALES'
                },
                { 
                  name: 'Inventory Report', 
                  description: 'Stock levels, low stock alerts, and value analysis',
                  icon: Package,
                  color: 'text-green-600',
                  type: 'INVENTORY'
                },
                { 
                  name: 'Customer Report', 
                  description: 'Customer acquisition, retention, and behavior',
                  icon: Users,
                  color: 'text-purple-600',
                  type: 'CUSTOMER'
                },
                { 
                  name: 'Staff Performance', 
                  description: 'Technician productivity and efficiency metrics',
                  icon: Crown,
                  color: 'text-orange-600',
                  type: 'STAFF_PERFORMANCE'
                },
                { 
                  name: 'Financial Report', 
                  description: 'Revenue, expenses, and profitability analysis',
                  icon: FileText,
                  color: 'text-red-600',
                  type: 'FINANCIAL'
                },
                { 
                  name: 'Job Sheet Report', 
                  description: 'Workflow efficiency and completion statistics',
                  icon: Wrench,
                  color: 'text-indigo-600',
                  type: 'JOBSHEET'
                },
              ].map((report) => (
                <Card key={report.name} className="hover:shadow-md transition-shadow cursor-pointer">
                  <CardHeader>
                    <div className="flex items-center space-x-2">
                      <report.icon className={`h-6 w-6 ${report.color}`} />
                      <CardTitle className="text-lg">{report.name}</CardTitle>
                    </div>
                    <CardDescription>{report.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <Button variant="outline" size="sm" onClick={() => alert(`Viewing sample ${report.name}`)}>
                        View Sample
                      </Button>
                      <Button size="sm" onClick={() => handleGenerateReport(report.type)}>
                        Generate
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Recent Reports</CardTitle>
                <CardDescription>Previously generated reports</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[
                    { name: 'Monthly Sales Report', type: 'SALES', date: '2024-01-15', status: 'completed' },
                    { name: 'Inventory Analysis', type: 'INVENTORY', date: '2024-01-14', status: 'completed' },
                    { name: 'Customer Insights', type: 'CUSTOMER', date: '2024-01-13', status: 'completed' },
                  ].map((report) => (
                    <div key={report.name} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center space-x-4">
                        <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                          <FileText className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-medium">{report.name}</p>
                          <p className="text-sm text-muted-foreground">{report.type} • {report.date}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge variant="outline">{report.status}</Badge>
                        <Button variant="outline" size="sm" onClick={() => alert(`Viewing ${report.name}`)}>
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => alert(`Downloading ${report.name}`)}>
                          <Download className="h-4 w-4 mr-1" />
                          Download
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}