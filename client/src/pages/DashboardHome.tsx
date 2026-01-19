import { Layout } from "@/components/Layout";
import { useAuth } from "@/hooks/use-auth";
import { useInvoices } from "@/hooks/use-invoices";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  DollarSign,
  Users,
  ShoppingCart,
  Activity,
  ArrowUpRight,
  Receipt,
  FileText,
  Clock,
  AlertCircle,
  MessageSquare,
  MapPin,
  Calendar,
  Send,
  Loader2,
  Package,
  CheckCircle,
  Stethoscope,
  ChevronRight
} from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertContactMessageSchema, CatalogItem, Appointment } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format, subDays, isSameDay } from "date-fns";
import { useLocation } from "wouter";

export default function DashboardHome() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { data: invoices, isLoading: invoicesLoading } = useInvoices();
  const { data: messages } = useQuery<any[]>({
    queryKey: ["/api/contact/list"],
  });
  const { data: catalog } = useQuery<CatalogItem[]>({
    queryKey: ["/api/catalog"],
  });
  const { data: appointments } = useQuery<Appointment[]>({
    queryKey: ["/api/appointments"],
  });
  const { data: locations } = useQuery<any[]>({
    queryKey: ["/api/locations"],
  });

  const isPatient = user?.role === 'patient';
  const isGlobalRole = user && ['super_admin', 'admin', 'accounting'].includes(user.role);

  // Filter data based on role and location
  const filteredInvoices = isGlobalRole
    ? invoices
    : invoices?.filter(inv => inv.locationId === user?.locationId);

  const patientInvoices = invoices?.filter(inv => inv.customerId === user?.id) || [];
  const patientAppointments = appointments?.filter(app => app.customerId === user?.id) || [];

  const siteAppointments = messages?.filter(msg => msg.subject !== "Internal Appointment Request");
  const canSeeAppointments = user && !['patient', 'accounting', 'workshop'].includes(user.role);

  const totalRevenue = filteredInvoices?.reduce((sum, inv) => sum + Number(inv.totalAmount), 0) || 0;
  const pendingWorkshop = filteredInvoices?.filter(inv => inv.status === 'pending_workshop').length || 0;

  const userLocation = locations?.find(l => l.id === user?.locationId);

  const lowStockItems = catalog?.filter(item => {
    const isLow = Number(item.stockQuantity) < 10;
    if (!isLow) return false;
    if (isGlobalRole) return true;
    return item.allowedLocations.includes(user?.locationId || "");
  }) || [];

  // Chart Data: Revenue last 7 days
  const chartData = Array.from({ length: 7 }).map((_, i) => {
    const date = subDays(new Date(), 6 - i);
    const dayInvoices = filteredInvoices?.filter(inv => isSameDay(new Date(inv.createdAt || ""), date)) || [];
    const revenue = dayInvoices.reduce((sum, inv) => sum + Number(inv.totalAmount), 0);
    return {
      name: format(date, "EEE"),
      revenue
    };
  });

  const stats = [
    { label: "Total Patients", value: "1,284", icon: Users, color: "text-blue-600", bg: "bg-blue-50" },
    { label: "Active Invoices", value: filteredInvoices?.length.toString() || "0", icon: FileText, color: "text-amber-600", bg: "bg-amber-50" },
    { label: "Workshop Jobs", value: pendingWorkshop.toString(), icon: ShoppingCart, color: "text-purple-600", bg: "bg-purple-50" },
    { label: "Total Revenue", value: `K${totalRevenue.toLocaleString()}`, icon: DollarSign, color: "text-emerald-600", bg: "bg-emerald-50" },
  ];

  const canBookAppointment = user && !['accounting', 'workshop'].includes(user.role);

  if (isPatient) {
    return (
      <Layout>
        <div className="space-y-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-slate-900">Welcome, {user?.name}</h1>
              <p className="text-slate-500 mt-1">Manage your appointments and view your medical history.</p>
            </div>
            <Button onClick={() => setLocation(`/dashboard/patients/${user?.id}`)} className="bg-primary hover:bg-blue-700">
              <Users className="w-4 h-4 mr-2" /> View My Profile
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <Card className="shadow-sm border-slate-200">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-primary" />
                  Upcoming Appointments
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {patientAppointments.filter(app => app.status === 'scheduled').map(app => (
                    <div key={app.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                      <div>
                        <p className="font-bold text-slate-900">{app.serviceType.toUpperCase()}</p>
                        <p className="text-sm text-slate-500">{format(new Date(app.appointmentDate), "MMMM d, yyyy 'at' h:mm a")}</p>
                      </div>
                      <Badge variant="outline" className="bg-white">Scheduled</Badge>
                    </div>
                  ))}
                  {patientAppointments.filter(app => app.status === 'scheduled').length === 0 && (
                    <p className="text-sm text-slate-400 text-center py-4">No upcoming appointments</p>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-sm border-slate-200">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-primary" />
                  Recent Invoices
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {patientInvoices.slice(0, 5).map(inv => (
                    <div key={inv.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                      <div>
                        <p className="font-bold text-slate-900">{inv.invoiceNumber}</p>
                        <p className="text-sm text-slate-500">{format(new Date(inv.createdAt!), "MMM d, yyyy")}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-slate-900">K{Number(inv.totalAmount).toLocaleString()}</p>
                        <StatusBadge status={inv.status} />
                      </div>
                    </div>
                  ))}
                  {patientInvoices.length === 0 && (
                    <p className="text-sm text-slate-400 text-center py-4">No recent invoices</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Welcome back, {user?.name}</h1>
            <p className="text-slate-500 mt-1 flex items-center gap-2">
              <MapPin className="w-4 h-4" />
              {userLocation?.name || "Global View"}
            </p>
          </div>
          {canBookAppointment && <BookAppointmentDialog />}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat) => {
            const isVisible =
              user?.role === 'super_admin' ||
              (stat.label === "Total Patients" && ['front_desk', 'sales'].includes(user?.role || '')) ||
              (stat.label === "Active Invoices" && ['front_desk', 'sales', 'accounting'].includes(user?.role || '')) ||
              (stat.label === "Workshop Jobs" && ['workshop', 'sales'].includes(user?.role || '')) ||
              (stat.label === "Total Revenue" && ['accounting'].includes(user?.role || ''));

            if (!isVisible) return null;

            return (
              <Card key={stat.label} className="border-none shadow-sm overflow-hidden hover-elevate">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-500">{stat.label}</p>
                      <h3 className="text-2xl font-bold text-slate-900 mt-1">{stat.value}</h3>
                    </div>
                    <div className={`${stat.bg} p-3 rounded-2xl`}>
                      <stat.icon className={`w-6 h-6 ${stat.color}`} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <Card className="lg:col-span-2 shadow-sm border-slate-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-primary" />
                Revenue Overview (Last 7 Days)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                      cursor={{ fill: '#f8fafc' }}
                    />
                    <Bar dataKey="revenue" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-sm border-slate-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-red-600">
                <AlertCircle className="w-5 h-5" />
                Inventory Alerts
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {lowStockItems.length > 0 ? lowStockItems.map(item => (
                  <div key={item.id} className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-100">
                    <div className="flex items-center gap-3">
                      <Package className="w-4 h-4 text-red-500" />
                      <div>
                        <p className="text-sm font-medium text-red-900">{item.name}</p>
                        <p className="text-xs text-red-600">Only {item.stockQuantity} remaining</p>
                      </div>
                    </div>
                    <Button size="sm" variant="ghost" className="text-red-600 hover:bg-red-100">Restock</Button>
                  </div>
                )) : (
                  <div className="text-center py-8 text-slate-400">
                    <CheckCircle className="w-8 h-8 mx-auto mb-2 text-green-500 opacity-20" />
                    <p>All stock levels healthy</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {user?.role === 'super_admin' && <AuditLogCard />}
          {canSeeAppointments && (
            <Card className="shadow-sm border-slate-200">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-primary" />
                  Recent Site Appointment Requests
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {siteAppointments?.slice(0, 5).map((msg) => (
                    <div key={msg.id} className="flex flex-col gap-1 p-3 bg-slate-50 rounded-lg border border-slate-100">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sm text-slate-900">{msg.name}</span>
                        <Badge variant="outline" className="capitalize text-[10px]">{msg.department}</Badge>
                      </div>
                      <span className="text-xs font-medium text-primary">{msg.subject}</span>
                      <p className="text-sm text-slate-600 line-clamp-2">{msg.message}</p>
                    </div>
                  ))}
                  {(!siteAppointments || siteAppointments.length === 0) && (
                    <p className="text-sm text-slate-400 text-center py-4">No recent site messages</p>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          <Card className="shadow-sm border-slate-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-primary" />
                Recent Invoices
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {invoicesLoading ? (
                  <div className="text-center py-4 text-slate-500">Loading...</div>
                ) : filteredInvoices?.slice(0, 5).map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-100 hover:bg-slate-100 transition-colors cursor-pointer"
                    onClick={() => setLocation(`/dashboard/patients/${inv.customerId}`)}
                  >
                    <div className="flex flex-col">
                      <span className="font-medium text-slate-900">
                        {inv.customer?.firstName} {inv.customer?.lastName}
                      </span>
                      <span className="text-xs text-slate-500">{inv.invoiceNumber}</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <StatusBadge status={inv.status} />
                      <span className="font-semibold text-slate-900 w-20 text-right">
                        K{Number(inv.totalAmount).toLocaleString()}
                      </span>
                    </div>
                  </div>
                ))}
                {filteredInvoices?.length === 0 && (
                  <div className="text-center py-8 text-slate-400">No recent activity</div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}

function AuditLogCard() {
  const { data: logs } = useQuery<any[]>({
    queryKey: ["/api/audit-logs"],
  });

  return (
    <Card className="shadow-sm border-slate-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="w-5 h-5 text-primary" />
          System Audit Logs
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4 max-h-[400px] overflow-y-auto">
          {logs?.map((log) => (
            <div key={log.id} className="text-xs p-2 bg-slate-50 rounded border border-slate-100">
              <div className="flex justify-between items-start mb-1">
                <span className="font-bold text-slate-700">{log.user?.name}</span>
                <span className="text-slate-400">{new Date(log.createdAt).toLocaleString()}</span>
              </div>
              <p className="font-medium text-slate-900">{log.action}</p>
              <p className="text-slate-500 mt-1">{log.details}</p>
            </div>
          ))}
          {(!logs || logs.length === 0) && (
            <p className="text-sm text-slate-400 text-center py-4">No activity logs found</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function BookAppointmentDialog() {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  const contactMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/contact/submit", data);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Appointment Logged", description: "Internal appointment request has been recorded." });
      form.reset();
      setOpen(false);
      queryClient.invalidateQueries({ queryKey: ["/api/contact/list"] });
    },
    onError: () => {
      toast({ variant: "destructive", title: "Error", description: "Failed to log request." });
    }
  });

  const form = useForm({
    resolver: zodResolver(insertContactMessageSchema),
    defaultValues: {
      name: "",
      email: "",
      subject: "Internal Appointment Request",
      message: "",
      department: "general",
      locationId: ""
    }
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-slate-900 hover:bg-slate-800 text-white shadow-lg">
          <Calendar className="w-4 h-4 mr-2" />
          Book Appointment
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Book Patient Appointment</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit((data) => contactMutation.mutate(data))} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Patient Name</FormLabel>
                  <FormControl><Input placeholder="Full Name" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="department"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Department</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select department" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="general">General Reception</SelectItem>
                        <SelectItem value="optician">Optician / Eye Care</SelectItem>
                        <SelectItem value="dental">Dental Care</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Contact Info (Optional)</FormLabel>
                    <FormControl><Input placeholder="Email or Phone" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="message"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes / Reason for Visit</FormLabel>
                  <FormControl><Textarea rows={3} placeholder="Additional details..." {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full bg-primary hover:bg-blue-700" disabled={contactMutation.isPending}>
              {contactMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Send className="w-4 h-4 mr-2" />}
              Confirm Appointment
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}