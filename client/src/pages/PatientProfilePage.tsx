import { Layout } from "@/components/Layout";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Customer, Invoice, ClinicalRecord, Appointment, User, type Location } from "@shared/schema";
import {
    History,
    FileText,
    Calendar,
    Plus,
    Phone,
    MapPin,
    Mail,
    Stethoscope,
    Clock,
    ChevronRight,
    Loader2,
    AlertCircle
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/StatusBadge";
import { format } from "date-fns";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertClinicalRecordSchema, insertAppointmentSchema } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { CreateInvoiceDialog } from "./InvoicesPage";
import { useAuth } from "@/hooks/use-auth";

export default function PatientProfilePage() {
    const { id } = useParams();
    const [, setLocation] = useLocation();
    const { user } = useAuth();
    const { toast } = useToast();

    const { data: customer, isLoading: customerLoading } = useQuery<Customer>({
        queryKey: [`/api/customers/${id}`],
    });

    const { data: invoices } = useQuery<Invoice[]>({
        queryKey: ["/api/invoices", { customerId: id }],
        queryFn: async () => {
            const res = await fetch(`/api/invoices?customerId=${id}`);
            if (!res.ok) throw new Error("Failed to fetch invoices");
            return res.json();
        }
    });

    const { data: clinicalRecords } = useQuery<ClinicalRecord[]>({
        queryKey: [`/api/clinical-records/${id}`],
    });

    const { data: appointments } = useQuery<Appointment[]>({
        queryKey: [`/api/appointments`, { customerId: id }],
    });

    const { data: users } = useQuery<User[]>({
        queryKey: ["/api/users"],
    });

    if (customerLoading) {
        return (
            <Layout>
                <div className="flex items-center justify-center h-[60vh]">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
            </Layout>
        );
    }

    if (!customer) {
        return (
            <Layout>
                <div className="text-center py-12">
                    <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                    <h2 className="text-2xl font-bold">Patient Not Found</h2>
                    <Button variant="link" onClick={() => setLocation("/dashboard/customers")}>Back to Patients</Button>
                </div>
            </Layout>
        );
    }

    // Combine all events into a single timeline
    const timelineEvents = [
        ...(invoices || []).map(inv => ({
            id: `inv-${inv.id}`,
            type: 'invoice',
            date: new Date(inv.createdAt!),
            title: inv.status === 'quotation' ? 'Quotation Created' : 'Invoice Created',
            description: `Number: ${inv.invoiceNumber}`,
            amount: inv.totalAmount,
            status: inv.status,
            raw: inv
        })),
        ...(clinicalRecords || []).map(rec => ({
            id: `rec-${rec.id}`,
            type: 'clinical',
            date: new Date(rec.createdAt),
            title: rec.type === 'optician_note' ? 'Optician Consultation' : 'Dental Consultation',
            description: rec.content,
            provider: users?.find(u => u.id === rec.userId)?.name,
            raw: rec
        })),
        ...(appointments || []).map(app => ({
            id: `app-${app.id}`,
            type: 'appointment',
            date: new Date(app.appointmentDate),
            title: `${app.serviceType.charAt(0).toUpperCase() + app.serviceType.slice(1)} Appointment`,
            description: app.notes || 'No notes provided',
            status: app.status,
            raw: app
        }))
    ].sort((a, b) => b.date.getTime() - a.date.getTime());

    return (
        <Layout>
            <div className="space-y-8">
                {/* Header & Quick Actions */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-2xl bg-blue-600 text-white flex items-center justify-center text-2xl font-bold shadow-lg shadow-blue-500/20">
                            {customer.firstName[0]}{customer.lastName[0]}
                        </div>
                        <div>
                            <h1 className="text-3xl font-bold text-slate-900">{customer.firstName} {customer.lastName}</h1>
                            <div className="flex items-center gap-3 mt-1">
                                <Badge variant="outline" className="bg-slate-50">{customer.customerId}</Badge>
                                <span className="text-sm text-slate-500 flex items-center gap-1">
                                    <Clock className="w-3 h-3" /> Registered {format(new Date(customer.createdAt!), "MMM d, yyyy")}
                                </span>
                            </div>
                        </div>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        <CreateInvoiceDialog initialCustomerId={customer.id.toString()} />
                        <BookAppointmentDialog customerId={customer.id} />
                        <AddClinicalNoteDialog customerId={customer.id} />
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Left Column: Contact & Info */}
                    <div className="space-y-6">
                        <Card className="border-none shadow-sm">
                            <CardHeader>
                                <CardTitle className="text-lg">Contact Information</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                                    <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center text-blue-600 shadow-sm">
                                        <Phone className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-500 font-medium">Phone Number</p>
                                        <p className="text-sm font-semibold">{customer.phone || "N/A"}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                                    <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center text-blue-600 shadow-sm">
                                        <Mail className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-500 font-medium">Email Address</p>
                                        <p className="text-sm font-semibold">{customer.email || "No email provided"}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                                    <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center text-blue-600 shadow-sm">
                                        <MapPin className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-500 font-medium">Residential Address</p>
                                        <p className="text-sm font-semibold">{customer.address || "No address provided"}</p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="border-none shadow-sm">
                            <CardHeader>
                                <CardTitle className="text-lg">Medical Summary</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex justify-between items-center py-2 border-b border-slate-100">
                                    <span className="text-sm text-slate-500">Total Visits</span>
                                    <span className="font-bold">{appointments?.length || 0}</span>
                                </div>
                                <div className="flex justify-between items-center py-2 border-b border-slate-100">
                                    <span className="text-sm text-slate-500">Clinical Records</span>
                                    <span className="font-bold">{clinicalRecords?.length || 0}</span>
                                </div>
                                <div className="flex justify-between items-center py-2">
                                    <span className="text-sm text-slate-500">Last Visit</span>
                                    <span className="font-bold">
                                        {appointments?.[0] ? format(new Date(appointments[0].appointmentDate), "MMM d, yyyy") : "Never"}
                                    </span>
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Right Column: Unified Timeline */}
                    <div className="lg:col-span-2 space-y-6">
                        <div className="flex items-center justify-between">
                            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                                <History className="w-5 h-5 text-primary" />
                                Patient History Timeline
                            </h2>
                            <div className="flex gap-2">
                                <Badge variant="secondary" className="cursor-pointer">All</Badge>
                                <Badge variant="outline" className="cursor-pointer">Clinical</Badge>
                                <Badge variant="outline" className="cursor-pointer">Billing</Badge>
                            </div>
                        </div>

                        <div className="relative space-y-8 before:absolute before:inset-0 before:ml-5 before:-translate-x-px before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-200 before:to-transparent">
                            {timelineEvents.length === 0 ? (
                                <div className="text-center py-20 bg-slate-50 rounded-3xl border border-dashed border-slate-200">
                                    <History className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                                    <p className="text-slate-500 font-medium">No history recorded yet</p>
                                    <p className="text-sm text-slate-400">Start by booking an appointment or adding a clinical note.</p>
                                </div>
                            ) : timelineEvents.map((event) => (
                                <div key={event.id} className="relative flex items-start gap-6 group">
                                    <div className={`mt-1.5 w-10 h-10 rounded-full border-4 border-white shadow-sm flex items-center justify-center z-10 transition-transform group-hover:scale-110 ${event.type === 'clinical' ? 'bg-emerald-500 text-white' :
                                        event.type === 'invoice' ? 'bg-blue-500 text-white' :
                                            'bg-amber-500 text-white'
                                        }`}>
                                        {event.type === 'clinical' ? <Stethoscope className="w-5 h-5" /> :
                                            event.type === 'invoice' ? <FileText className="w-5 h-5" /> :
                                                <Calendar className="w-5 h-5" />}
                                    </div>

                                    <div className="flex-1 bg-white p-5 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all">
                                        <div className="flex justify-between items-start mb-2">
                                            <div>
                                                <h4 className="font-bold text-slate-900">{event.title}</h4>
                                                <p className="text-xs text-slate-500 font-medium">
                                                    {format(event.date, "MMMM d, yyyy 'at' h:mm a")}
                                                </p>
                                            </div>
                                            {event.status && <StatusBadge status={event.status} />}
                                        </div>

                                        <p className="text-sm text-slate-600 leading-relaxed mt-3">
                                            {event.description}
                                        </p>

                                        {event.provider && (
                                            <div className="mt-4 pt-4 border-t border-slate-50 flex items-center justify-between">
                                                <span className="text-xs text-slate-400">Provider: <span className="font-semibold text-slate-600">{event.provider}</span></span>
                                                <Button variant="ghost" size="sm" className="h-8 text-xs text-primary hover:text-primary hover:bg-blue-50">
                                                    View Details <ChevronRight className="w-3 h-3 ml-1" />
                                                </Button>
                                            </div>
                                        )}

                                        {event.type === 'invoice' && (
                                            <div className="mt-4 pt-4 border-t border-slate-50 flex items-center justify-between">
                                                <span className="text-sm font-bold text-slate-900">K{Number(event.amount).toLocaleString()}</span>
                                                <Button variant="ghost" size="sm" className="h-8 text-xs text-primary hover:text-primary hover:bg-blue-50">
                                                    View Invoice <ChevronRight className="w-3 h-3 ml-1" />
                                                </Button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </Layout>
    );
}

function AddClinicalNoteDialog({ customerId }: { customerId: number }) {
    const [open, setOpen] = useState(false);
    const { toast } = useToast();

    const form = useForm({
        resolver: zodResolver(insertClinicalRecordSchema),
        defaultValues: {
            customerId,
            type: "optician_note",
            content: "",
        }
    });

    const mutation = useMutation({
        mutationFn: async (data: any) => {
            const res = await apiRequest("POST", "/api/clinical-records", data);
            return res.json();
        },
        onSuccess: () => {
            toast({ title: "Note Added", description: "Clinical record has been saved." });
            queryClient.invalidateQueries({ queryKey: [`/api/clinical-records/${customerId}`] });
            setOpen(false);
            form.reset();
        }
    });

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" className="border-emerald-200 text-emerald-700 hover:bg-emerald-50">
                    <Stethoscope className="w-4 h-4 mr-2" /> Add Clinical Note
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader><DialogTitle>Add Clinical Record</DialogTitle></DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit((data) => mutation.mutate(data))} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="type"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Record Type</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                                        <SelectContent>
                                            <SelectItem value="optician_note">Optician Consultation</SelectItem>
                                            <SelectItem value="dental_note">Dental Consultation</SelectItem>
                                            <SelectItem value="prescription">Prescription</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="content"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Clinical Notes</FormLabel>
                                    <FormControl><Textarea rows={6} {...field} /></FormControl>
                                </FormItem>
                            )}
                        />
                        <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700" disabled={mutation.isPending}>
                            Save Clinical Record
                        </Button>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}

function BookAppointmentDialog({ customerId }: { customerId: number }) {
    const [open, setOpen] = useState(false);
    const { user } = useAuth();
    const { toast } = useToast();

    const { data: locations } = useQuery<Location[]>({ queryKey: ["/api/locations"] });

    const form = useForm({
        resolver: zodResolver(insertAppointmentSchema),
        defaultValues: {
            customerId,
            locationId: user?.locationId || "lusaka-main",
            serviceType: "optician",
            appointmentDate: new Date().toISOString().slice(0, 16),
            notes: "",
        }
    });

    const mutation = useMutation({
        mutationFn: async (data: any) => {
            const res = await apiRequest("POST", "/api/appointments", {
                ...data,
                appointmentDate: new Date(data.appointmentDate).toISOString()
            });
            return res.json();
        },
        onSuccess: () => {
            toast({ title: "Appointment Booked", description: "The appointment has been scheduled." });
            queryClient.invalidateQueries({ queryKey: [`/api/appointments`] });
            setOpen(false);
            form.reset();
        }
    });

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" className="border-amber-200 text-amber-700 hover:bg-amber-50">
                    <Calendar className="w-4 h-4 mr-2" /> Book Appointment
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader><DialogTitle>Schedule Appointment</DialogTitle></DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit((data) => mutation.mutate(data))} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="serviceType"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Service</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                                            <SelectContent>
                                                <SelectItem value="optician">Optician</SelectItem>
                                                <SelectItem value="dental">Dental</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="locationId"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Location</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                                            <SelectContent>
                                                {locations?.map(loc => (
                                                    <SelectItem key={loc.id} value={loc.id}>{loc.name}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </FormItem>
                                )}
                            />
                        </div>
                        <FormField
                            control={form.control}
                            name="appointmentDate"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Date & Time</FormLabel>
                                    <FormControl><Input type="datetime-local" {...field} /></FormControl>
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="notes"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Notes (Optional)</FormLabel>
                                    <FormControl><Textarea {...field} /></FormControl>
                                </FormItem>
                            )}
                        />
                        <Button type="submit" className="w-full bg-amber-600 hover:bg-amber-700" disabled={mutation.isPending}>
                            Confirm Appointment
                        </Button>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}
