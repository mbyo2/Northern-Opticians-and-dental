import { useAuth } from "@/hooks/use-auth";
import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  Users,
  Package,
  FileText,
  Settings,
  LogOut,
  Menu,
  X,
  Receipt,
  MapPin
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { user, logout } = useAuth();
  const [location] = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Simple role-based link visibility
  const links = [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard, roles: ["super_admin", "admin", "front_desk", "sales", "workshop", "accounting"] },
    { href: "/dashboard/accounting", label: "Accounting", icon: Receipt, roles: ["super_admin", "admin", "accounting"] },
    { href: "/dashboard/customers", label: "Patients & Customers", icon: Users, roles: ["super_admin", "admin", "front_desk", "sales"] },
    { href: "/dashboard/invoices", label: "Invoices & Sales", icon: FileText, roles: ["super_admin", "admin", "front_desk", "sales", "accounting"] },
    { href: "/dashboard/users", label: "User Management", icon: Users, roles: ["super_admin", "admin"] },
    { href: "/dashboard/payroll", label: "Payroll", icon: Receipt, roles: ["super_admin", "admin", "accounting"] },
    { href: "/dashboard/workshop", label: "Workshop Jobs", icon: Settings, roles: ["super_admin", "admin", "workshop"] },
    { href: "/dashboard/catalog", label: "Product Catalog", icon: Package, roles: ["super_admin", "admin", "sales"] },
    { href: "/dashboard/locations", label: "Clinic Locations", icon: MapPin, roles: ["super_admin", "admin"] },
    { href: "/dashboard/settings", label: "Settings", icon: Settings, roles: ["super_admin", "admin", "front_desk", "sales", "workshop", "accounting"] },
  ];

  const filteredLinks = links.filter(link =>
    !user?.role || link.roles.includes(user.role)
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar - Desktop */}
      <aside className="hidden md:flex flex-col w-64 bg-white border-r border-slate-200 fixed h-full z-10">
        <div className="p-6 border-b border-slate-100">
          <div className="flex items-center gap-2 text-primary font-bold text-xl tracking-tight">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center text-white">
              N
            </div>
            <span>Northern</span>
          </div>
          <p className="text-xs text-slate-500 mt-1 ml-10 font-medium">Opticians & Dental Services</p>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {filteredLinks.map((link) => {
            const Icon = link.icon;
            const isActive = location === link.href;
            return (
              <Link key={link.href} href={link.href} className={`
                flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group
                ${isActive
                  ? "bg-primary/5 text-primary font-semibold shadow-sm border border-primary/10"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}
              `}>
                <Icon className={`w-5 h-5 ${isActive ? "text-primary" : "text-slate-400 group-hover:text-slate-600"}`} />
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100">
          <div className="flex items-center gap-3 px-4 py-3 mb-2">
            <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-sm font-semibold text-slate-700">
              {user?.username?.substring(0, 2).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-900 truncate">{user?.name}</p>
              <p className="text-xs text-slate-500 truncate capitalize">{user?.role?.replace('_', ' ')}</p>
            </div>
          </div>
          <Button
            variant="ghost"
            className="w-full justify-start text-red-500 hover:text-red-600 hover:bg-red-50"
            onClick={() => logout()}
          >
            <LogOut className="w-4 h-4 mr-2" />
            Sign Out
          </Button>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 bg-white border-b border-slate-200 z-20 px-4 py-3 flex items-center justify-between">
        <span className="font-bold text-lg text-slate-800">Northern Opticians & Dental Services</span>
        <Button variant="ghost" size="icon" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
          {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </Button>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="md:hidden fixed top-16 left-0 right-0 bg-white border-b border-slate-200 z-10 shadow-xl p-4"
          >
            <nav className="space-y-2">
              {filteredLinks.map((link) => (
                <Link key={link.href} href={link.href} onClick={() => setIsMobileMenuOpen(false)} className={`
                  flex items-center gap-3 px-4 py-3 rounded-lg
                  ${location === link.href ? "bg-primary/10 text-primary font-semibold" : "text-slate-600"}
                `}>
                  <link.icon className="w-5 h-5" />
                  {link.label}
                </Link>
              ))}
              <Button
                variant="destructive"
                className="w-full mt-4"
                onClick={() => logout()}
              >
                Sign Out
              </Button>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 md:ml-64 p-4 md:p-8 pt-20 md:pt-8 min-h-screen">
        <div className="max-w-7xl mx-auto space-y-8 fade-in">
          {children}
        </div>
      </main>
    </div>
  );
}
