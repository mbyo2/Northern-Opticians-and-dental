import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";

import NotFound from "@/pages/not-found";
import LandingPage from "@/pages/LandingPage";
import AuthPage from "@/pages/AuthPage";
import DashboardHome from "@/pages/DashboardHome";
import CustomersPage from "@/pages/CustomersPage";
import InvoicesPage from "@/pages/InvoicesPage";
import CatalogPage from "@/pages/CatalogPage";
import AccountingPage from "@/pages/AccountingPage";
import UserManagementPage from "@/pages/UserManagementPage";
import PayrollPage from "@/pages/PayrollPage";
import SettingsPage from "@/pages/SettingsPage";
import PatientProfilePage from "@/pages/PatientProfilePage";
import LocationsPage from "@/pages/LocationsPage";

function ProtectedRoute({ component: Component, ...rest }: { component: React.ComponentType }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Redirect to="/auth" />;
  }

  return <Component />;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={LandingPage} />
      <Route path="/auth" component={AuthPage} />

      {/* Protected Dashboard Routes */}
      <Route path="/dashboard">
        {() => <ProtectedRoute component={DashboardHome} />}
      </Route>
      <Route path="/dashboard/customers">
        {() => <ProtectedRoute component={CustomersPage} />}
      </Route>
      <Route path="/dashboard/invoices">
        {() => <ProtectedRoute component={InvoicesPage} />}
      </Route>
      <Route path="/dashboard/patients/:id">
        {() => <ProtectedRoute component={PatientProfilePage} />}
      </Route>
      <Route path="/dashboard/locations">
        {() => <ProtectedRoute component={LocationsPage} />}
      </Route>
      <Route path="/dashboard/catalog">
        {() => <ProtectedRoute component={CatalogPage} />}
      </Route>
      <Route path="/dashboard/accounting">
        {() => <ProtectedRoute component={AccountingPage} />}
      </Route>
      <Route path="/dashboard/users">
        {() => <ProtectedRoute component={UserManagementPage} />}
      </Route>
      <Route path="/dashboard/payroll">
        {() => <ProtectedRoute component={PayrollPage} />}
      </Route>
      <Route path="/dashboard/settings">
        {() => <ProtectedRoute component={SettingsPage} />}
      </Route>
      <Route path="/dashboard/workshop">
        {() => <ProtectedRoute component={InvoicesPage} />}
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
