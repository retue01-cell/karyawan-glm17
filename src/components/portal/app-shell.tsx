"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import {
  Bell,
  ChevronRight,
  LogOut,
  Menu,
  Building2,
  CheckCircle2,
  Clock,
  XCircle,
  Moon,
  Sun,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useAuthStore } from "@/store/auth";
import { navItemsForRole, type ViewKey } from "./nav-config";
import { api } from "@/lib/api";
import { useSettings } from "@/hooks/use-portal";
import { formatLongDate, nowHHMM } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import type { Leave, Permission } from "@/lib/types";

interface AppShellProps {
  activeView: ViewKey;
  onViewChange: (v: ViewKey) => void;
  children: React.ReactNode;
}

interface NotificationEntry {
  id: string;
  type: "leave" | "permission";
  title: string;
  message: string;
  timestamp: string;
  status: string;
  userName?: string;
}

export function AppShell({ activeView, onViewChange, children }: AppShellProps) {
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [clock, setClock] = useState(nowHHMM());
  const { data: settings } = useSettings();

  // Live clock
  useEffect(() => {
    const t = setInterval(() => setClock(nowHHMM()), 30 * 1000);
    return () => clearInterval(t);
  }, []);

  const items = useMemo(
    () => navItemsForRole(user?.role ?? "karyawan"),
    [user?.role]
  );

  const isAdmin = user?.role === "admin";
  const companyName = settings?.company_name || "Portal Karyawan";
  const companyLogo = settings?.company_logo;

  // Notifications: pending leaves & permissions (admin only)
  const { data: allLeaves } = useQuery({
    queryKey: ["portal", "all-leaves"],
    queryFn: api.getAllLeaves,
    enabled: isAdmin,
    refetchInterval: 60 * 1000,
  });
  const { data: allIzin } = useQuery({
    queryKey: ["portal", "all-izin"],
    queryFn: api.getAllIzin,
    enabled: isAdmin,
    refetchInterval: 60 * 1000,
  });

  // For karyawan: own pending/approved notifications
  const { data: myLeaves } = useQuery({
    queryKey: ["portal", "leaves", user?.id],
    queryFn: () => api.getLeaves(user!.id),
    enabled: !isAdmin && !!user?.id,
    refetchInterval: 60 * 1000,
  });
  const { data: myIzin } = useQuery({
    queryKey: ["portal", "izin", user?.id],
    queryFn: () => api.getIzin(user!.id),
    enabled: !isAdmin && !!user?.id,
    refetchInterval: 60 * 1000,
  });

  const notifications: NotificationEntry[] = useMemo(() => {
    if (isAdmin) {
      // Admin: hanya pengajuan yang masih pending (perlu tindakan)
      const leaveNotifs = (allLeaves ?? [])
        .filter((l) => l.status === "pending")
        .map((l: Leave) => ({
          id: `leave-${l.id}`,
          type: "leave" as const,
          title: "Pengajuan Cuti Baru",
          message: `${l.typeLabel || l.type}: ${l.startDate} s/d ${l.endDate}`,
          timestamp: l.appliedAt,
          status: l.status,
        }));
      const izinNotifs = (allIzin ?? [])
        .filter((i) => i.status === "pending")
        .map((i: Permission) => ({
          id: `izin-${i.id}`,
          type: "permission" as const,
          title: "Pengajuan Izin Baru",
          message: `${i.typeLabel || i.type}: ${i.date}`,
          timestamp: i.appliedAt,
          status: i.status,
        }));
      return [...leaveNotifs, ...izinNotifs].sort((a, b) =>
        String(b.timestamp).localeCompare(String(a.timestamp))
      );
    }
    // Karyawan: hanya notifikasi perubahan status (approved/rejected)
    // ID include status supaya notifikasi baru muncul saat status berubah
    const recent = [
      ...(myLeaves ?? [])
        .filter((l) => l.status === "approved" || l.status === "rejected")
        .map((l: Leave) => ({
          id: `leave-${l.id}-${l.status}`,
          type: "leave" as const,
          title: `Cuti ${l.status === "approved" ? "Disetujui" : "Ditolak"}`,
          message: `${l.typeLabel || l.type}: ${l.startDate} s/d ${l.endDate}`,
          timestamp: l.appliedAt,
          status: l.status,
        })),
      ...(myIzin ?? [])
        .filter((i) => i.status === "approved" || i.status === "rejected")
        .map((i: Permission) => ({
          id: `izin-${i.id}-${i.status}`,
          type: "permission" as const,
          title: `Izin ${i.status === "approved" ? "Disetujui" : "Ditolak"}`,
          message: `${i.typeLabel || i.type}: ${i.date}`,
          timestamp: i.appliedAt,
          status: i.status,
        })),
    ];
    return recent.sort((a, b) =>
      String(b.timestamp).localeCompare(String(a.timestamp))
    ).slice(0, 10);
  }, [isAdmin, allLeaves, allIzin, myLeaves, myIzin]);

  // Track notifikasi yang sudah dibaca (disimpan di backend via readNotifs field)
  // Persisten lintas device: data disimpan di sheet Users/Employees
  const [readNotifIds, setReadNotifIds] = useState<string[]>(() => {
    try {
      const stored = user?.readNotifs ? JSON.parse(user.readNotifs) : [];
      return Array.isArray(stored) ? stored : [];
    } catch {
      return [];
    }
  });

  const unreadCount = notifications.filter((n) => !readNotifIds.includes(n.id)).length;

  function handleBellClick() {
    // Tandai semua notifikasi saat ini sebagai sudah dibaca
    const allIds = notifications.map((n) => n.id);
    // Merge dengan readNotifIds yang sudah ada (jaga-jaga ada yang read sebelumnya)
    const merged = Array.from(new Set([...readNotifIds, ...allIds]));
    setReadNotifIds(merged);
    // Simpan ke backend via updateReadNotifs API (persisten lintas device)
    const readNotifsStr = JSON.stringify(merged);
    api.updateReadNotifs(user!.id, readNotifsStr, user!.role).catch(() => {
      // silent fail — tidak critical
    });
    // Update local auth store agar konsisten
    useAuthStore.setState({ user: { ...user!, readNotifs: readNotifsStr } });
  }

  function handleLogout() {
    logout();
    toast.success("Berhasil keluar");
    router.refresh();
  }

  function handleNavClick(key: ViewKey) {
    onViewChange(key);
    setMobileOpen(false);
  }

  const SidebarContent = (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className="flex h-16 items-center gap-2.5 border-b px-5">
        {companyLogo ? (
          <img
            src={companyLogo}
            alt={companyName}
            className="h-9 w-9 rounded-lg object-cover shrink-0 ring-1 ring-border"
          />
        ) : (
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shrink-0">
            <Building2 className="h-5 w-5" />
          </div>
        )}
        <div className="min-w-0">
          <p className="truncate text-sm font-bold leading-tight">{companyName}</p>
          <p className="text-[11px] text-muted-foreground leading-tight">
            {isAdmin ? "Panel Admin" : "Panel Karyawan"}
          </p>
        </div>
      </div>

      {/* Nav */}
      <ScrollArea className="flex-1 px-3 py-4">
        <nav className="space-y-1">
          {items.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.key;
            return (
              <button
                key={item.key}
                onClick={() => handleNavClick(item.key)}
                className={cn(
                  "group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
                  active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                )}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className="flex-1 text-left">{item.label}</span>
                {active && <ChevronRight className="h-4 w-4 opacity-70" />}
              </button>
            );
          })}
        </nav>
      </ScrollArea>

      {/* User footer */}
      <div className="border-t p-3">
        <div className="flex items-center gap-3 rounded-lg px-2 py-2">
          <Avatar className="h-9 w-9 border">
            <AvatarImage src={user?.avatar} alt={user?.name} />
            <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
              {user?.name?.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{user?.name}</p>
            <p className="truncate text-xs text-muted-foreground capitalize">{user?.role}</p>
          </div>
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8 text-muted-foreground hover:text-destructive"
            onClick={handleLogout}
            title="Keluar"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      {/* Top decorative band */}
      <div className="h-1 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 shrink-0" />

      <div className="flex flex-1 overflow-hidden">
        {/* Desktop sidebar */}
        <aside className="hidden md:flex w-64 shrink-0 border-r bg-card">
          {SidebarContent}
        </aside>

        {/* Main column */}
        <div className="flex flex-1 flex-col min-w-0">
          {/* Header */}
          <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-card/80 backdrop-blur-sm px-4 sm:px-6">
            {/* Mobile menu */}
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 p-0">
                <SheetHeader className="sr-only">
                  <SheetTitle>Navigasi</SheetTitle>
                </SheetHeader>
                {SidebarContent}
              </SheetContent>
            </Sheet>

            {/* Page title */}
            <div className="flex-1 min-w-0">
              <h1 className="text-base sm:text-lg font-semibold truncate">
                {items.find((i) => i.key === activeView)?.label ?? "Dashboard"}
              </h1>
              <p className="hidden sm:block text-xs text-muted-foreground">
                {formatLongDate(new Date().toISOString().slice(0, 10))}
              </p>
            </div>

            {/* Clock */}
            <div className="hidden sm:flex items-center gap-2 rounded-lg border bg-background px-3 py-1.5">
              <Clock className="h-3.5 w-3.5 text-primary" />
              <span className="text-sm font-mono font-semibold tabular-nums">{clock}</span>
              <span className="text-[10px] text-muted-foreground">WIB</span>
            </div>

            {/* Dark mode toggle */}
            <ThemeToggle />

            {/* Notifications */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="relative">
                  <Bell className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground animate-pulse">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                <DropdownMenuLabel className="flex items-center justify-between">
                  <span>Notifikasi</span>
                  <div className="flex items-center gap-2">
                    {unreadCount > 0 && (
                      <Badge variant="secondary" className="text-[10px]">{unreadCount} baru</Badge>
                    )}
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        className="inline-flex items-center rounded-md border bg-background px-2 py-0.5 text-[11px] font-medium hover:bg-accent transition-colors"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleBellClick();
                        }}
                      >
                        Tandai Dibaca
                      </button>
                    )}
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <ScrollArea className="max-h-80">
                  {notifications.length === 0 ? (
                    <div className="py-8 text-center text-sm text-muted-foreground">
                      <Bell className="h-8 w-8 mx-auto mb-2 opacity-30" />
                      Tidak ada notifikasi
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <DropdownMenuItem
                        key={n.id}
                        className="flex-col items-start gap-1 py-3 px-3"
                        onClick={() => {
                          // Klik notifikasi: mark as read lalu navigasi
                          handleBellClick();
                          if (isAdmin) {
                            onViewChange(n.type === "leave" ? "leave" : "permission");
                          }
                        }}
                      >
                        <div className="flex w-full items-start gap-2">
                          <span
                            className={cn(
                              "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full",
                              n.status === "approved" && "bg-emerald-100 text-emerald-700",
                              n.status === "rejected" && "bg-rose-100 text-rose-700",
                              n.status === "pending" && "bg-amber-100 text-amber-700"
                            )}
                          >
                            {n.status === "approved" ? (
                              <CheckCircle2 className="h-4 w-4" />
                            ) : n.status === "rejected" ? (
                              <XCircle className="h-4 w-4" />
                            ) : (
                              <Clock className="h-4 w-4" />
                            )}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium leading-tight">{n.title}</p>
                            <p className="text-xs text-muted-foreground leading-snug mt-0.5">
                              {n.message}
                            </p>
                          </div>
                        </div>
                      </DropdownMenuItem>
                    ))
                  )}
                </ScrollArea>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* User dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 rounded-full hover:bg-accent p-0.5 sm:pl-1 sm:pr-2 transition-colors">
                  <Avatar className="h-8 w-8 border">
                    <AvatarImage src={user?.avatar} alt={user?.name} />
                    <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                      {user?.name?.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden sm:block text-sm font-medium max-w-[120px] truncate">
                    {user?.name}
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <div className="flex flex-col">
                    <span className="font-medium">{user?.name}</span>
                    <span className="text-xs font-normal text-muted-foreground">{user?.email}</span>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => onViewChange("account")}>
                  <Building2 className="mr-2 h-4 w-4" /> Akun Saya
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onViewChange("dashboard")}>
                  <Bell className="mr-2 h-4 w-4" /> Dashboard
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:text-destructive">
                  <LogOut className="mr-2 h-4 w-4" /> Keluar
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </header>

          {/* Content */}
          <main className="flex-1 overflow-y-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeView}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="p-4 sm:p-6 animate-fade-in"
              >
                {children}
              </motion.div>
            </AnimatePresence>
          </main>

          {/* Footer */}
          <footer className="border-t bg-card px-6 py-3 text-center text-xs text-muted-foreground shrink-0">
            <p>
              © {new Date().getFullYear()} Portal Karyawan · Dibangun dengan Next.js &amp; Google
              Apps Script
            </p>
          </footer>
        </div>
      </div>

    </div>
  );
}

