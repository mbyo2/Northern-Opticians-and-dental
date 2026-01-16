import { Layout } from "@/components/Layout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { Account, LedgerEntry } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Plus, Download, RefreshCw } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default function AccountingPage() {
  const { data: accounts, isLoading: loadingAccounts } = useQuery<Account[]>({ queryKey: ["/api/accounts"] });
  const { data: ledger, isLoading: loadingLedger } = useQuery<(LedgerEntry & { account: Account })[]>({ queryKey: ["/api/ledger"] });

  const trialBalance = accounts?.map(acc => {
    const entries = ledger?.filter(e => e.accountId === acc.id) || [];
    const debit = entries.reduce((sum, e) => sum + Number(e.debit), 0);
    const credit = entries.reduce((sum, e) => sum + Number(e.credit), 0);
    return { ...acc, debit, credit, balance: debit - credit };
  });

  return (
    <Layout>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">Accounting</h1>
          <p className="text-slate-500">Financial management and reporting</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline"><Download className="w-4 h-4 mr-2" /> Export</Button>
          <Button><Plus className="w-4 h-4 mr-2" /> New Entry</Button>
        </div>
      </div>

      <Tabs defaultValue="chart">
        <TabsList className="mb-4">
          <TabsTrigger value="chart">Chart of Accounts</TabsTrigger>
          <TabsTrigger value="trial-balance">Trial Balance</TabsTrigger>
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

        <TabsContent value="recon">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle>Bank Reconciliation</CardTitle>
                <Button variant="outline" size="sm"><RefreshCw className="w-4 h-4 mr-2" /> Sync Statement</Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12 text-slate-400">
                <p>Upload a bank statement to begin reconciliation</p>
                <Button className="mt-4" variant="outline">Import CSV</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </Layout>
  );
}
