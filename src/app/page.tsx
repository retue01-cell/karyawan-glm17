"use client";

import { useEffect, useState } from "react";
import { useAuthStore } from "@/store/auth";
import { LoginScreen } from "@/components/portal/login-screen";
import { AppShell } from "@/components/portal/app-shell";
import type { ViewKey } from "@/components/portal/nav-config";
import { DashboardView } from "@/components/portal/views/dashboard";
import { AttendanceView } from "@/components/portal/views/attendance";
import { JournalView } from "@/components/portal/views/journal";
import { LeaveView } from "@/components/portal/views/leave";
import { PermissionView } from "@/components/portal/views/permission";
import { EmployeesView } from "@/components/portal/views/employees";
import { ScheduleView } from "@/components/portal/views/schedule";
import { ReportsView } from "@/components/portal/views/reports";
import { SettingsView } from "@/components/portal/views/settings";
import { AccountView } from "@/components/portal/views/account";
import { Card, CardContent } from "@/components/ui/card";
import { SplashScreen } from "@/components/portal/splash-screen";

export default function Page() {
  const { user, hasHydrated } = useAuthStore();
  const [view, setView] = useState<ViewKey>("dashboard");

  // Auto-redirect: if admin somehow lands on attendance view, send to dashboard
  useEffect(() => {
    if (user?.role === "admin" && view === "attendance") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setView("dashboard");
    }
    // "shifts" view tidak lagi dipakai - redirect ke schedule
    if (view === "shifts") {
      setView("schedule");
    }
  }, [user, view]);

  if (!hasHydrated) {
    return (
      <SplashScreen>
        <div className="min-h-screen" />
      </SplashScreen>
    );
  }

  if (!user) {
    return (
      <SplashScreen>
        <LoginScreen />
      </SplashScreen>
    );
  }

  const handleViewChange = (v: ViewKey) => {
    // Admin tidak bisa akses absensi
    if (user.role === "admin" && v === "attendance") return;
    setView(v);
  };

  return (
    <SplashScreen>
      <AppShell activeView={view} onViewChange={handleViewChange}>
        {renderView(view, user.role)}
      </AppShell>
    </SplashScreen>
  );
}

function renderView(view: ViewKey, role: string) {
  switch (view) {
    case "dashboard":
      return <DashboardView />;
    case "attendance":
      // Admin tidak boleh akses absensi - tidak akan tercapai karena di-filter di handleViewChange
      return role === "admin" ? <DashboardView /> : <AttendanceView />;
    case "journal":
      return <JournalView />;
    case "leave":
      return <LeaveView />;
    case "permission":
      return <PermissionView />;
    case "employees":
      return role === "admin" ? <EmployeesView /> : <Forbidden />;
    case "shifts":
      // Shift management dihapus - redirect ke schedule
      return <ScheduleView />;
    case "schedule":
      return <ScheduleView />;
    case "reports":
      return role === "admin" ? <ReportsView /> : <Forbidden />;
    case "settings":
      return role === "admin" ? <SettingsView /> : <Forbidden />;
    case "account":
      return <AccountView />;
    default:
      return <Forbidden />;
  }
}

function Forbidden() {
  return (
    <Card>
      <CardContent className="p-12 text-center">
        <p className="text-lg font-semibold">Akses Ditolak</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Anda tidak memiliki izin untuk mengakses halaman ini.
        </p>
      </CardContent>
    </Card>
  );
}
