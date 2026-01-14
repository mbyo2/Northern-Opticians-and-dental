import { Layout } from "@/components/Layout";
import { useInvoices, useCreateInvoice, useUpdateInvoiceStatus } from "@/hooks/use-invoices";
import { useCustomers } from "@/hooks/use-customers";
import { useCatalog } from "@/hooks/use-catalog";
import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "@/components/StatusBadge";
import { Plus, Check, Clock, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function InvoicesPage() {
  const { user } = useAuth();
  const [filter, setFilter] = useState<string | undefined>(undefined);
  const { data: invoices, isLoading } = useInvoices(filter);
  const { mutate: updateStatus } = useUpdateInvoiceStatus();
  const { toast } = useToast();

  const printInvoice = (invoice: any) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const itemsHtml = invoice.items?.map((item: any) => `
      <tr>
        <td style="padding: 8px; border-bottom: 1px solid #eee;">${item.catalogItem?.name || 'Item'}</td>
        <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: right;">${item.quantity}</td>
        <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: right;">K${Number(item.price).toFixed(2)}</td>
        <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: right;">K${(item.quantity * Number(item.price)).toFixed(2)}</td>
      </tr>
    `).join('') || '';

    printWindow.document.write(`
      <html>
        <head>
          <title>${invoice.status === 'quotation' ? 'Quotation' : 'Invoice'} ${invoice.invoiceNumber}</title>
          <style>
            body { font-family: sans-serif; color: #333; line-height: 1.5; padding: 40px; }
            .header { display: flex; justify-content: space-between; margin-bottom: 40px; }
            .invoice-title { font-size: 24px; font-weight: bold; color: #2563eb; }
            .details { margin-bottom: 30px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th { text-align: left; padding: 8px; border-bottom: 2px solid #ddd; background: #f9fafb; }
            .totals { margin-top: 30px; text-align: right; }
            .footer { margin-top: 50px; font-size: 12px; color: #666; text-align: center; border-top: 1px solid #eee; padding-top: 20px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <div class="invoice-title">NORTHERN OPTICIANS & DENTAL</div>
              <div>Quality Care Across Zambia</div>
            </div>
            <div style="text-align: right;">
              <h2 style="margin: 0;">${invoice.status === 'quotation' ? 'QUOTATION' : 'INVOICE'}</h2>
              <div># ${invoice.invoiceNumber}</div>
              <div>Date: ${new Date(invoice.createdAt!).toLocaleDateString()}</div>
            </div>
          </div>
          
          <div class="details">
            <div style="display: flex; justify-content: space-between;">
              <div>
                <strong>Bill To:</strong><br>
                ${invoice.customer?.firstName} ${invoice.customer?.lastName}<br>
                Patient ID: ${invoice.customer?.customerId}<br>
                Phone: ${invoice.customer?.phone || 'N/A'}
              </div>
              <div style="text-align: right;">
                <strong>Payment Details:</strong><br>
                Method: ${invoice.paymentMethod || 'Cash'}<br>
                ${invoice.insuranceType ? `Insurance: ${invoice.insuranceType}<br>Policy: ${invoice.insuranceNumber}` : ''}
              </div>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>Description</th>
                <th style="text-align: right;">Qty</th>
                <th style="text-align: right;">Price</th>
                <th style="text-align: right;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHtml}
            </tbody>
          </table>

          <div class="totals">
            <div>Subtotal: K${(Number(invoice.totalAmount) - Number(invoice.vatAmount)).toFixed(2)}</div>
            <div>VAT (16%): K${Number(invoice.vatAmount).toFixed(2)}</div>
            <div style="font-size: 20px; font-weight: bold; margin-top: 10px;">Total Amount: K${Number(invoice.totalAmount).toFixed(2)}</div>
          </div>

          <div class="footer">
            ${invoice.status === 'quotation' ? 'This is a quotation valid for 30 days.' : 'Payment received with thanks.'}<br>
            Thank you for choosing Northern Opticians & Dental Services.
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  const handleStatusChange = (id: number, newStatus: string) => {
    updateStatus({ id, status: newStatus }, {
      onSuccess: () => {
        toast({ title: "Status Updated", description: `Invoice marked as ${newStatus}` });
      }
    });
  };

  return (
    <Layout>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Invoices & Sales</h1>
          <p className="text-slate-500">Create invoices and track sales workflow.</p>
        </div>
        <div className="flex gap-2">
          <Select value={filter} onValueChange={(val) => setFilter(val === "all" ? undefined : val)}>
            <SelectTrigger className="w-[180px] bg-white">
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
          <CreateInvoiceDialog />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="grid grid-cols-12 gap-4 p-4 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
          <div className="col-span-2">Invoice #</div>
          <div className="col-span-3">Customer</div>
          <div className="col-span-2">Date</div>
          <div className="col-span-2">Amount</div>
          <div className="col-span-2">Status</div>
          <div className="col-span-1">Action</div>
        </div>

        {isLoading ? (
          <div className="p-8 text-center text-slate-500">Loading invoices...</div>
        ) : invoices?.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <p>No invoices found.</p>
          </div>
        ) : (
          invoices?.map((invoice) => (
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
              <div className="col-span-1">
                {/* Workflow Actions based on Role and Status */}
                <Button size="sm" variant="ghost" onClick={() => printInvoice(invoice)} className="mr-2">
                  Print
                </Button>
                {user?.role === 'super_admin' && (
                  <div className="flex gap-2">
                    {invoice.status === 'quotation' && (
                      <Button size="sm" variant="outline" onClick={() => handleStatusChange(invoice.id, 'draft')}>
                        Convert to Draft
                      </Button>
                    )}
                    {invoice.status === 'pending_optician' && (
                      <div className="flex gap-1">
                        <Button size="sm" onClick={() => handleStatusChange(invoice.id, 'pending_workshop')}>
                          To Workshop
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleStatusChange(invoice.id, 'pending_sales')}>
                          Skip Workshop
                        </Button>
                      </div>
                    )}
                    {invoice.status === 'pending_dentist' && (
                      <Button size="sm" onClick={() => handleStatusChange(invoice.id, 'pending_sales')}>
                        Complete Treatment
                      </Button>
                    )}
                    {invoice.status === 'draft' && (
                      <Button size="sm" variant="outline" onClick={() => handleStatusChange(invoice.id, 'pending_sales')}>
                        Submit
                      </Button>
                    )}
                    {invoice.status === 'pending_sales' && (
                      <Button size="sm" onClick={() => handleStatusChange(invoice.id, 'completed')}>
                        Approve Payment
                      </Button>
                    )}
                    {invoice.status === 'pending_workshop' && (
                      <Button size="sm" onClick={() => handleStatusChange(invoice.id, 'completed')}>
                        Fitted & Ready
                      </Button>
                    )}
                    {invoice.status === 'completed' && (
                      <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" onClick={() => handleStatusChange(invoice.id, 'paid')}>
                        Mark Paid
                      </Button>
                    )}
                  </div>
                )}
                {/* Specific Role Actions */}
                {user?.role === 'sales' && (
                  <div className="flex gap-2">
                    {invoice.status === 'pending_optician' && (
                      <>
                        <Button size="sm" onClick={() => handleStatusChange(invoice.id, 'pending_workshop')}>
                          To Workshop
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleStatusChange(invoice.id, 'pending_sales')}>
                          Direct to Sales
                        </Button>
                      </>
                    )}
                    {invoice.status === 'pending_dentist' && (
                      <Button size="sm" onClick={() => handleStatusChange(invoice.id, 'pending_sales')}>
                        Complete Treatment
                      </Button>
                    )}
                    {invoice.status === 'pending_sales' && (
                      <Button size="sm" onClick={() => handleStatusChange(invoice.id, 'completed')}>
                        Approve
                      </Button>
                    )}
                  </div>
                )}
                {user?.role === 'workshop' && invoice.status === 'pending_workshop' && (
                  <Button size="sm" onClick={() => handleStatusChange(invoice.id, 'completed')}>
                    Fitted & Complete
                  </Button>
                )}
                {user?.role === 'front_desk' && (
                  <div className="flex gap-2">
                    {invoice.status === 'quotation' && (
                      <Button size="sm" variant="outline" onClick={() => handleStatusChange(invoice.id, 'draft')}>
                        Move to Draft
                      </Button>
                    )}
                    {invoice.status === 'draft' && (
                      <Button size="sm" variant="outline" onClick={() => handleStatusChange(invoice.id, 'pending_sales')}>
                        Submit
                      </Button>
                    )}
                  </div>
                )}
                {user?.role === 'accounting' && invoice.status === 'completed' && (
                  <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" onClick={() => handleStatusChange(invoice.id, 'paid')}>
                    Confirm Payment
                  </Button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </Layout>
  );
}

function CreateInvoiceDialog() {
  const [open, setOpen] = useState(false);
  const { data: customers } = useCustomers();
  const { user } = useAuth();
  // Always fetch all items to ensure they show up, or filter by role if truly necessary
  const { data: catalog } = useCatalog();
  const { mutate, isPending } = useCreateInvoice();
  
  const [selectedCustomer, setSelectedCustomer] = useState<string>("");
  const [targetDept, setTargetDept] = useState<string>("direct_sale");
  const [paymentMethod, setPaymentMethod] = useState<string>("cash");
  const [insuranceType, setInsuranceType] = useState<string>("");
  const [insuranceNumber, setInsuranceNumber] = useState<string>("");
  const [items, setItems] = useState<Array<{ catalogId: number, quantity: number, price: number, total: number }>>([]);

  const addItem = (catalogId: string) => {
    const product = catalog?.find(c => c.id === parseInt(catalogId));
    if (!product) return;
    setItems([...items, { catalogId: product.id, quantity: 1, price: Number(product.sellPrice), total: Number(product.sellPrice) }]);
  };

  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const total = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const vat = total * 0.16;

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
              <div>VAT (16%): K{vat.toFixed(2)}</div>
            </div>
            <div className="text-xl font-bold text-primary self-center">Total: K{(total + vat).toFixed(2)}</div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Button variant="outline" onClick={() => handleSubmit(true)} disabled={isPending || items.length === 0 || !selectedCustomer}>
              {isPending ? "Processing..." : "Issue Quotation Only"}
            </Button>
            <Button className="bg-primary" onClick={() => handleSubmit(false)} disabled={isPending || items.length === 0 || !selectedCustomer}>
              {isPending ? "Creating..." : "Proceed to Department"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
