import { Layout } from "@/components/Layout";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Location, InsertLocation } from "@shared/schema";
import {
    MapPin,
    Plus,
    Edit2,
    CheckCircle2,
    XCircle,
    Stethoscope,
    Eye,
    Truck,
    Loader2,
    Building2
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertLocationSchema } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function LocationsPage() {
    const { user } = useAuth();
    const { data: locations, isLoading } = useQuery<Location[]>({
        queryKey: ["/api/locations"],
    });

    const canManage = user && ['super_admin', 'admin'].includes(user.role);

    return (
        <Layout>
            <div className="space-y-8">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900">Clinic Locations</h1>
                        <p className="text-slate-500 mt-1">Manage your clinic branches and available services.</p>
                    </div>
                    {canManage && <LocationDialog />}
                </div>

                {isLoading ? (
                    <div className="flex items-center justify-center h-64">
                        <Loader2 className="w-8 h-8 animate-spin text-primary" />
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {locations?.map((location) => (
                            <Card key={location.id} className="border-none shadow-sm hover:shadow-md transition-all group">
                                <CardHeader className="pb-4">
                                    <div className="flex justify-between items-start">
                                        <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors">
                                            <Building2 className="w-6 h-6" />
                                        </div>
                                        {canManage && <LocationDialog location={location} />}
                                    </div>
                                    <CardTitle className="text-xl mt-4">{location.name}</CardTitle>
                                    <p className="text-sm text-slate-500 flex items-center gap-1 mt-1">
                                        <MapPin className="w-3 h-3" /> {location.address}
                                    </p>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="space-y-2">
                                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Available Services</p>
                                        <div className="flex flex-wrap gap-2">
                                            {location.services.map((service) => (
                                                <Badge key={service} variant="secondary" className="bg-slate-100 text-slate-700 capitalize flex items-center gap-1">
                                                    {service === 'optician' && <Eye className="w-3 h-3" />}
                                                    {service === 'dental' && <Stethoscope className="w-3 h-3" />}
                                                    {service === 'wholesale' && <Truck className="w-3 h-3" />}
                                                    {service}
                                                </Badge>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="pt-4 border-t border-slate-50 flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            {location.supportsWholesale ? (
                                                <Badge variant="outline" className="border-emerald-200 text-emerald-700 bg-emerald-50">
                                                    Wholesale Hub
                                                </Badge>
                                            ) : (
                                                <Badge variant="outline" className="border-slate-200 text-slate-400">
                                                    Retail Only
                                                </Badge>
                                            )}
                                        </div>
                                        <span className="text-xs text-slate-400 font-medium">ID: {location.id}</span>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}
            </div>
        </Layout>
    );
}

function LocationDialog({ location }: { location?: Location }) {
    const [open, setOpen] = useState(false);
    const { toast } = useToast();

    const form = useForm({
        resolver: zodResolver(insertLocationSchema),
        defaultValues: location ? {
            id: location.id,
            name: location.name,
            address: location.address,
            services: location.services,
            supportsWholesale: location.supportsWholesale,
        } : {
            id: "",
            name: "",
            address: "",
            services: ["optician"],
            supportsWholesale: false,
        }
    });

    const mutation = useMutation({
        mutationFn: async (data: any) => {
            const res = location
                ? await apiRequest("PATCH", `/api/locations/${location.id}`, data)
                : await apiRequest("POST", "/api/locations", data);
            return res.json();
        },
        onSuccess: () => {
            toast({
                title: location ? "Location Updated" : "Location Created",
                description: `Successfully ${location ? "updated" : "created"} ${form.getValues("name")}.`
            });
            queryClient.invalidateQueries({ queryKey: ["/api/locations"] });
            setOpen(false);
            if (!location) form.reset();
        }
    });

    const servicesList = [
        { id: "optician", label: "Optician / Eye Care" },
        { id: "dental", label: "Dental Care" },
        { id: "wholesale", label: "Wholesale Distribution" },
    ];

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {location ? (
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-primary">
                        <Edit2 className="w-4 h-4" />
                    </Button>
                ) : (
                    <Button className="bg-primary hover:bg-blue-700 shadow-lg shadow-blue-500/20">
                        <Plus className="w-4 h-4 mr-2" /> Add Location
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>{location ? "Edit Location" : "Add New Location"}</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit((data) => mutation.mutate(data))} className="space-y-6">
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="id"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Location ID</FormLabel>
                                        <FormControl>
                                            <Input placeholder="e.g. lusaka-west" disabled={!!location} {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="name"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Location Name</FormLabel>
                                        <FormControl>
                                            <Input placeholder="e.g. Lusaka West Branch" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <FormField
                            control={form.control}
                            name="address"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Physical Address</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Plot number, Street, City" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="space-y-4">
                            <FormLabel>Available Services</FormLabel>
                            <div className="grid grid-cols-1 gap-3">
                                {servicesList.map((service) => (
                                    <FormField
                                        key={service.id}
                                        control={form.control}
                                        name="services"
                                        render={({ field }) => (
                                            <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-3 bg-slate-50 rounded-xl border border-slate-100">
                                                <FormControl>
                                                    <Checkbox
                                                        checked={field.value?.includes(service.id)}
                                                        onCheckedChange={(checked) => {
                                                            const current = field.value || [];
                                                            const updated = checked
                                                                ? [...current, service.id]
                                                                : current.filter((val) => val !== service.id);
                                                            field.onChange(updated);
                                                        }}
                                                    />
                                                </FormControl>
                                                <div className="space-y-1 leading-none">
                                                    <FormLabel className="text-sm font-medium cursor-pointer">
                                                        {service.label}
                                                    </FormLabel>
                                                </div>
                                            </FormItem>
                                        )}
                                    />
                                ))}
                            </div>
                        </div>

                        <FormField
                            control={form.control}
                            name="supportsWholesale"
                            render={({ field }) => (
                                <FormItem className="flex flex-row items-center justify-between p-4 bg-blue-50/50 rounded-xl border border-blue-100">
                                    <div className="space-y-0.5">
                                        <FormLabel className="text-base text-blue-900">Wholesale Support</FormLabel>
                                        <FormDescription className="text-blue-700/70">
                                            Enable this location to handle wholesale inventory and orders.
                                        </FormDescription>
                                    </div>
                                    <FormControl>
                                        <Checkbox
                                            checked={field.value}
                                            onCheckedChange={field.onChange}
                                        />
                                    </FormControl>
                                </FormItem>
                            )}
                        />

                        <Button type="submit" className="w-full bg-primary hover:bg-blue-700" disabled={mutation.isPending}>
                            {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                            {location ? "Update Location" : "Create Location"}
                        </Button>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}
