import { DashboardLayout } from "@/components/Layout";
import { useAuth } from "@/hooks/use-auth";
import { useInvoices } from "@/hooks/use-invoices";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  DollarSign, 
  Users, 
  ShoppingCart, 
  Activity,
  ArrowUpRight,
  Receipt
} from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";

export default function DashboardHome() {
  const { user } = useAuth();
  const { data: invoices, isLoading } = useInvoices();

  // Simple Analytics Calculation
  const totalRevenue = invoices?.reduce((sum, inv) => sum + Number(inv.totalAmount), 0) || 0;
  const pendingInvoices = invoices?.filter(inv => inv.status === 'pending_workshop').length || 0;
  const completedInvoices = invoices?.filter(inv => inv.status === 'completed').length || 0;

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-500">Welcome back, {user?.name}. Here's what's happening today.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="card-hover">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">${totalRevenue.toLocaleString()}</div>
            <p className="text-xs text-emerald-600 flex items-center mt-1">
              <ArrowUpRight className="w-3 h-3 mr-1" />
              +20.1% from last month
            </p>
          </CardContent>
        </Card>

        <Card className="card-hover">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">Pending Jobs</CardTitle>
            <Activity className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{pendingInvoices}</div>
            <p className="text-xs text-slate-500 mt-1">In Workshop queue</p>
          </CardContent>
        </Card>

        <Card className="card-hover">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">Completed Jobs</CardTitle>
            <ShoppingCart className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{completedInvoices}</div>
            <p className="text-xs text-slate-500 mt-1">Ready for pickup</p>
          </CardContent>
        </Card>

        <Card className="card-hover">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">Active Patients</CardTitle>
            <Users className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">243</div>
            <p className="text-xs text-slate-500 mt-1">Across all branches</p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="col-span-1 shadow-sm border-slate-200">
          <CardHeader>
            <CardTitle>Recent Invoices</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {isLoading ? (
                <div className="text-center py-4 text-slate-500">Loading...</div>
              ) : invoices?.slice(0, 5).map((inv) => (
                <div key={inv.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-100 hover:bg-slate-100 transition-colors">
                  <div className="flex flex-col">
                    <span className="font-medium text-slate-900">
                      {inv.customer?.firstName} {inv.customer?.lastName}
                    </span>
                    <span className="text-xs text-slate-500">{inv.invoiceNumber}</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <StatusBadge status={inv.status} />
                    <span className="font-semibold text-slate-900 w-20 text-right">
                      ${Number(inv.totalAmount).toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
              {invoices?.length === 0 && (
                <div className="text-center py-8 text-slate-400">No recent activity</div>
              )}
            </div>
          </CardContent>
        </Card>
        
        {/* Placeholder for Chart */}
        <Card className="col-span-1 shadow-sm border-slate-200">
          <CardHeader>
            <CardTitle>Revenue Overview</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px] flex items-center justify-center bg-slate-50 rounded-lg m-6 border border-dashed border-slate-200">
            <p className="text-slate-400">Revenue Chart Visualization</p>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