function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const { user } = useAuthStore();
  const [mounted, setMounted] = useState(false);

  // Theme key per-user: user_theme_<userId> — supaya user 1 (dark) tidak terpengaruh user 2 (light)
  // di device yang sama tanpa clear browser data
  const themeKey = user?.id ? `user_theme_${user.id}` : "user_theme_default";
  const localStorageKey = `theme-user-${user?.id ?? "default"}`;

  // Load theme on mount atau saat user berganti (login/logout di device yang sama)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
    // Hapus global theme key dari next-themes (supaya tidak bentrok)
    localStorage.removeItem("theme");
    // Cek localStorage per-user dulu untuk load cepat
    const localTheme = localStorage.getItem(localStorageKey);
    if (localTheme === "dark" || localTheme === "light") {
      setTheme(localTheme);
    } else {
      // Default light untuk user baru
      setTheme("light");
    }
    // Fetch theme dari backend (per-user key, persisten lintas device)
    if (user?.id) {
      api.getSettings().then((settings) => {
        const savedTheme = settings?.[themeKey];
        if (savedTheme === "dark" || savedTheme === "light") {
          setTheme(savedTheme);
          localStorage.setItem(localStorageKey, savedTheme);
        }
      }).catch(() => {});
    }
  }, [user?.id]);

  function handleToggle() {
    const newTheme = theme === "dark" ? "light" : "dark";
    setTheme(newTheme);
    // Simpan ke localStorage per-user (bukan global)
    localStorage.setItem(localStorageKey, newTheme);
    // Hapus global theme key dari next-themes
    localStorage.removeItem("theme");
    // Simpan ke backend per-user (key = user_theme_<userId>)
    if (user?.id) {
      api.saveSetting(themeKey, newTheme).catch(() => {});
    }
  }

  if (!mounted) {
    return (
      <Button variant="ghost" size="icon" className="h-9 w-9">
        <Sun className="h-5 w-5" />
      </Button>
    );
  }

  const isDark = theme === "dark";

  return (
    <Button
      variant="ghost"
      size="icon"
      className="h-9 w-9"
      onClick={handleToggle}
      title={isDark ? "Ganti ke mode terang" : "Ganti ke mode gelap"}
    >
      {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </Button>
  );
}
