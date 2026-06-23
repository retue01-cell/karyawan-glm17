"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Fingerprint,
  Palmtree,
  Users,
  Clock,
  CalendarCheck,
  TrendingUp,
  Activity,
  AlertTriangle,
  Trophy,
  UserX,
} from "lucide-react";
import { useAuthStore } from "@/store/auth";
import { api } from "@/lib/api";
import { useSettings } from "@/hooks/use-portal";
import { formatLongDate, formatShortDate, todayYMD, countBolosDays } from "@/lib/format";
import { StatCard, PageHeader, StatusBadge, LoadingState, EmptyState } from "../shared";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { Attendance, Employee } from "@/lib/types";

export function DashboardView() {
  const { user } = useAuthStore();
  const isAdmin = user?.role === "admin";
  const { data: settings } = useSettings();

  // Common queries
  const today = todayYMD();

  const { data: todayAtt, isLoading: attLoading } = useQuery({
    queryKey: ["portal", "today-attendance", user?.id, today],
    queryFn: () => api.getTodayAttendance(user!.id, today),
    enabled: !!user?.id,
  });

  const { data: myAttendance } = useQuery({
    queryKey: ["portal", "attendance", user?.id],
    queryFn: () => api.getAttendance(user!.id),
    enabled: !!user?.id && !isAdmin,
  });

  const { data: myJournals } = useQuery({
    queryKey: ["portal", "journals", user?.id],
    queryFn: () => api.getJournals(user!.id),
    enabled: !!user?.id && !isAdmin,
  });

  const { data: myLeaves } = useQuery({
    queryKey: ["portal", "leaves", user?.id],
    queryFn: () => api.getLeaves(user!.id),
    enabled: !!user?.id && !isAdmin,
  });

  // Admin queries
  const { data: employees } = useQuery({
    queryKey: ["portal", "employees"],
    queryFn: api.getEmployees,
    enabled: isAdmin,
  });
  const { data: allAttendance } = useQuery({
    queryKey: ["portal", "all-attendance"],
    queryFn: api.getAllAttendance,
    enabled: isAdmin,
  });
  const { data: allLeaves } = useQuery({
    queryKey: ["portal", "all-leaves"],
    queryFn: api.getAllLeaves,
    enabled: isAdmin,
  });
  const { data: allIzin } = useQuery({
    queryKey: ["portal", "all-izin"],
    queryFn: api.getAllIzin,
    enabled: isAdmin,
  });

  const stats = useMemo(() => {
    if (!isAdmin) {
      const attList = myAttendance ?? [];
      const todayList = attList.filter((a) => a.date === today);
      const onTime = attList.filter((a) => a.status?.toLowerCase() === "on time").length;
      const late = attList.filter((a) => a.status?.toLowerCase() === "terlambat").length;
      const pendingLeaves = (myLeaves ?? []).filter((l) => l.status === "pending").length;
      return {
        todayStatus: todayAtt?.status ?? "-",
        clockIn: todayAtt?.clockIn || "-",
        clockOut: todayAtt?.clockOut || "-",
        totalAttendance: attList.length,
        onTime,
        late,
        pendingLeaves,
        journals: (myJournals ?? []).length,
      };
    }
    // admin
    const empList = employees ?? [];
    const activeEmp = empList.filter((e) => e.status === "active").length;
    const onLeave = empList.filter((e) => e.status === "on-leave").length;
    const todayAttList = (allAttendance ?? []).filter((a: Attendance) => a.date === today);
    const presentToday = todayAttList.filter(
      (a: Attendance) => a.clockIn && a.clockIn !== ""
    ).length;
    const pendingLeaves = (allLeaves ?? []).filter((l) => l.status === "pending").length;
    const pendingIzin = (allIzin ?? []).filter((i) => i.status === "pending").length;

    // Hitung total bolos: karyawan yang tidak clock in hari ini (hari kerja)
    // dan sudah bergabung sebelum hari ini
    let workingDays: Record<string, boolean> | undefined;
    try {
      if (settings?.working_days) {
        workingDays = JSON.parse(settings.working_days);
      }
    } catch {
      // ignore parse error
    }
    const bolosToday = empList.filter((e) => {
      if (!e.joinDate || e.status !== "active") return false;
      // Cek apakah hari ini hari kerja
      const todayDate = new Date(today + "T00:00:00");
      const dayKeyMap = ["minggu", "senin", "selasa", "rabu", "kamis", "jumat", "sabtu"];
      const dow = todayDate.getDay();
      const dayKey = dayKeyMap[dow];
      const wd = workingDays || { senin: true, selasa: true, rabu: true, kamis: true, jumat: true, sabtu: false, minggu: false };
      const isWorkingDay = wd[dayKey] !== false;
      if (!isWorkingDay) return false;
      // Cek apakah karyawan sudah clock in hari ini
      const hasAttToday = todayAttList.some(
        (a: Attendance) => String(a.userId) === String(e.id) && a.clockIn
      );
      return !hasAttToday;
    }).length;

    return {
      totalEmployees: empList.length,
      activeEmp,
      onLeave,
      presentToday,
      pendingLeaves,
      pendingIzin,
      todayAttCount: todayAttList.length,
      bolosToday,
    };
  }, [isAdmin, myAttendance, myLeaves, myJournals, todayAtt, employees, allAttendance, allLeaves, allIzin, today, settings]);

  // Top 5 most diligent employees (admin) - based on real attendance data
  const topDiligent = useMemo(() => {
    if (!isAdmin || !employees || !allAttendance) return [];
    const empMap = new Map<string, Employee>();
    employees.forEach((e) => empMap.set(String(e.id), e));

    // Count "good" attendance statuses per employee (on time, rajin, early in, lembur)
    const scoreMap = new Map<string, { count: number; onTime: number; late: number; total: number }>();
    allAttendance.forEach((a: Attendance) => {
      const key = String(a.userId);
      if (!scoreMap.has(key)) scoreMap.set(key, { count: 0, onTime: 0, late: 0, total: 0 });
      const s = scoreMap.get(key)!;
      s.total += 1;
      const st = (a.status || "").toLowerCase();
      if (st === "on time" || st === "rajin" || st === "early in" || st === "lembur") {
        s.count += 1;
        if (st === "on time") s.onTime += 1;
      }
      if (st === "terlambat" || st === "late & early out") s.late += 1;
    });

    return Array.from(scoreMap.entries())
      .map(([userId, s]) => {
        const emp = empMap.get(userId);
        const rate = s.total > 0 ? Math.round((s.count / s.total) * 100) : 0;
        return {
          emp,
          score: s.count,
          onTime: s.onTime,
          late: s.late,
          total: s.total,
          rate,
        };
      })
      .filter((item) => item.emp && item.total >= 1)
      .sort((a, b) => b.score - a.score || b.rate - a.rate)
      .slice(0, 5);
  }, [isAdmin, employees, allAttendance]);

  const companyName = settings?.company_name || "Portal Karyawan";

  if (attLoading && !todayAtt) {
    return <LoadingState />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Halo, ${user?.name?.split(" ")[0]} 👋`}
        description={formatLongDate(today)}
      />

      {/* Hero greeting card */}
      <Card className="border-primary/20 bg-gradient-to-br from-primary/5 via-card to-card overflow-hidden">
        <CardContent className="p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">{companyName}</p>
              <h3 className="text-lg font-semibold">
                {isAdmin ? "Ringkasan Operasional Hari Ini" : "Status Kehadiran Hari Ini"}
              </h3>
              <p className="text-sm text-muted-foreground">
                {isAdmin
                  ? "Pantau kinerja karyawan melalui ringkasan di bawah ini."
                  : todayAtt?.isBlocked
                    ? `Anda sedang ${todayAtt?.shift || "tidak tersedia"} hari ini.`
                    : todayAtt?.clockIn
                      ? `Anda sudah clock in pukul ${todayAtt.clockIn}. ${
                          todayAtt.clockOut ? `Clock out: ${todayAtt.clockOut}` : "Belum clock out."
                        }`
                      : "Anda belum melakukan absensi hari ini."}
              </p>
            </div>
            {/* Shift & Status box hanya untuk karyawan, bukan admin */}
            {!isAdmin && (
              <div className="flex items-center gap-3 rounded-xl bg-background/60 p-4 ring-1 ring-border/60 shrink-0">
                <div className="text-center">
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Shift</p>
                  <p className="text-sm font-bold">{todayAtt?.shift || "-"}</p>
                </div>
                <div className="h-10 w-px bg-border" />
                <div className="text-center">
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Status</p>
                  <div className="mt-0.5">
                    {todayAtt?.isBlocked || todayAtt?.status ? (
                      <StatusBadge status={todayAtt?.status} />
                    ) : (
                      <span className="text-sm font-bold">-</span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Stat cards */}
      {isAdmin ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard
            label="Total Karyawan"
            value={stats.totalEmployees ?? 0}
            icon={Users}
            hint={`${stats.activeEmp ?? 0} aktif · ${stats.onLeave ?? 0} cuti`}
            tone="primary"
          />
          <StatCard
            label="Hadir Hari Ini"
            value={stats.presentToday ?? 0}
            icon={CalendarCheck}
            hint={`dari ${stats.totalEmployees ?? 0} karyawan`}
            tone="success"
          />
          <StatCard
            label="Bolos Hari Ini"
            value={stats.bolosToday ?? 0}
            icon={UserX}
            hint="Tidak clock in (hari kerja)"
            tone="danger"
          />
          <StatCard
            label="Cuti Menunggu"
            value={stats.pendingLeaves ?? 0}
            icon={Palmtree}
            hint="Perlu persetujuan"
            tone="warning"
          />
          <StatCard
            label="Izin Menunggu"
            value={stats.pendingIzin ?? 0}
            icon={Activity}
            hint="Perlu persetujuan"
            tone="info"
          />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Clock In"
            value={stats.clockIn}
            icon={Clock}
            hint={todayAtt?.shift ? `Shift ${todayAtt.shift}` : undefined}
            tone="primary"
          />
          <StatCard
            label="Clock Out"
            value={stats.clockOut}
            icon={Fingerprint}
            tone={todayAtt?.clockOut ? "success" : "default"}
          />
          <StatCard
            label="Total Absensi"
            value={stats.totalAttendance ?? 0}
            icon={CalendarCheck}
            hint={`${stats.onTime} on time · ${stats.late} terlambat`}
            tone="info"
          />
          <StatCard
            label="Cuti Pending"
            value={stats.pendingLeaves ?? 0}
            icon={Palmtree}
            hint={`${stats.journals} jurnal dibuat`}
            tone="warning"
          />
        </div>
      )}

      {/* Admin layout: 2 kolom seimbang — Top 5 (kiri) + Absensi Hari Ini (kanan) */}
      {isAdmin ? (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Top 5 Diligent Employees */}
          <Card className="border-amber-200/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Trophy className="h-4 w-4 text-amber-500" />
                Top 5 Karyawan Paling Rajin
              </CardTitle>
              <CardDescription>
                Berdasarkan jumlah absensi tepat waktu &amp; rajin dari data real
              </CardDescription>
            </CardHeader>
            <CardContent>
              {topDiligent.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  <Trophy className="h-8 w-8 mx-auto mb-2 opacity-30" />
                  Belum ada data absensi untuk dihitung.
                </div>
              ) : (
                <div className="space-y-2">
                  {topDiligent.map((item, idx) => {
                    const rankColors = [
                      "bg-amber-100 text-amber-700 border-amber-300",
                      "bg-slate-100 text-slate-600 border-slate-300",
                      "bg-orange-100 text-orange-700 border-orange-300",
                      "bg-muted text-muted-foreground border-border",
                      "bg-muted text-muted-foreground border-border",
                    ];
                    return (
                      <div
                        key={item.emp!.id}
                        className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2.5"
                      >
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold ${rankColors[idx]}`}
                        >
                          {idx + 1}
                        </span>
                        <Avatar className="h-9 w-9 border shrink-0">
                          <AvatarImage src={item.emp!.avatar} alt={item.emp!.name} />
                          <AvatarFallback className="text-xs bg-primary/10 text-primary">
                            {item.emp!.name?.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{item.emp!.name}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {item.emp!.department} · {item.emp!.position}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-bold tabular-nums">{item.score}</p>
                          <p className="text-[10px] text-muted-foreground">absensi baik</p>
                        </div>
                        <div className="hidden sm:flex flex-col items-end shrink-0 w-16">
                          <div className="flex items-center gap-1 text-xs">
                            <span className="text-emerald-600 font-medium">{item.onTime}</span>
                            <span className="text-muted-foreground">/</span>
                            <span className="text-rose-600 font-medium">{item.late}</span>
                          </div>
                          <p className="text-[10px] text-muted-foreground">tepat / telat</p>
                        </div>
                        <div className="hidden md:flex items-center gap-1.5 shrink-0">
                          <div className="h-2 w-16 rounded-full bg-muted overflow-hidden">
                            <div
                              className="h-full bg-primary rounded-full transition-all"
                              style={{ width: `${item.rate}%` }}
                            />
                          </div>
                          <span className="text-xs font-bold tabular-nums w-9 text-right">{item.rate}%</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Absensi Hari Ini (admin) */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">
                Absensi Hari Ini
              </CardTitle>
              <CardDescription>
                Karyawan yang sudah absen hari ini
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AttendanceList
                items={
                  ((allAttendance ?? [])
                      .filter((a: Attendance) => a.date === today)
                      .slice(0, 8) as Attendance[])
                }
                employees={employees}
                isAdmin={true}
                loading={!allAttendance}
              />
            </CardContent>
          </Card>

          {/* Perlu Tindakan (admin) — full width di bawah */}
          <Card className="lg:col-span-2">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                Perlu Tindakan &amp; Statistik Cepat
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {/* Pending approvals */}
                <div className="rounded-xl border bg-amber-50/50 dark:bg-amber-950/20 p-4 flex flex-col gap-1">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">Pengajuan Cuti</p>
                  <p className="text-2xl font-bold tabular-nums text-amber-600">{stats.pendingLeaves ?? 0}</p>
                  <p className="text-[10px] text-muted-foreground">menunggu persetujuan</p>
                </div>
                <div className="rounded-xl border bg-sky-50/50 dark:bg-sky-950/20 p-4 flex flex-col gap-1">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">Pengajuan Izin/Sakit</p>
                  <p className="text-2xl font-bold tabular-nums text-sky-600">{stats.pendingIzin ?? 0}</p>
                  <p className="text-[10px] text-muted-foreground">menunggu persetujuan</p>
                </div>
                {/* Tingkat Kehadiran - card metric dengan progress bar */}
                <div className="rounded-xl border bg-emerald-50/50 dark:bg-emerald-950/20 p-4 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs uppercase tracking-wide text-muted-foreground">Tingkat Kehadiran</p>
                    <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
                  </div>
                  <p className="text-2xl font-bold tabular-nums text-emerald-600">
                    {stats.totalEmployees
                      ? `${Math.round(((stats.presentToday ?? 0) / stats.totalEmployees) * 100)}%`
                      : "0%"}
                  </p>
                  <div className="h-1.5 w-full rounded-full bg-emerald-100 dark:bg-emerald-900/40 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full transition-all"
                      style={{
                        width: `${
                          stats.totalEmployees
                            ? Math.round(((stats.presentToday ?? 0) / stats.totalEmployees) * 100)
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                  <p className="text-[10px] text-muted-foreground">{stats.presentToday ?? 0} dari {stats.totalEmployees ?? 0} hadir</p>
                </div>
                {/* Karyawan Aktif - card metric */}
                <div className="rounded-xl border bg-primary/5 dark:bg-primary/10 p-4 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs uppercase tracking-wide text-muted-foreground">Karyawan Aktif</p>
                    <Users className="h-3.5 w-3.5 text-primary" />
                  </div>
                  <p className="text-2xl font-bold tabular-nums text-primary">{stats.activeEmp ?? 0}</p>
                  <p className="text-[10px] text-muted-foreground">
                    dari {stats.totalEmployees ?? 0} total · {stats.onLeave ?? 0} cuti
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
        {/* Karyawan layout: Riwayat Absensi (2 col) + Side panel (1 col) */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              Riwayat Absensi Terbaru
            </CardTitle>
            <CardDescription>
              5 absensi terakhir Anda
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AttendanceList
              items={((myAttendance ?? []).slice(0, 6) as Attendance[])}
              employees={employees}
              isAdmin={false}
              loading={!myAttendance}
            />
          </CardContent>
        </Card>

        {/* Side panel untuk karyawan */}
        <div className="space-y-6">
          {/* Status Pengajuan karyawan */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                Status Pengajuan
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <PendingRow
                label="Cuti Menunggu"
                count={(myLeaves ?? []).filter((l) => l.status === "pending").length}
                tone="warning"
              />
              <PendingRow
                label="Cuti Disetujui"
                count={(myLeaves ?? []).filter((l) => l.status === "approved").length}
                tone="success"
              />
              <PendingRow
                label="Jurnal Bulan Ini"
                count={
                  (myJournals ?? []).filter((j) => j.date?.startsWith(today.slice(0, 7)))
                    .length
                }
                tone="info"
              />
            </CardContent>
          </Card>

          {/* Quick stats karyawan */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-primary" />
                Statistik Cepat
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 text-sm">
                <QuickStat
                  label="Persentase On Time"
                  value={
                    stats.totalAttendance
                      ? `${Math.round((stats.onTime / stats.totalAttendance) * 100)}%`
                      : "0%"
                  }
                />
                <QuickStat label="Total Terlambat" value={`${stats.late}`} />
                <QuickStat label="Total Jurnal" value={`${stats.journals ?? 0}`} />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
      )}
    </div>
  );
}

function AttendanceList({
  items,
  employees,
  isAdmin,
  loading,
}: {
  items: Attendance[];
  employees?: Employee[];
  isAdmin: boolean;
  loading: boolean;
}) {
  if (loading) return <LoadingState message="Memuat absensi..." />;
  if (items.length === 0) {
    return (
      <EmptyState
        icon={Fingerprint}
        title="Belum ada data absensi"
        description={
          isAdmin
            ? "Belum ada karyawan yang melakukan absensi hari ini."
            : "Riwayat absensi Anda akan muncul di sini."
        }
      />
    );
  }
  return (
    <ScrollArea className="max-h-96 pr-3 scroll-area-thin">
      <div className="space-y-2">
        {items.map((a) => {
          const emp = isAdmin
            ? employees?.find((e) => String(e.id) === String(a.userId))
            : undefined;
          return (
            <div
              key={`${a.userId}-${a.date}`}
              className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2.5"
            >
              {isAdmin && emp ? (
                <Avatar className="h-9 w-9 border">
                  <AvatarImage src={emp.avatar} alt={emp.name} />
                  <AvatarFallback className="text-xs bg-primary/10 text-primary">
                    {emp.name?.charAt(0)}
                  </AvatarFallback>
                </Avatar>
              ) : (
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Fingerprint className="h-4 w-4" />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">
                  {isAdmin ? emp?.name ?? `User #${a.userId}` : formatShortDate(a.date)}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {isAdmin ? formatShortDate(a.date) : `Shift ${a.shift || "-"}`} ·{" "}
                  {a.clockIn ? `In ${a.clockIn}` : "Belum absen"}
                  {a.clockOut ? ` · Out ${a.clockOut}` : ""}
                </p>
              </div>
              <StatusBadge status={a.status} />
            </div>
          );
        })}
      </div>
    </ScrollArea>
  );
}

function PendingRow({
  label,
  count,
  tone,
}: {
  label: string;
  count: number;
  tone: "warning" | "info" | "success";
}) {
  const toneCls = {
    warning: "bg-amber-100 text-amber-700",
    info: "bg-sky-100 text-sky-700",
    success: "bg-emerald-100 text-emerald-700",
  }[tone];
  return (
    <div className="flex items-center justify-between rounded-lg border bg-card px-3 py-2.5">
      <span className="text-sm">{label}</span>
      <span className={`flex h-7 min-w-7 items-center justify-center rounded-full px-2 text-xs font-bold ${toneCls}`}>
        {count}
      </span>
    </div>
  );
}

function QuickStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-semibold tabular-nums">{value}</span>
    </div>
  );
}
