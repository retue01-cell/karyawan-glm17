import type { UserRole } from "@/lib/types";
import {
  LayoutDashboard,
  Fingerprint,
  BookOpen,
  Palmtree,
  FileText,
  Users,
  CalendarDays,
  BarChart3,
  Settings as SettingsIcon,
  UserCircle,
  type LucideIcon,
} from "lucide-react";

export type ViewKey =
  | "dashboard"
  | "attendance"
  | "journal"
  | "leave"
  | "permission"
  | "employees"
  | "shifts"
  | "schedule"
  | "reports"
  | "settings"
  | "account";

export interface NavItem {
  key: ViewKey;
  label: string;
  icon: LucideIcon;
  roles: UserRole[];
  description?: string;
}

export const NAV_ITEMS: NavItem[] = [
  {
    key: "dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    roles: ["admin", "karyawan"],
  },
  {
    key: "attendance",
    label: "Absensi",
    icon: Fingerprint,
    roles: ["karyawan"],
    description: "Clock in / clock out",
  },
  {
    key: "journal",
    label: "Jurnal Kerja",
    icon: BookOpen,
    roles: ["admin", "karyawan"],
  },
  {
    key: "leave",
    label: "Cuti",
    icon: Palmtree,
    roles: ["admin", "karyawan"],
  },
  {
    key: "permission",
    label: "Izin / Sakit",
    icon: FileText,
    roles: ["admin", "karyawan"],
  },
  {
    key: "employees",
    label: "Karyawan",
    icon: Users,
    roles: ["admin"],
  },
  {
    key: "schedule",
    label: "Jadwal Shift",
    icon: CalendarDays,
    roles: ["admin", "karyawan"],
  },
  {
    key: "reports",
    label: "Rekap Laporan",
    icon: BarChart3,
    roles: ["admin"],
  },
  {
    key: "settings",
    label: "Pengaturan",
    icon: SettingsIcon,
    roles: ["admin"],
  },
  {
    key: "account",
    label: "Akun Saya",
    icon: UserCircle,
    roles: ["admin", "karyawan"],
  },
];

export function navItemsForRole(role: UserRole): NavItem[] {
  return NAV_ITEMS.filter((item) => item.roles.includes(role));
}
