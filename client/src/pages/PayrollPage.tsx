import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Employee, Payroll, InsertEmployee, InsertPayroll } from "@shared/schema";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Plus, Users, Receipt, CreditCard, CheckCircle, Clock } from "lucide-react";
import { format } from "date-fns";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/hooks/use-auth";
import { MapPin } from "lucide-react";

export default function PayrollPage() {
    const { user } = useAuth();
    const [isEmployeeDialogOpen, setIsEmployeeDialogOpen] = useState(false);
    const [isPayrollDialogOpen, setIsPayrollDialogOpen] = useState(false);
    const [selectedPeriod, setSelectedPeriod] = useState(format(new Date(), "yyyy-MM"));
    const [selectedLocation, setSelectedLocation] = useState<string | undefined>(user?.locationId);

    const isGlobalRole = ['super_admin', 'admin', 'accounting'].includes(user?.role || '');

    const { data: locations } = useQuery<Location[]>({
        queryKey: ["/api/locations"],
    });

    const { data: employees, isLoading: loadingEmployees } = useQuery<Employee[]>({
        queryKey: ["/api/employees", { locationId: selectedLocation }],
        queryFn: async () => {
            const url = selectedLocation && isGlobalRole
                ? `/api/employees?locationId=${selectedLocation}`
                : "/api/employees";
            const res = await fetch(url);
            if (!res.ok) throw new Error("Failed to fetch employees");
            return res.json();
        }
    });

    const { data: payrollRecords, isLoading: loadingPayroll } = useQuery<(Payroll & { employee: Employee })[]>({
        queryKey: ["/api/payroll", { period: selectedPeriod, locationId: selectedLocation }],
        queryFn: async () => {
            const url = new URL("/api/payroll", window.location.origin);
            url.searchParams.append("period", selectedPeriod);
            if (selectedLocation && isGlobalRole) {
                url.searchParams.append("locationId", selectedLocation);
            }
            const res = await fetch(url.toString());
            if (!res.ok) throw new Error("Failed to fetch payroll");
            return res.json();
        }
    });

    const createEmployeeMutation = useMutation({
        mutationFn: async (data: InsertEmployee) => {
            const res = await apiRequest("POST", "/api/employees", data);
            return res.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["/api/employees"] });
            setIsEmployeeDialogOpen(false);
            toast({ title: "Success", description: "Employee added successfully" });
        },
    });

    const processPayrollMutation = useMutation({
        mutationFn: async (data: InsertPayroll) => {
            const res = await apiRequest("POST", "/api/payroll", data);
            return res.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["/api/payroll"] });
            setIsPayrollDialogOpen(false);
            toast({ title: "Success", description: "Payroll processed successfully" });
        },
    });

    const updatePayrollStatusMutation = useMutation({
        mutationFn: async ({ id, status }: { id: number, status: string }) => {
            const res = await apiRequest("PATCH", `/api/payroll/${id}`, { status });
            return res.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["/api/payroll"] });
            toast({ title: "Success", description: "Payroll status updated" });
        },
    });

    const calculateZambianTax = (gross: number) => {
        const napsa = gross * 0.05;
        const nhimaEmployee = gross * 0.01;
        const nhimaEmployer = gross * 0.01;
        const sdl = gross * 0.005;

        let taxable = gross - napsa - nhimaEmployee;
        let paye = 0;

        if (taxable > 9200) {
            paye += (taxable - 9200) * 0.37;
            taxable = 9200;
        }
        if (taxable > 7100) {
            paye += (taxable - 7100) * 0.30;
            taxable = 7100;
        }
        if (taxable > 5100) {
            paye += (taxable - 5100) * 0.20;
        }

        return {
            napsa,
            paye,
            nhimaEmployee,
            nhimaEmployer,
            sdl,
            net: gross - napsa - paye - nhimaEmployee
        };
    };

    return (
        <div className="p-8 max-w-7xl mx-auto space-y-8">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900">Payroll Management</h1>
                    <p className="text-slate-500">Manage employees and process monthly payroll (Zambia PAYE/NAPSA)</p>
                </div>
                <div className="flex gap-4">
                    <Dialog open={isEmployeeDialogOpen} onOpenChange={setIsEmployeeDialogOpen}>
                        <DialogTrigger asChild>
                            <Button variant="outline"><Users className="w-4 h-4 mr-2" /> Add Employee</Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader><DialogTitle>Add New Employee</DialogTitle></DialogHeader>
                            <form className="space-y-4" onSubmit={(e) => {
                                e.preventDefault();
                                const formData = new FormData(e.currentTarget);
                                createEmployeeMutation.mutate({
                                    name: formData.get("name") as string,
                                    position: formData.get("position") as string,
                                    nrc: formData.get("nrc") as string,
                                    basicSalary: formData.get("salary") as string,
                                    bankName: formData.get("bank") as string,
                                    accountNumber: formData.get("account") as string,
                                    locationId: formData.get("locationId") as string,
                                    isActive: true
                                });
                            }}>
                                <div className="grid gap-2">
                                    <Label htmlFor="name">Full Name</Label>
                                    <Input id="name" name="name" required />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="position">Position</Label>
                                    <Input id="position" name="position" required />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="nrc">NRC Number</Label>
                                    <Input id="nrc" name="nrc" required placeholder="123456/11/1" />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="salary">Basic Salary (K)</Label>
                                    <Input id="salary" name="salary" type="number" step="0.01" required />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="grid gap-2">
                                        <Label htmlFor="bank">Bank Name</Label>
                                        <Input id="bank" name="bank" />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="account">Account Number</Label>
                                        <Input id="account" name="account" />
                                    </div>
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="locationId">Location</Label>
                                    <Select name="locationId" defaultValue={user?.locationId || ""}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select location" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {locations?.map(loc => (
                                                <SelectItem key={loc.id} value={loc.id}>{loc.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <Button type="submit" className="w-full" disabled={createEmployeeMutation.isPending}>
                                    {createEmployeeMutation.isPending ? "Adding..." : "Add Employee"}
                                </Button>
                            </form>
                        </DialogContent>
                    </Dialog>

                    <Dialog open={isPayrollDialogOpen} onOpenChange={setIsPayrollDialogOpen}>
                        <DialogTrigger asChild>
                            <Button className="bg-primary hover:bg-blue-600"><Receipt className="w-4 h-4 mr-2" /> Process Payroll</Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[600px]">
                            <DialogHeader><DialogTitle>Process Monthly Payroll</DialogTitle></DialogHeader>
                            <div className="space-y-4">
                                <div className="grid gap-2">
                                    <Label>Payroll Period</Label>
                                    <Input type="month" value={selectedPeriod} onChange={(e) => setSelectedPeriod(e.target.value)} />
                                </div>
                                <div className="border rounded-md max-h-[300px] overflow-y-auto">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Employee</TableHead>
                                                <TableHead className="text-right">Gross</TableHead>
                                                <TableHead className="text-right">Net</TableHead>
                                                <TableHead></TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {employees?.filter(emp => emp.isActive).map(emp => {
                                                const tax = calculateZambianTax(Number(emp.basicSalary));
                                                const isProcessed = payrollRecords?.some(p => p.employeeId === emp.id);
                                                return (
                                                    <TableRow key={emp.id}>
                                                        <TableCell className="font-medium">{emp.name}</TableCell>
                                                        <TableCell className="text-right">K{Number(emp.basicSalary).toFixed(2)}</TableCell>
                                                        <TableCell className="text-right">K{tax.net.toFixed(2)}</TableCell>
                                                        <TableCell className="text-right">
                                                            <Button
                                                                size="sm"
                                                                disabled={isProcessed || processPayrollMutation.isPending}
                                                                onClick={() => processPayrollMutation.mutate({
                                                                    employeeId: emp.id,
                                                                    period: selectedPeriod,
                                                                    grossPay: emp.basicSalary.toString(),
                                                                    napsa: tax.napsa.toFixed(2),
                                                                    paye: tax.paye.toFixed(2),
                                                                    sdl: tax.sdl.toFixed(2),
                                                                    nhimaEmployee: tax.nhimaEmployee.toFixed(2),
                                                                    nhimaEmployer: tax.nhimaEmployer.toFixed(2),
                                                                    netPay: tax.net.toFixed(2),
                                                                    status: "pending"
                                                                })}
                                                            >
                                                                {isProcessed ? "Processed" : "Process"}
                                                            </Button>
                                                        </TableCell>
                                                    </TableRow>
                                                );
                                            })}
                                        </TableBody>
                                    </Table>
                                </div>
                            </div>
                        </DialogContent>
                    </Dialog>
                </div>
            </div>

            {isGlobalRole && (
                <Card className="border-blue-100 bg-blue-50/30">
                    <CardContent className="p-4 flex items-center gap-4">
                        <MapPin className="w-5 h-5 text-blue-600" />
                        <div className="flex-1">
                            <Label className="text-xs font-semibold text-blue-600 uppercase tracking-wider">Filter by Location</Label>
                            <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                                <SelectTrigger className="bg-white border-blue-100 mt-1">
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
                    </CardContent>
                </Card>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="bg-blue-50 border-blue-100">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-blue-600">Total Employees</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-blue-900">{employees?.length || 0}</div>
                    </CardContent>
                </Card>
                <Card className="bg-green-50 border-green-100">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-green-600">Total Net Pay ({selectedPeriod})</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-green-900">
                            K{payrollRecords?.reduce((sum, p) => sum + Number(p.netPay), 0).toFixed(2) || "0.00"}
                        </div>
                    </CardContent>
                </Card>
                <Card className="bg-amber-50 border-amber-100">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-amber-600">Total Statutory Deductions ({selectedPeriod})</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-amber-900">
                            K{payrollRecords?.reduce((sum, p) =>
                                sum + Number(p.paye) + Number(p.napsa) + Number(p.nhimaEmployee) + Number(p.nhimaEmployer) + Number(p.sdl), 0
                            ).toFixed(2) || "0.00"}
                        </div>
                        <p className="text-[10px] text-amber-600 mt-1">Includes PAYE, NAPSA, NHIMA & SDL</p>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <CardTitle>Payroll Records</CardTitle>
                        <Input
                            type="month"
                            className="w-[200px]"
                            value={selectedPeriod}
                            onChange={(e) => setSelectedPeriod(e.target.value)}
                        />
                    </div>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Employee</TableHead>
                                <TableHead>Period</TableHead>
                                <TableHead className="text-right">Gross Pay</TableHead>
                                <TableHead className="text-right">NAPSA</TableHead>
                                <TableHead className="text-right">NHIMA</TableHead>
                                <TableHead className="text-right">PAYE</TableHead>
                                <TableHead className="text-right">SDL (ER)</TableHead>
                                <TableHead className="text-right">Net Pay</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loadingPayroll ? (
                                <TableRow><TableCell colSpan={8} className="text-center py-8 text-slate-400">Loading payroll records...</TableCell></TableRow>
                            ) : payrollRecords?.length === 0 ? (
                                <TableRow><TableCell colSpan={8} className="text-center py-8 text-slate-400">No payroll records found for this period</TableCell></TableRow>
                            ) : payrollRecords?.map((record) => (
                                <TableRow key={record.id}>
                                    <TableCell className="font-medium">{record.employee.name}</TableCell>
                                    <TableCell>{record.period}</TableCell>
                                    <TableCell className="text-right">K{Number(record.grossPay).toFixed(2)}</TableCell>
                                    <TableCell className="text-right">K{Number(record.napsa).toFixed(2)}</TableCell>
                                    <TableCell className="text-right">K{Number(record.nhimaEmployee).toFixed(2)}</TableCell>
                                    <TableCell className="text-right">K{Number(record.paye).toFixed(2)}</TableCell>
                                    <TableCell className="text-right text-slate-500">K{Number(record.sdl).toFixed(2)}</TableCell>
                                    <TableCell className="text-right font-bold">K{Number(record.netPay).toFixed(2)}</TableCell>
                                    <TableCell>
                                        {record.status === 'paid' ? (
                                            <span className="inline-flex items-center text-green-600 text-xs font-semibold bg-green-50 px-2 py-1 rounded-full">
                                                <CheckCircle className="w-3 h-3 mr-1" /> Paid
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center text-amber-600 text-xs font-semibold bg-amber-50 px-2 py-1 rounded-full">
                                                <Clock className="w-3 h-3 mr-1" /> Pending
                                            </span>
                                        )}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        {record.status === 'pending' && (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => updatePayrollStatusMutation.mutate({ id: record.id, status: 'paid' })}
                                            >
                                                Mark as Paid
                                            </Button>
                                        )}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}
