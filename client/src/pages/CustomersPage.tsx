import { Layout } from "@/components/Layout";
import { useCustomers, useCreateCustomer } from "@/hooks/use-customers";
import { useInvoices } from "@/hooks/use-invoices";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertCustomerSchema } from "@shared/schema";
import { Search, Plus, UserPlus, Phone, MapPin, History, FileText } from "lucide-react";
import type { InsertCustomer, Customer, Invoice } from "@shared/schema";
import { StatusBadge } from "@/components/StatusBadge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CreateInvoiceDialog } from "./InvoicesPage";

export default function CustomersPage() {
  const [search, setSearch] = useState("");
  const { data: customers, isLoading } = useCustomers(search);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);

  return (
    <Layout>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Patients & Customers</h1>
          <p className="text-slate-500">Manage patient records and customer details.</p>
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input 
              placeholder="Search customers..." 
              className="pl-9 w-64 bg-white border-slate-200"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <CreateCustomerDialog open={isOpen} onOpenChange={setIsOpen} />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          <div className="col-span-full text-center py-12 text-slate-500">Loading patients...</div>
        ) : customers?.map((customer) => (
          <div key={customer.id} className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all group cursor-pointer" onClick={() => setSelectedCustomer(customer)}>
            <div className="flex justify-between items-start mb-4">
              <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center text-lg font-bold group-hover:bg-blue-600 group-hover:text-white transition-colors">
                {customer.firstName[0]}{customer.lastName[0]}
              </div>
              <span className="text-xs bg-slate-100 px-2 py-1 rounded text-slate-600 font-medium">
                {customer.customerId}
              </span>
            </div>
            
            <h3 className="text-lg font-bold text-slate-900">{customer.firstName} {customer.lastName}</h3>
            {customer.businessName && <p className="text-sm text-slate-500 mb-2">{customer.businessName}</p>}
            
            <div className="space-y-2 mt-4 pt-4 border-t border-slate-100">
              <div className="flex items-center text-sm text-slate-600">
                <Phone className="w-4 h-4 mr-2 text-slate-400" />
                {customer.phone || "No phone"}
              </div>
              <div className="flex items-center text-sm text-slate-600">
                <MapPin className="w-4 h-4 mr-2 text-slate-400" />
                {customer.address || "No address"}
              </div>
            </div>
          </div>
        ))}

        {customers?.length === 0 && (
          <div className="col-span-full text-center py-12 bg-slate-50 rounded-xl border border-dashed border-slate-200">
            <UserPlus className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500 font-medium">No customers found</p>
            <p className="text-sm text-slate-400">Try adjusting your search or add a new customer.</p>
          </div>
        )}
      </div>

      <Dialog open={!!selectedCustomer} onOpenChange={(open) => !open && setSelectedCustomer(null)}>
        <DialogContent className="sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
          {selectedCustomer && <CustomerDetails customer={selectedCustomer} />}
        </DialogContent>
      </Dialog>
    </Layout>
  );
}

function CustomerDetails({ customer }: { customer: Customer }) {
  const { data: allInvoices } = useInvoices();
  const invoices = allInvoices?.filter(inv => inv.customerId === customer.id) || [];

  return (
    <div className="space-y-6">
      <DialogHeader>
        <div className="flex justify-between items-start">
          <div>
            <DialogTitle className="text-2xl font-bold">{customer.firstName} {customer.lastName}</DialogTitle>
            <p className="text-slate-500">Patient ID: {customer.customerId}</p>
          </div>
          <CreateInvoiceDialog initialCustomerId={customer.id.toString()} />
        </div>
      </DialogHeader>

      <div className="grid grid-cols-2 gap-4">
        <Card className="shadow-none border-slate-100">
          <CardHeader className="py-3 px-4">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Phone className="w-4 h-4 text-slate-400" /> Contact Info
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <p className="text-sm">{customer.phone || "N/A"}</p>
            <p className="text-sm text-slate-500">{customer.email || "No email"}</p>
          </CardContent>
        </Card>
        <Card className="shadow-none border-slate-100">
          <CardHeader className="py-3 px-4">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <MapPin className="w-4 h-4 text-slate-400" /> Address
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <p className="text-sm">{customer.address || "No address provided"}</p>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <h4 className="font-bold text-slate-900 flex items-center gap-2">
          <History className="w-5 h-5 text-primary" />
          Patient History
        </h4>
        <div className="border rounded-xl overflow-hidden">
          <div className="grid grid-cols-5 gap-4 p-3 bg-slate-50 border-b text-xs font-semibold text-slate-500 uppercase">
            <div className="col-span-1">Date</div>
            <div className="col-span-1">Number</div>
            <div className="col-span-2">Items</div>
            <div className="col-span-1">Status</div>
          </div>
          <div className="divide-y">
            {invoices.length === 0 ? (
              <p className="text-center py-8 text-sm text-slate-400">No history found.</p>
            ) : invoices.map(inv => (
              <div key={inv.id} className="grid grid-cols-5 gap-4 p-3 items-center hover:bg-slate-50 transition-colors">
                <div className="text-sm text-slate-600">
                  {new Date(inv.createdAt!).toLocaleDateString()}
                </div>
                <div className="font-mono text-sm">{inv.invoiceNumber}</div>
                <div className="col-span-2 text-sm text-slate-600 truncate">
                  {inv.items?.map((i: any) => i.catalogItem?.name).join(", ")}
                </div>
                <div>
                  <StatusBadge status={inv.status} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function CreateCustomerDialog({ open, onOpenChange }: { open: boolean, onOpenChange: (open: boolean) => void }) {
  const { mutate, isPending } = useCreateCustomer();
  const form = useForm<InsertCustomer>({
    resolver: zodResolver(insertCustomerSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      type: "retail",
      customerId: `CUST${Math.floor(Math.random() * 10000)}`, // Auto-gen for demo
      phone: "",
      email: "",
      address: "",
    },
  });

  const onSubmit = (data: InsertCustomer) => {
    mutate(data, {
      onSuccess: () => {
        onOpenChange(false);
        form.reset();
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button className="bg-primary hover:bg-blue-600 text-white shadow-lg shadow-blue-500/20">
          <Plus className="w-4 h-4 mr-2" />
          Add Patient
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Add New Patient</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="firstName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>First Name</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="lastName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Last Name</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Phone Number</FormLabel>
                  <FormControl><Input {...field} value={field.value || ""} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email (Optional)</FormLabel>
                  <FormControl><Input {...field} value={field.value || ""} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="address"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Address (Optional)</FormLabel>
                  <FormControl><Input {...field} value={field.value || ""} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending ? "Creating..." : "Create Patient Record"}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
