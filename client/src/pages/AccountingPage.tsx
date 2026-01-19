import * as React from "react";
import { useState } from "react";
import { Layout } from "@/components/Layout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Account, LedgerEntry, insertLedgerEntrySchema, type Location } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Plus, Download, RefreshCw, Loader2, MapPin } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/use-auth";
import { Label } from "@/components/ui/label";

export default function AccountingPage() {
  const { user } = useAuth();
  const [selectedLocation, setSelectedLocation] = useState<string | undefined>(user?.locationId);
  const isGlobalRole = ['super_admin', 'admin', 'accounting'].includes(user?.role || '');

  const { data: locations } = useQuery<Location[]>({ queryKey: ["/api/locations"] });
  const { data: accounts, isLoading: loadingAccounts } = useQuery<Account[]>({ queryKey: ["/api/accounts"] });
  const { data: ledger, isLoading: loadingLedger } = useQuery<(LedgerEntry & { account: Account })[]>({
    queryKey: ["/api/ledger", { locationId: selectedLocation }],
    queryFn: async () => {
      const url = selectedLocation
        ? `/api/ledger?locationId=${selectedLocation}`
        : "/api/ledger";
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch ledger");
      return res.json();
    }
  });
  const [isEntryDialogOpen, setIsEntryDialogOpen] = useState(false);

  const trialBalance = accounts?.map(acc => {
    const entries = ledger?.filter(e => e.accountId === acc.id) || [];
    const debit = entries.reduce((sum, e) => sum + Number(e.debit), 0);
    const credit = entries.reduce((sum, e) => sum + Number(e.credit), 0);
    return { ...acc, debit, credit, balance: debit - credit };
  });

  const revenue = trialBalance?.filter(acc => acc.type === 'revenue') || [];
  const expenses = trialBalance?.filter(acc => acc.type === 'expense') || [];
  const assets = trialBalance?.filter(acc => acc.type === 'asset') || [];
  const liabilities = trialBalance?.filter(acc => acc.type === 'liability') || [];
  const equity = trialBalance?.filter(acc => acc.type === 'equity') || [];

  const totalRevenue = revenue.reduce((sum, acc) => sum + acc.credit - acc.debit, 0);
  const totalExpenses = expenses.reduce((sum, acc) => sum + acc.debit - acc.credit, 0);
  const netIncome = totalRevenue - totalExpenses;

  return (
    <Layout>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">Accounting</h1>
          <p className="text-slate-500">Financial management and reporting</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline"><Download className="w-4 h-4 mr-2" /> Export</Button>
          <ManualEntryDialog open={isEntryDialogOpen} onOpenChange={setIsEntryDialogOpen} accounts={accounts || []} />
        </div>
      </div>

      {isGlobalRole && (
        <Card className="mb-6 border-blue-100 bg-blue-50/30">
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

      <Tabs defaultValue="chart">
        <TabsList className="mb-4">
          <TabsTrigger value="chart">Chart of Accounts</TabsTrigger>
          <TabsTrigger value="trial-balance">Trial Balance</TabsTrigger>
          <TabsTrigger value="pl">Profit & Loss</TabsTrigger>
          <TabsTrigger value="balance-sheet">Balance Sheet</TabsTrigger>
          <TabsTrigger value="recon">Bank Reconciliation</TabsTrigger>
        </TabsList>

        <TabsContent value="chart">
          <Card>
            <CardHeader>
              <CardTitle>Chart of Accounts</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Code</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {accounts?.map(acc => (
                    <TableRow key={acc.id}>
                      <TableCell className="font-mono">{acc.code}</TableCell>
                      <TableCell>{acc.name}</TableCell>
                      <TableCell className="capitalize">{acc.type}</TableCell>
                      <TableCell>{acc.isActive ? "Active" : "Inactive"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="trial-balance">
          <Card>
            <CardHeader>
              <CardTitle>Trial Balance</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Account</TableHead>
                    <TableHead className="text-right">Debit</TableHead>
                    <TableHead className="text-right">Credit</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {trialBalance?.map(row => (
                    <TableRow key={row.id}>
                      <TableCell>{row.code} - {row.name}</TableCell>
                      <TableCell className="text-right">K{row.debit.toFixed(2)}</TableCell>
                      <TableCell className="text-right">K{row.credit.toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="font-bold">
                    <TableCell>Totals</TableCell>
                    <TableCell className="text-right">
                      K{trialBalance?.reduce((s, r) => s + r.debit, 0).toFixed(2)}
                    </TableCell>
                    <TableCell className="text-right">
                      K{trialBalance?.reduce((s, r) => s + r.credit, 0).toFixed(2)}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="pl">
          <Card>
            <CardHeader><CardTitle>Profit & Loss Statement</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div>
                  <h3 className="text-sm font-semibold uppercase text-slate-500 mb-2">Revenue</h3>
                  {revenue.map(acc => (
                    <div key={acc.id} className="flex justify-between py-2 border-b border-slate-50">
                      <span>{acc.name}</span>
                      <span className="font-mono">K{(acc.credit - acc.debit).toFixed(2)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between py-2 font-bold bg-slate-50 px-2 mt-2">
                    <span>Total Revenue</span>
                    <span className="font-mono">K{totalRevenue.toFixed(2)}</span>
                  </div>
                </div>
                <div>
                  <h3 className="text-sm font-semibold uppercase text-slate-500 mb-2">Expenses</h3>
                  {expenses.map(acc => (
                    <div key={acc.id} className="flex justify-between py-2 border-b border-slate-50">
                      <span>{acc.name}</span>
                      <span className="font-mono">K{(acc.debit - acc.credit).toFixed(2)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between py-2 font-bold bg-slate-50 px-2 mt-2">
                    <span>Total Expenses</span>
                    <span className="font-mono">K{totalExpenses.toFixed(2)}</span>
                  </div>
                </div>
                <div className="flex justify-between py-4 text-xl font-bold border-t-2 border-slate-200">
                  <span>Net Income</span>
                  <span className={netIncome >= 0 ? "text-emerald-600" : "text-red-600"}>
                    K{netIncome.toFixed(2)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="balance-sheet">
          <Card>
            <CardHeader><CardTitle>Balance Sheet</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div>
                  <h3 className="text-sm font-semibold uppercase text-slate-500 mb-2">Assets</h3>
                  {assets.map(acc => (
                    <div key={acc.id} className="flex justify-between py-2 border-b border-slate-50">
                      <span>{acc.name}</span>
                      <span className="font-mono">K{(acc.debit - acc.credit).toFixed(2)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between py-2 font-bold bg-slate-50 px-2 mt-2">
                    <span>Total Assets</span>
                    <span className="font-mono">K{assets.reduce((s, a) => s + (a.debit - a.credit), 0).toFixed(2)}</span>
                  </div>
                </div>
                <div>
                  <h3 className="text-sm font-semibold uppercase text-slate-500 mb-2">Liabilities & Equity</h3>
                  {liabilities.map(acc => (
                    <div key={acc.id} className="flex justify-between py-2 border-b border-slate-50">
                      <span>{acc.name}</span>
                      <span className="font-mono">K{(acc.credit - acc.debit).toFixed(2)}</span>
                    </div>
                  ))}
                  {equity.map(acc => (
                    <div key={acc.id} className="flex justify-between py-2 border-b border-slate-50">
                      <span>{acc.name}</span>
                      <span className="font-mono">K{(acc.credit - acc.debit).toFixed(2)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between py-2 border-b border-slate-50 italic">
                    <span>Current Year Earnings (Net Income)</span>
                    <span className="font-mono">K{netIncome.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between py-2 font-bold bg-slate-50 px-2 mt-2">
                    <span>Total Liabilities & Equity</span>
                    <span className="font-mono">
                      K{(liabilities.reduce((s, a) => s + (a.credit - a.debit), 0) +
                        equity.reduce((s, a) => s + (a.credit - a.debit), 0) +
                        netIncome).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="recon">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle>Bank Reconciliation</CardTitle>
                <div className="flex gap-2">
                  <Input type="file" accept=".csv" className="hidden" id="bank-csv" onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
                    const file = event.target.files?.[0];
                    if (file) handleCsvImport(file);
                  }} />
                  <Button variant="outline" size="sm" onClick={() => document.getElementById('bank-csv')?.click()}>
                    <RefreshCw className="w-4 h-4 mr-2" /> Import CSV
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <BankReconView ledger={ledger || []} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </Layout>
  );
}

const handleCsvImport = (file: File) => {
  alert("CSV Import functionality ready. In a production environment, this would parse the CSV and send to /api/bank-statements/import");
};

function BankReconView({ ledger }: { ledger: (LedgerEntry & { account: Account })[] }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="border rounded-lg p-4 bg-slate-50">
          <h3 className="text-sm font-semibold mb-2">Unreconciled Bank Lines</h3>
          <p className="text-xs text-slate-500">Import a CSV to see bank transactions</p>
        </div>
        <div className="border rounded-lg p-4 bg-slate-50">
          <h3 className="text-sm font-semibold mb-2">Suggested Ledger Matches</h3>
          <p className="text-xs text-slate-500">Matches will appear here based on amount and date</p>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Description</TableHead>
            <TableHead className="text-right">Amount</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {ledger.filter(e => e.referenceType === 'payment').slice(0, 5).map(entry => (
            <TableRow key={entry.id}>
              <TableCell>{new Date(entry.date).toLocaleDateString()}</TableCell>
              <TableCell>{entry.description}</TableCell>
              <TableCell className="text-right font-mono">K{Math.max(Number(entry.debit), Number(entry.credit)).toFixed(2)}</TableCell>
              <TableCell>
                <span className="inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold border-slate-200 text-slate-500">
                  Unreconciled
                </span>
              </TableCell>
              <TableCell><Button size="sm" variant="ghost">Match</Button></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function ManualEntryDialog({ open, onOpenChange, accounts }: { open: boolean, onOpenChange: (o: boolean) => void, accounts: Account[] }) {
  const { toast } = useToast();
  const form = useForm({
    resolver: zodResolver(insertLedgerEntrySchema),
    defaultValues: {
      accountId: 0,
      description: "",
      debit: "0",
      credit: "0",
      referenceType: "manual"
    }
  });

  const mutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/ledger", data);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Entry Recorded", description: "Manual ledger entry has been saved." });
      queryClient.invalidateQueries({ queryKey: ["/api/ledger"] });
      onOpenChange(false);
      form.reset();
    },
    onError: () => {
      toast({ variant: "destructive", title: "Error", description: "Failed to save entry." });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button><Plus className="w-4 h-4 mr-2" /> New Entry</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>New Manual Ledger Entry</DialogTitle></DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit((data) => mutation.mutate(data))} className="space-y-4">
            <FormField
              control={form.control}
              name="accountId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Account</FormLabel>
                  <Select onValueChange={(v) => field.onChange(Number(v))} defaultValue={field.value.toString()}>
                    <FormControl>
                      <SelectTrigger><SelectValue placeholder="Select account" /></SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {accounts.map(acc => (
                        <SelectItem key={acc.id} value={acc.id.toString()}>{acc.code} - {acc.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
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
                name="debit"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Debit (K)</FormLabel>
                    <FormControl><Input type="number" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="credit"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Credit (K)</FormLabel>
                    <FormControl><Input type="number" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <Button type="submit" className="w-full" disabled={mutation.isPending}>
              {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Save Entry
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
