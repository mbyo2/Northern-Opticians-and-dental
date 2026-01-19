import { Layout } from "@/components/Layout";
import { useInvoices, useCreateInvoice, useUpdateInvoiceStatus } from "@/hooks/use-invoices";
import { useCustomers } from "@/hooks/use-customers";
import { useCatalog } from "@/hooks/use-catalog";
import { useAuth } from "@/hooks/use-auth";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "@/components/StatusBadge";
import { Plus, Check, Clock, AlertCircle, ShoppingCart, Download, FileText } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiRequest, queryClient } from "@/lib/queryClient";

export default function InvoicesPage() {
  const { user } = useAuth();
  const [filter, setFilter] = useState<string | undefined>(undefined);
  const [selectedLocation, setSelectedLocation] = useState<string | undefined>(user?.locationId);
  const isGlobalRole = ['super_admin', 'admin', 'accounting'].includes(user?.role || '');

  const { data: locations } = useQuery<Location[]>({
    queryKey: ["/api/locations"],
  });

  const { data: invoices, isLoading } = useInvoices(filter);
  const { mutate: updateStatus } = useUpdateInvoiceStatus();
  const { toast } = useToast();

  const exportToCSV = (items: any[] | undefined, filename: string) => {
    if (!items || items.length === 0) return;
    const headers = ["Number", "Customer", "Date", "Amount", "Status"];
    const rows = items.map(inv => [
      inv.invoiceNumber,
      `${inv.customer?.firstName} ${inv.customer?.lastName}`,
      new Date(inv.createdAt!).toLocaleDateString(),
      inv.totalAmount,
      inv.status
    ]);
    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `${filename}_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderTable = (items: any[] | undefined) => (
    <div className="overflow-x-auto">
      <div className="min-w-[800px]">
        <div className="grid grid-cols-12 gap-4 p-4 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
          <div className="col-span-2">Number</div>
          <div className="col-span-3">Customer</div>
          <div className="col-span-2">Date</div>
          <div className="col-span-2">Amount</div>
          <div className="col-span-2">Status</div>
          <div className="col-span-1">Action</div>
        </div>

        {isLoading ? (
          <div className="p-8 text-center text-slate-500">Loading...</div>
        ) : items?.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <p>No records found.</p>
          </div>
        ) : (
          items?.map((invoice) => (
            <div key={invoice.id} className="grid grid-cols-12 gap-4 p-4 border-b border-slate-100 items-center hover:bg-slate-50 transition-colors">
              <div className="col-span-2 font-mono text-sm text-slate-700">{invoice.invoiceNumber}</div>
              <div className="col-span-3 font-medium text-slate-900">
                {invoice.customer?.firstName} {invoice.customer?.lastName}
              </div>
              <div className="col-span-2 text-sm text-slate-500">
                {new Date(invoice.createdAt!).toLocaleDateString()}
              </div>
              <div className="col-span-2 font-semibold text-slate-900">
                K{Number(invoice.totalAmount).toFixed(2)}
              </div>
              <div className="col-span-2">
                <StatusBadge status={invoice.status} />
              </div>
              <div className="col-span-1 flex gap-1">
                <Button size="icon" variant="ghost" onClick={() => printInvoice(invoice)} title="Print">
                  <Download className="w-4 h-4" />
                </Button>
                {/* Status transitions */}
                {invoice.status === 'quotation' && (
                  <Button size="sm" variant="outline" onClick={() => handleConvert(invoice.id)}>
                    Convert to Invoice
                  </Button>
                )}
                {invoice.status === 'draft' && (
                  <Button size="sm" variant="default" onClick={() => handleStatusChange(invoice.id, 'paid')}>
                    Mark as Paid
                  </Button>
                )}
                {['pending_optician', 'pending_dentist'].includes(invoice.status) && (
                  <Button size="sm" variant="outline" onClick={() => {
                    const notes = prompt("Enter findings/notes for workshop:");
                    if (notes !== null) {
                      handleStatusChange(invoice.id, 'pending_workshop', notes);
                    }
                  }}>
                    Move to Workshop
                  </Button>
                )}
                {invoice.status === 'pending_workshop' && (
                  <Button size="sm" variant="outline" onClick={() => handleStatusChange(invoice.id, 'completed')}>
                    Complete Job
                  </Button>
                )}
                {invoice.status === 'completed' && (
                  <Button size="sm" variant="outline" onClick={() => handleStatusChange(invoice.id, 'paid')}>
                    Finalize Payment
                  </Button>
                )}
                {invoice.status === 'pending_sales' && (
                  <Button size="sm" variant="default" onClick={() => handleStatusChange(invoice.id, 'paid')}>
                    Process Payment
                  </Button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );

  const printInvoice = (invoice: any) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const itemsHtml = invoice.items?.map((item: any) => `
      <tr>
        <td style="padding: 12px; border-bottom: 1px solid #eee;">${item.catalogItem?.name || 'Item'}</td>
        <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: right;">${item.quantity}</td>
        <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: right;">K${Number(item.price).toFixed(2)}</td>
        <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: right;">K${(item.quantity * Number(item.price)).toFixed(2)}</td>
      </tr>
    `).join('') || '';

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${invoice.status === 'quotation' ? 'Quotation' : 'Invoice'} ${invoice.invoiceNumber}</title>
          <style>
            @page { size: A4; margin: 0; }
            body { font-family: 'Inter', system-ui, -apple-system, sans-serif; color: #1e293b; line-height: 1.5; padding: 40px; margin: 0; }
            .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 40px; border-bottom: 2px solid #3b82f6; padding-bottom: 20px; }
            .company-info h1 { font-size: 24px; font-weight: 800; color: #1e3a8a; margin: 0; letter-spacing: -0.025em; }
            .company-info p { font-size: 12px; color: #64748b; margin: 2px 0 0 0; font-weight: 500; }
            .doc-details { text-align: right; }
            .doc-details h2 { font-size: 28px; font-weight: 800; color: #1e293b; margin: 0; }
            .doc-details div { font-size: 14px; color: #64748b; margin-top: 4px; font-weight: 600; }
            
            .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-bottom: 40px; }
            .info-box h3 { font-size: 12px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 8px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
            .info-box p { font-size: 14px; margin: 2px 0; color: #1e293b; }
            
            table { width: 100%; border-collapse: collapse; margin: 20px 0; }
            th { text-align: left; padding: 12px; background: #f8fafc; border-bottom: 2px solid #e2e8f0; font-size: 12px; font-weight: 700; color: #475569; text-transform: uppercase; }
            
            .totals { margin-top: 30px; display: flex; flex-direction: column; align-items: flex-end; gap: 8px; }
            .total-row { display: flex; justify-content: space-between; width: 250px; font-size: 14px; color: #475569; }
            .total-final { margin-top: 12px; padding-top: 12px; border-top: 2px solid #e2e8f0; font-size: 20px; font-weight: 800; color: #1e3a8a; }
            
            .footer { position: fixed; bottom: 40px; left: 40px; right: 40px; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 20px; font-size: 11px; color: #94a3b8; }
            @media print { 
              .no-print { display: none; }
              body { padding: 40px; }
              .footer { position: fixed; bottom: 40px; }
            }
          </style>
        </head>
        <body>
          <div class="no-print" style="position: fixed; top: 20px; left: 50%; transform: translateX(-50%); background: #1e293b; color: white; padding: 10px 20px; border-radius: 99px; font-size: 14px; font-weight: 500; cursor: pointer; box-shadow: 0 4px 12px rgba(0,0,0,0.1);" onclick="window.print()">
            Click to Download PDF / Print
          </div>

          <div class="header">
            <div class="company-info">
              <h1>NORTHERN OPTICIANS & DENTAL</h1>
              <p>PROFESSIONAL EYE & DENTAL CARE SERVICES</p>
              <p>Zambia - Lusaka | Ndola | Kasama</p>
            </div>
            <div class="doc-details">
              <h2>${invoice.status === 'quotation' ? 'QUOTATION' : 'INVOICE'}</h2>
              <div>No: ${invoice.invoiceNumber}</div>
              <div>Date: ${new Date(invoice.createdAt!).toLocaleDateString()}</div>
            </div>
          </div>
          
          <div class="info-grid">
            <div class="info-box">
              <h3>Patient Information</h3>
              <p><strong>${invoice.customer?.firstName} ${invoice.customer?.lastName}</strong></p>
              <p>ID: ${invoice.customer?.customerId}</p>
              <p>Phone: ${invoice.customer?.phone || 'N/A'}</p>
            </div>
            <div class="info-box">
              <h3>Payment & Service</h3>
              <p>Method: <span style="text-transform: capitalize;">${invoice.paymentMethod?.replace('_', ' ') || 'Cash'}</span></p>
              ${invoice.insuranceType ? `<p>Insurance: ${invoice.insuranceType}</p><p>Policy: ${invoice.insuranceNumber}</p>` : ''}
              <p>Status: <span style="text-transform: capitalize; font-weight: 600;">${invoice.status.replace('_', ' ')}</span></p>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>Item / Description</th>
                <th style="text-align: right;">Quantity</th>
                <th style="text-align: right;">Unit Price</th>
                <th style="text-align: right;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHtml}
            </tbody>
          </table>

          <div class="totals">
            <div class="total-row">
              <span>Subtotal</span>
              <span>K${(Number(invoice.totalAmount) - Number(invoice.vatAmount)).toFixed(2)}</span>
            </div>
            <div class="total-row">
              <span>VAT (16.0%)</span>
              <span>K${Number(invoice.vatAmount).toFixed(2)}</span>
            </div>
            <div class="total-row total-final">
              <span>Grand Total</span>
              <span>K${Number(invoice.totalAmount).toFixed(2)}</span>
            </div>
          </div>

          <div class="footer">
            <p>${invoice.status === 'quotation' ? 'This quotation is valid for 30 days from the date of issue.' : 'Official receipt - thank you for your payment.'}</p>
            <p>&copy; ${new Date().getFullYear()} Northern Opticians & Dental Services. All rights reserved.</p>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleStatusChange = (id: number, newStatus: string, notes?: string) => {
    updateStatus({ id, status: newStatus, notes }, {
      onSuccess: () => {
        toast({ title: "Status Updated", description: `Invoice marked as ${newStatus}` });
      }
    });
  };

  const handleConvert = (id: number) => {
    apiRequest("POST", `/api/invoices/${id}/convert`, {})
      .then(() => {
        toast({ title: "Quotation Converted", description: "Successfully converted to a draft invoice." });
        queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      })
      .catch(() => {
        toast({ variant: "destructive", title: "Error", description: "Failed to convert quotation." });
      });
  };

  return (
    <Layout>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Sales & Quotations</h1>
          <p className="text-slate-500">Manage patient quotations and invoices.</p>
        </div>
        <div className="flex gap-2">
          <CreateInvoiceDialog />
        </div>
      </div>

      <Tabs defaultValue="invoices" className="mt-8">
        <TabsList className="bg-slate-100 p-1">
          <TabsTrigger value="invoices" className="data-[state=active]:bg-white shadow-sm">Invoices</TabsTrigger>
          <TabsTrigger value="quotations" className="data-[state=active]:bg-white shadow-sm">Quotations</TabsTrigger>
        </TabsList>

        {isGlobalRole && (
          <div className="mt-4 flex items-center gap-4 bg-slate-50 p-3 rounded-lg border border-slate-200">
            <MapPin className="w-4 h-4 text-slate-400" />
            <Label className="text-sm font-medium text-slate-600">Filter by Location:</Label>
            <Select value={selectedLocation} onValueChange={setSelectedLocation}>
              <SelectTrigger className="w-[200px] bg-white h-8">
                <SelectValue placeholder="All Locations" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Locations</SelectItem>
                {locations?.map(loc => (
                  <SelectItem key={loc.id} value={loc.id}>{loc.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <TabsContent value="invoices" className="mt-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-slate-50/50">
              <div className="flex items-center gap-4">
                <span className="text-sm font-medium text-slate-600">All Revenue Documents</span>
                <Button variant="outline" size="sm" onClick={() => exportToCSV(invoices?.filter(i => i.status !== 'quotation'), 'invoices')} disabled={isLoading || !invoices?.length}>
                  <Download className="w-4 h-4 mr-2" />
                  Export CSV
                </Button>
              </div>
              <Select value={filter} onValueChange={(val) => setFilter(val === "all" ? undefined : val)}>
                <SelectTrigger className="w-[180px] bg-white h-8">
                  <SelectValue placeholder="Filter by Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Invoices</SelectItem>
                  <SelectItem value="draft">Drafts</SelectItem>
                  <SelectItem value="pending_sales">Pending Sales</SelectItem>
                  <SelectItem value="pending_workshop">Pending Workshop</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {renderTable(invoices?.filter(i => {
              const matchesStatus = i.status !== 'quotation';
              const matchesLocation = !selectedLocation || i.locationId === selectedLocation;
              return matchesStatus && matchesLocation;
            }))}
          </div>
        </TabsContent>

        <TabsContent value="quotations" className="mt-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
              <span className="text-sm font-medium text-slate-600">Pending Quotations</span>
              <Button variant="outline" size="sm" onClick={() => exportToCSV(invoices?.filter(i => i.status === 'quotation'), 'quotations')} disabled={isLoading || !invoices?.length}>
                <Download className="w-4 h-4 mr-2" />
                Export CSV
              </Button>
            </div>
            {renderTable(invoices?.filter(i => {
              const matchesStatus = i.status === 'quotation';
              const matchesLocation = !selectedLocation || i.locationId === selectedLocation;
              return matchesStatus && matchesLocation;
            }))}
          </div>
        </TabsContent>
      </Tabs>
    </Layout>
  );
}

export function CreateInvoiceDialog({ initialCustomerId }: { initialCustomerId?: string }) {
  const [open, setOpen] = useState(false);
  const { data: customers } = useCustomers();
  const { user } = useAuth();
  // Always fetch all items to ensure they show up, or filter by role if truly necessary
  const { data: catalog } = useCatalog();
  const { mutate, isPending } = useCreateInvoice();

  const [selectedCustomer, setSelectedCustomer] = useState<string>(initialCustomerId || "");
  const [targetDept, setTargetDept] = useState<string>("direct_sale");
  const [paymentMethod, setPaymentMethod] = useState<string>("cash");
  const [insuranceType, setInsuranceType] = useState<string>("");
  const [insuranceNumber, setInsuranceNumber] = useState<string>("");
  const [items, setItems] = useState<Array<{ catalogId: number, quantity: number, price: number, total: number }>>([]);

  useEffect(() => {
    if (initialCustomerId) {
      setSelectedCustomer(initialCustomerId);
    }
  }, [initialCustomerId]);

  const addItem = (catalogId: string) => {
    const product = catalog?.find(c => c.id === parseInt(catalogId));
    if (!product) return;

    // Check if item already exists in list
    const existingIndex = items.findIndex(i => i.catalogId === product.id);
    if (existingIndex > -1) {
      const newItems = [...items];
      newItems[existingIndex].quantity += 1;
      newItems[existingIndex].total = newItems[existingIndex].quantity * newItems[existingIndex].price;
      setItems(newItems);
    } else {
      setItems([...items, {
        catalogId: product.id,
        quantity: 1,
        price: Number(product.sellPrice),
        total: Number(product.sellPrice)
      }]);
    }
  };

  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const total = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const vat = 0; // VAT is K0 as requested

  const handleSubmit = (isQuotation: boolean = false) => {
    if (!selectedCustomer || items.length === 0 || !user?.locationId || !user?.id) return;

    mutate({
      customerId: parseInt(selectedCustomer),
      locationId: user.locationId,
      userId: user.id,
      status: isQuotation ? "quotation" : "draft",
      targetDepartment: targetDept,
      paymentMethod,
      insuranceType: paymentMethod === 'insurance' ? insuranceType : null,
      insuranceNumber: paymentMethod === 'insurance' ? insuranceNumber : null,
      totalAmount: (total + vat).toFixed(2),
      vatAmount: vat.toFixed(2),
      items: items
    }, {
      onSuccess: () => {
        setOpen(false);
        setItems([]);
        setSelectedCustomer("");
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-primary hover:bg-blue-600 text-white shadow-lg">
          <Plus className="w-4 h-4 mr-2" />
          New Invoice / Quotation
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Front Desk: New Entry</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Select Patient/Customer</Label>
              <Select value={selectedCustomer} onValueChange={setSelectedCustomer}>
                <SelectTrigger>
                  <SelectValue placeholder="Search patient..." />
                </SelectTrigger>
                <SelectContent>
                  {customers?.map(c => (
                    <SelectItem key={c.id} value={c.id.toString()}>
                      {c.firstName} {c.lastName} ({c.customerId})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Direct To Department</Label>
              <Select value={targetDept} onValueChange={setTargetDept}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="direct_sale">Direct Sale (Front Store)</SelectItem>
                  <SelectItem value="optician">Optician / Eye Clinic</SelectItem>
                  <SelectItem value="dental">Dentist Clinic</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Payment Method</Label>
              <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="mobile_money">Mobile Money</SelectItem>
                  <SelectItem value="card">Card</SelectItem>
                  <SelectItem value="insurance">Insurance</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {paymentMethod === 'insurance' && (
              <div className="space-y-2">
                <Label>Insurance Details</Label>
                <div className="flex gap-2">
                  <Input placeholder="Type (e.g. NHIMA)" value={insuranceType} onChange={e => setInsuranceType(e.target.value)} />
                  <Input placeholder="Policy #" value={insuranceNumber} onChange={e => setInsuranceNumber(e.target.value)} />
                </div>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label>Add Products/Services</Label>
            <Select onValueChange={addItem}>
              <SelectTrigger>
                <SelectValue placeholder="Select item to add..." />
              </SelectTrigger>
              <SelectContent>
                {catalog?.map(item => (
                  <SelectItem key={item.id} value={item.id.toString()}>
                    {item.name} (K{Number(item.sellPrice).toFixed(2)})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="border rounded-lg p-3 bg-slate-50 min-h-[100px]">
            {items.length === 0 ? (
              <p className="text-center text-slate-400 py-4 text-sm">No items added yet.</p>
            ) : (
              <div className="space-y-2">
                {items.map((item, idx) => {
                  const product = catalog?.find(c => c.id === item.catalogId);
                  return (
                    <div key={idx} className="flex justify-between items-center bg-white p-2 rounded border border-slate-100">
                      <span className="text-sm font-medium">{product?.name}</span>
                      <div className="flex items-center gap-4">
                        <span className="text-sm text-slate-600">K{item.price.toFixed(2)}</span>
                        <Button variant="ghost" size="sm" className="h-6 w-6 p-0 text-red-500" onClick={() => removeItem(idx)}>
                          &times;
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex justify-end space-x-6 text-xs font-medium border-t pt-4">
            <div className="text-slate-500 text-right">
              <div>Subtotal: K{total.toFixed(2)}</div>
              <div>VAT (0%): K{vat.toFixed(2)}</div>
            </div>
            <div className="text-xl font-bold text-primary self-center">Total: K{(total + vat).toFixed(2)}</div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Button variant="outline" onClick={() => handleSubmit(true)} disabled={isPending || items.length === 0 || !selectedCustomer}>
              {isPending ? "Processing..." : "Issue Quotation Only"}
            </Button>
            <Button className="bg-primary hover:bg-blue-600" onClick={() => handleSubmit(false)} disabled={isPending || items.length === 0 || !selectedCustomer}>
              {isPending ? "Creating..." : "Proceed to Department"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
