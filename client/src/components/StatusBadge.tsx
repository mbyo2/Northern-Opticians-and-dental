import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const styles: Record<string, string> = {
    draft: "bg-slate-100 text-slate-600 border-slate-200",
    pending_sales: "bg-blue-50 text-blue-700 border-blue-200",
    pending_workshop: "bg-purple-50 text-purple-700 border-purple-200",
    completed: "bg-green-50 text-green-700 border-green-200",
    paid: "bg-emerald-100 text-emerald-800 border-emerald-200",
  };

  const labels: Record<string, string> = {
    draft: "Draft",
    pending_sales: "Sales Review",
    pending_workshop: "In Workshop",
    completed: "Completed",
    paid: "Paid",
  };

  return (
    <span className={cn(
      "px-2.5 py-0.5 rounded-full text-xs font-medium border",
      styles[status] || "bg-gray-100 text-gray-800",
      className
    )}>
      {labels[status] || status}
    </span>
  );
}
