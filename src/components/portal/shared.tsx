"use client";

import { type LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  hint?: string;
  tone?: "default" | "primary" | "success" | "warning" | "danger" | "info";
}

const toneClasses: Record<NonNullable<StatCardProps["tone"]>, string> = {
  default: "bg-muted text-foreground",
  primary: "bg-primary/10 text-primary",
  success: "bg-emerald-100 text-emerald-700",
  warning: "bg-amber-100 text-amber-700",
  danger: "bg-rose-100 text-rose-700",
  info: "bg-sky-100 text-sky-700",
};

export function StatCard({ label, value, icon: Icon, hint, tone = "default" }: StatCardProps) {
  return (
    <Card className="overflow-hidden border-border/60">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {label}
            </p>
            <p className="mt-2 text-2xl font-bold tabular-nums truncate">{value}</p>
            {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
          </div>
          <span
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
              toneClasses[tone]
            )}
          >
            <Icon className="h-5 w-5" />
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h2 className="text-xl font-bold tracking-tight sm:text-2xl">{title}</h2>
        {description && (
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 py-12 px-4 text-center">
      <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Icon className="h-6 w-6" />
      </span>
      <p className="text-sm font-medium">{title}</p>
      {description && (
        <p className="mt-1 max-w-sm text-xs text-muted-foreground">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

interface StatusBadgeProps {
  status?: string;
}

const statusMap: Record<string, { label: string; className: string }> = {
  pending: { label: "Menunggu", className: "bg-amber-100 text-amber-800 border-amber-300" },
  approved: { label: "Disetujui", className: "bg-emerald-100 text-emerald-800 border-emerald-300" },
  rejected: { label: "Ditolak", className: "bg-rose-100 text-rose-800 border-rose-300" },
  "on time": { label: "On Time", className: "bg-emerald-100 text-emerald-800 border-emerald-300" },
  terlambat: { label: "Terlambat", className: "bg-rose-100 text-rose-800 border-rose-300" },
  rajin: { label: "Rajin", className: "bg-sky-100 text-sky-800 border-sky-300" },
  "early in": { label: "Early In", className: "bg-violet-100 text-violet-800 border-violet-300" },
  "early out": { label: "Early Out", className: "bg-orange-100 text-orange-800 border-orange-300" },
  "late & early out": {
    label: "Late & Early Out",
    className: "bg-rose-100 text-rose-800 border-rose-300",
  },
  outside: { label: "Outside", className: "bg-slate-200 text-slate-800 border-slate-400" },
  lembur: { label: "Lembur", className: "bg-violet-100 text-violet-800 border-violet-300" },
  waiting: { label: "Menunggu", className: "bg-muted text-muted-foreground border-border" },
  bolos: { label: "Bolos", className: "bg-rose-200 text-rose-900 border-rose-400" },
  alpa: { label: "Alpa", className: "bg-rose-200 text-rose-900 border-rose-400" },
  "tidak hadir": { label: "Tidak Hadir", className: "bg-rose-100 text-rose-800 border-rose-300" },
  active: { label: "Aktif", className: "bg-emerald-100 text-emerald-800 border-emerald-300" },
  "on-leave": { label: "Cuti", className: "bg-pink-100 text-pink-800 border-pink-300" },
  inactive: { label: "Nonaktif", className: "bg-slate-200 text-slate-700 border-slate-400" },
  // Shift labels (untuk konsistensi warna dengan kalender)
  pagi: { label: "Pagi", className: "bg-orange-100 text-orange-800 border-orange-300" },
  siang: { label: "Siang", className: "bg-sky-100 text-sky-800 border-sky-300" },
  malam: { label: "Malam", className: "bg-violet-100 text-violet-800 border-violet-300" },
  libur: { label: "Libur", className: "bg-emerald-100 text-emerald-800 border-emerald-300" },
  // Jenis izin
  sakit: { label: "Sakit", className: "bg-rose-100 text-rose-700 border-rose-200" },
  "dinas luar": { label: "Dinas Luar", className: "bg-yellow-100 text-yellow-800 border-yellow-300" },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  if (!status) return null;
  const key = status.toLowerCase();
  const cfg = statusMap[key] ?? { label: status, className: "bg-muted text-muted-foreground border-border" };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
        cfg.className
      )}
    >
      {cfg.label}
    </span>
  );
}

export function LoadingState({ message = "Memuat data..." }: { message?: string }) {
  return (
    <div className="flex items-center justify-center py-12">
      <div className="flex flex-col items-center gap-3 text-muted-foreground">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        <p className="text-sm">{message}</p>
      </div>
    </div>
  );
}
