import { useQuery, useMutation } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertExpenseSchema, type Expense, type Payment } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Plus, Receipt, CreditCard, ArrowDownRight, ArrowUpRight, Download } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function AccountingPage() {
  const { toast } = useToast();
  const { data: expenses, isLoading: loadingExpenses } = useQuery<Expense[]>({
    queryKey: ["/api/expenses"],
  });

  const { data: payments, isLoading: loadingPayments } = useQuery<Payment[]>({
    queryKey: ["/api/payments"],
  });

  const exportExpensesCSV = () => {
    if (!expenses) return;
    const headers = ["Date", "Description", "Category", "Amount", "Status"];
    const rows = expenses.map(e => [
      new Date(e.date).toLocaleDateString(),
      e.description,
      e.category,
      e.amount,
      e.status
    ]);
    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `expenses_export_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportPaymentsCSV = () => {
    if (!payments) return;
    const headers = ["Date", "Method", "Reference", "Amount"];
    const rows = payments.map(p => [
      new Date(p.date).toLocaleDateString(),
      p.method,
      p.reference || "N/A",
      p.amount
    ]);
    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `payments_export_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportPLCSV = () => {
    const revenueByMethod = payments?.reduce((acc: any, p) => {
      const method = p.method.replace('_', ' ');
      acc[method] = (acc[method] || 0) + Number(p.amount);
      return acc;
    }, {} as any) || {};

    const expensesByCategory = expenses?.reduce((acc: any, e) => {
      acc[e.category] = (acc[e.category] || 0) + Number(e.amount);
      return acc;
    }, {} as any) || {};

    const rows = [
      ["Profit & Loss Statement"],
      ["Generated on", new Date().toLocaleDateString()],
      [],
      ["REVENUE"],
      ...Object.entries(revenueByMethod).map(([method, amount]) => [method, amount]),
      ["TOTAL REVENUE", totalRevenue],
      [],
      ["OPERATING EXPENSES"],
      ...Object.entries(expensesByCategory).map(([category, amount]) => [category, amount]),
      ["TOTAL EXPENSES", totalExpenses],
      [],
      ["NET PROFIT/LOSS", totalRevenue - totalExpenses]
    ];

    const csvContent = rows.map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `pl_statement_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const expenseMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/expenses", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/expenses"] });
      toast({ title: "Success", description: "Expense recorded successfully" });
    },
  });

  const form = useForm({
    resolver: zodResolver(insertExpenseSchema),
    defaultValues: {
      description: "",
      amount: "0",
      category: "other",
      locationId: "lusaka-main",
      status: "pending",
    },
  });

  const totalExpenses = expenses?.reduce((sum, e) => sum + Number(e.amount), 0) || 0;
  const totalRevenue = payments?.reduce((sum, p) => sum + Number(p.amount), 0) || 0;

  return (
    <Layout>
      <div className="p-8 space-y-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Accounting & Finance</h1>
            <p className="text-muted-foreground">Manage cash flow, expenses and financial reports.</p>
          </div>
          <Dialog>
            <DialogTrigger asChild>
              <Button data-testid="button-add-expense">
                <Plus className="w-4 h-4 mr-2" />
                Record Expense
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Record New Expense</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit((data) => expenseMutation.mutate(data))} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="amount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Amount (ZMW)</FormLabel>
                          <FormControl><Input type="number" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="category"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Category</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select category" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="utilities">Utilities</SelectItem>
                              <SelectItem value="rent">Rent</SelectItem>
                              <SelectItem value="salaries">Salaries</SelectItem>
                              <SelectItem value="inventory">Inventory</SelectItem>
                              <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={expenseMutation.isPending}>
                    {expenseMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Save Expense
                  </Button>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Revenue</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold flex items-center gap-2">
                <ArrowUpRight className="text-emerald-500 w-5 h-5" />
                K{totalRevenue.toLocaleString()}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Expenses</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold flex items-center gap-2">
                <ArrowDownRight className="text-red-500 w-5 h-5" />
                K{totalExpenses.toLocaleString()}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Net Income</CardTitle>
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${(totalRevenue - totalExpenses) >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                K{(totalRevenue - totalExpenses).toLocaleString()}
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="expenses">
          <TabsList>
            <TabsTrigger value="expenses">Expenses</TabsTrigger>
            <TabsTrigger value="payments">Payments</TabsTrigger>
            <TabsTrigger value="reports">Financial Reports</TabsTrigger>
          </TabsList>

          <TabsContent value="reports" className="space-y-6">
            <div className="grid gap-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>Profit & Loss Statement</CardTitle>
                  <Button variant="outline" size="sm" onClick={exportPLCSV}>
                    <Download className="w-4 h-4 mr-2" />
                    Export CSV
                  </Button>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between py-2 border-b">
                      <span className="font-semibold">Revenue</span>
                      <span className="font-semibold">K{totalRevenue.toLocaleString()}</span>
                    </div>
                    <div className="pl-4 space-y-1">
                      {payments?.reduce((acc: any, p) => {
                        const method = p.method.replace('_', ' ');
                        acc[method] = (acc[method] || 0) + Number(p.amount);
                        return acc;
                      }, {} as any) && Object.entries(payments?.reduce((acc: any, p) => {
                        const method = p.method.replace('_', ' ');
                        acc[method] = (acc[method] || 0) + Number(p.amount);
                        return acc;
                      }, {} as any) || {}).map(([method, amount]) => (
                        <div key={method} className="flex justify-between text-sm">
                          <span className="capitalize">{method}</span>
                          <span>K{(amount as number).toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between py-2 border-b">
                      <span className="font-semibold text-red-600">Operating Expenses</span>
                      <span className="font-semibold text-red-600">(K{totalExpenses.toLocaleString()})</span>
                    </div>
                    <div className="pl-4 space-y-1">
                      {expenses?.reduce((acc: any, e) => {
                        acc[e.category] = (acc[e.category] || 0) + Number(e.amount);
                        return acc;
                      }, {} as any) && Object.entries(expenses?.reduce((acc: any, e) => {
                        acc[e.category] = (acc[e.category] || 0) + Number(e.amount);
                        return acc;
                      }, {} as any) || {}).map(([category, amount]) => (
                        <div key={category} className="flex justify-between text-sm">
                          <span className="capitalize">{category}</span>
                          <span>K{(amount as number).toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-between py-4 border-t-2 font-bold text-lg">
                    <span>Net Profit / Loss</span>
                    <span className={(totalRevenue - totalExpenses) >= 0 ? 'text-emerald-600' : 'text-red-600'}>
                      K{(totalRevenue - totalExpenses).toLocaleString()}
                    </span>
                  </div>
                </CardContent>
              </Card>

              <div className="grid md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Statement of Cash Flows (Summary)</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Cash Inflow (Sales)</span>
                      <span className="text-emerald-600">+ K{totalRevenue.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Cash Outflow (Expenses)</span>
                      <span className="text-red-600">- K{totalExpenses.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between font-bold border-t pt-2">
                      <span>Net Cash Position</span>
                      <span>K{(totalRevenue - totalExpenses).toLocaleString()}</span>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Balance Sheet (Summary)</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="font-semibold border-b pb-1 mb-2">Assets</div>
                    <div className="flex justify-between text-sm">
                      <span>Current Assets (Cash)</span>
                      <span>K{(totalRevenue - totalExpenses).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Inventory Value (Est.)</span>
                      <span className="text-muted-foreground">Calculated in Inventory</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="expenses" className="space-y-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Recent Expenses</CardTitle>
                <Button variant="outline" size="sm" onClick={exportExpensesCSV} disabled={loadingExpenses || !expenses?.length}>
                  <Download className="w-4 h-4 mr-2" />
                  Export CSV
                </Button>
              </CardHeader>
              <CardContent>
                {loadingExpenses ? (
                  <div className="flex justify-center p-8"><Loader2 className="animate-spin" /></div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {expenses?.map((expense) => (
                        <TableRow key={expense.id}>
                          <TableCell>{new Date(expense.date).toLocaleDateString()}</TableCell>
                          <TableCell>{expense.description}</TableCell>
                          <TableCell className="capitalize">{expense.category}</TableCell>
                          <TableCell className="text-right font-mono font-semibold">K{Number(expense.amount).toFixed(2)}</TableCell>
                          <TableCell>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              expense.status === 'paid' ? 'bg-emerald-100 text-emerald-700' : 
                              expense.status === 'pending' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-700'
                            }`}>
                              {expense.status}
                            </span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="payments" className="space-y-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Recent Payments</CardTitle>
                <Button variant="outline" size="sm" onClick={exportPaymentsCSV} disabled={loadingPayments || !payments?.length}>
                  <Download className="w-4 h-4 mr-2" />
                  Export CSV
                </Button>
              </CardHeader>
              <CardContent>
                {loadingPayments ? (
                  <div className="flex justify-center p-8"><Loader2 className="animate-spin" /></div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Method</TableHead>
                        <TableHead>Reference/Insurance</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {payments?.map((payment) => (
                        <TableRow key={payment.id}>
                          <TableCell>{new Date(payment.date).toLocaleDateString()}</TableCell>
                          <TableCell className="capitalize">{payment.method.replace('_', ' ')}</TableCell>
                          <TableCell>
                            {payment.method === 'insurance' ? (
                              <span className="text-sm font-medium text-blue-600">
                                Insurance
                              </span>
                            ) : (
                              payment.reference || '-'
                            )}
                          </TableCell>
                          <TableCell className="text-right font-mono font-semibold text-emerald-600">K{Number(payment.amount).toFixed(2)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}