"use client";

import { useMemo, useState } from "react";
import {
  Download,
  Fingerprint,
  BookOpen,
  Palmtree,
  FileText,
  TrendingUp,
  Users,
  Camera,
  MapPin,
  UserX,
} from "lucide-react";
import {
  useAllAttendance,
  useAllJournals,
  useAllLeaves,
  useAllIzin,
  useEmployees,
  useSettings,
} from "@/hooks/use-portal";
import { formatShortDate, todayYMD } from "@/lib/format";
import { PageHeader, StatusBadge, LoadingState, EmptyState } from "../shared";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Attendance, Employee, Journal, Leave, Permission } from "@/lib/types";

export function ReportsView() {
  const today = todayYMD();
  const [fromDate, setFromDate] = useState(today.slice(0, 8) + "01");
  const [toDate, setToDate] = useState(today);
  const [photoPreview, setPhotoPreview] = useState<{ photo: string; name: string; date: string; time: string; location: string } | null>(null);

  const { data: attendance, isLoading: attLoading } = useAllAttendance();
  const { data: journals, isLoading: jourLoading } = useAllJournals();
  const { data: leaves, isLoading: leaveLoading } = useAllLeaves();
  const { data: izins, isLoading: izinLoading } = useAllIzin();
  const { data: employees } = useEmployees();
  const { data: settings } = useSettings();

  const empMap = useMemo(() => {
    const m = new Map<string, Employee>();
    (employees ?? []).forEach((e) => m.set(String(e.id), e));
    return m;
  }, [employees]);

  const inRange = (dateStr?: string) => {
    if (!dateStr) return false;
    return dateStr >= fromDate && dateStr <= toDate;
  };

  const filteredAttendance = (attendance ?? []).filter((a) => inRange(a.date));
  const filteredJournals = (journals ?? []).filter((j) => inRange(j.date));
  const filteredLeaves = (leaves ?? []).filter((l) => inRange(l.startDate) || inRange(l.endDate) || (l.startDate <= fromDate && l.endDate >= toDate));
  const filteredIzin = (izins ?? []).filter((i) => inRange(i.date));

  // Per-employee stats — SEMUA data difilter berdasarkan range tanggal (fromDate-toDate)
  const empStats = useMemo(() => {
    // Parse working days from settings
    let workingDays: Record<string, boolean> | undefined;
    try {
      if (settings?.working_days) {
        workingDays = JSON.parse(settings.working_days);
      }
    } catch {
      // ignore
    }
    return (employees ?? []).map((emp) => {
      // Filter attendance, journals, leaves, izin by userId DAN range tanggal
      const empAtt = filteredAttendance.filter((a: Attendance) => String(a.userId) === String(emp.id));
      const empJour = filteredJournals.filter((j: Journal) => String(j.userId) === String(emp.id));
      const empLeaves = filteredLeaves.filter((l: Leave) => String(l.userId) === String(emp.id));
      const empIzin = filteredIzin.filter((i: Permission) => String(i.userId) === String(emp.id));

      const onTime = empAtt.filter((a) => a.status?.toLowerCase() === "on time").length;
      const late = empAtt.filter((a) => a.status?.toLowerCase() === "terlambat").length;
      const earlyOut = empAtt.filter((a) => a.status?.toLowerCase() === "early out").length;
      const outside = empAtt.filter((a) => a.status?.toLowerCase() === "outside").length;
      const lembur = empAtt.filter((a) => a.status?.toLowerCase() === "lembur").length;
      const present = empAtt.filter((a) => a.clockIn).length;

      // Hitung bolos dalam range tanggal yang dipilih:
      // - Cek setiap hari kerja dari max(joinDate, fromDate) sampai min(today, toDate)
      // - Jika tidak ada clock in di hari kerja → bolos
      const bolos = (() => {
        if (!workingDays) return 0;
        const dayKeyMap = ["minggu", "senin", "selasa", "rabu", "kamis", "jumat", "sabtu"];
        const attDates = new Set(empAtt.filter((a) => a.clockIn).map((a) => a.date));
        // Juga exclude tanggal yang ada cuti/izin approved
        const approvedLeaveDates = new Set<string>();
        empLeaves.filter((l) => l.status === "approved").forEach((l) => {
          const start = l.startDate;
          const end = l.endDate;
          const s = new Date(start + "T00:00:00");
          const e = new Date(end + "T00:00:00");
          for (let d = new Date(s); d <= e; d.setDate(d.getDate() + 1)) {
            const ds = d.toISOString().slice(0, 10);
            if (ds >= fromDate && ds <= toDate) approvedLeaveDates.add(ds);
          }
        });
        empIzin.filter((i) => i.status === "approved").forEach((i) => {
          if (i.date >= fromDate && i.date <= toDate) approvedLeaveDates.add(i.date);
        });

        let count = 0;
        // Start dari max(joinDate, fromDate), end di min(today, toDate)
        const startStr = emp.joinDate && emp.joinDate > fromDate ? emp.joinDate : fromDate;
        const endStr = toDate > today ? today : toDate;
        if (startStr > endStr) return 0;

        const cursor = new Date(startStr + "T00:00:00");
        const end = new Date(endStr + "T00:00:00");
        while (cursor <= end) {
          const ds = cursor.toISOString().slice(0, 10);
          const dow = cursor.getDay();
          const dayKey = dayKeyMap[dow];
          const isWorkingDay = workingDays[dayKey] !== false;
          if (isWorkingDay && !attDates.has(ds) && !approvedLeaveDates.has(ds)) {
            count++;
          }
          cursor.setDate(cursor.getDate() + 1);
        }
        return count;
      })();

      return {
        emp,
        present,
        onTime,
        late,
        earlyOut,
        outside,
        lembur,
        bolos,
        cuti: empLeaves.length,
        izin: empIzin.length,
        journals: empJour.length,
        rate: empAtt.length > 0 ? Math.round((onTime / empAtt.length) * 100) : 0,
      };
    });
  }, [employees, filteredAttendance, filteredJournals, filteredLeaves, filteredIzin, settings, fromDate, toDate, today]);

  function exportCSV() {
    const rows = [
      ["Nama", "Departemen", "Jabatan", "Hadir", "On Time", "Terlambat", "Early Out", "Outside", "Lembur", "Bolos", "Cuti", "Izin", "Jurnal", "Rate %"],
      ...empStats.map((s) => [
        s.emp.name,
        s.emp.department,
        s.emp.position,
        String(s.present),
        String(s.onTime),
        String(s.late),
        String(s.earlyOut),
        String(s.outside),
        String(s.lembur),
        String(s.bolos),
        String(s.cuti),
        String(s.izin),
        String(s.journals),
        String(s.rate),
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rekap-portal-karyawan-${fromDate}-sd-${toDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const loading = attLoading || jourLoading || leaveLoading || izinLoading;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Rekap Laporan"
        description="Ringkasan kehadiran, jurnal, cuti, dan izin karyawan"
        actions={
          <Button onClick={exportCSV} variant="outline">
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        }
      />

      {/* Date range filter */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs">Dari Tanggal</Label>
              <Input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-44"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Sampai Tanggal</Label>
              <Input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-44"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard label="Total Absensi" value={filteredAttendance.length} icon={Fingerprint} tone="primary" />
        <SummaryCard label="Total Jurnal" value={filteredJournals.length} icon={BookOpen} tone="info" />
        <SummaryCard label="Pengajuan Cuti" value={filteredLeaves.length} icon={Palmtree} tone="warning" />
        <SummaryCard label="Pengajuan Izin" value={filteredIzin.length} icon={FileText} tone="default" />
      </div>

      {loading ? (
        <LoadingState />
      ) : (
        <Tabs defaultValue="attendance">
          <TabsList className="w-full justify-start overflow-x-auto">
            <TabsTrigger value="attendance">Absensi</TabsTrigger>
            <TabsTrigger value="journal">Jurnal</TabsTrigger>
            <TabsTrigger value="leave">Cuti</TabsTrigger>
            <TabsTrigger value="izin">Izin</TabsTrigger>
            <TabsTrigger value="summary">Ringkasan</TabsTrigger>
          </TabsList>

          {/* Attendance tab */}
          <TabsContent value="attendance">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Rekap Absensi</CardTitle>
                <CardDescription>{filteredAttendance.length} catatan pada periode ini</CardDescription>
              </CardHeader>
              <CardContent>
                {filteredAttendance.length === 0 ? (
                  <EmptyState icon={Fingerprint} title="Tidak ada data absensi" />
                ) : (
                  <div className="max-h-[32rem] overflow-y-auto scroll-area-thin pr-1">
                    <div className="space-y-2">
                      {filteredAttendance.slice(0, 100).map((a) => {
                        const emp = empMap.get(String(a.userId));
                        const hasPhoto = a.verificationPhoto && a.verificationPhoto.length > 20 && a.clockIn;
                        return (
                          <div key={`${a.userId}-${a.date}`} className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2.5">
                            <Avatar className="h-8 w-8 border shrink-0">
                              <AvatarImage src={emp?.avatar} alt={emp?.name} />
                              <AvatarFallback className="text-[10px] bg-primary/10 text-primary">{emp?.name?.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium truncate">{emp?.name ?? `User #${a.userId}`}</p>
                              <p className="text-xs text-muted-foreground">
                                {formatShortDate(a.date)} · In {a.clockIn || "-"} / Out {a.clockOut || "-"}
                              </p>
                            </div>
                            <StatusBadge status={a.status} />
                            {hasPhoto && (
                              <button
                                type="button"
                                className="inline-flex items-center gap-1 rounded-md border bg-background px-2.5 py-1.5 text-xs font-medium hover:bg-accent transition-colors shrink-0 cursor-pointer"
                                onClick={() => {
                                  setPhotoPreview({
                                    photo: a.verificationPhoto,
                                    name: emp?.name ?? `User #${a.userId}`,
                                    date: a.date,
                                    time: `${a.clockIn}${a.clockOut ? " / " + a.clockOut : ""}`,
                                    location: a.verificationLocation || "",
                                  });
                                }}
                              >
                                <Camera className="h-3.5 w-3.5" />
                                <span className="hidden sm:inline">Foto</span>
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Journal tab */}
          <TabsContent value="journal">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Rekap Jurnal</CardTitle>
                <CardDescription>{filteredJournals.length} jurnal pada periode ini</CardDescription>
              </CardHeader>
              <CardContent>
                {filteredJournals.length === 0 ? (
                  <EmptyState icon={BookOpen} title="Tidak ada jurnal" />
                ) : (
                  <div className="max-h-[32rem] overflow-y-auto scroll-area-thin pr-1">
                    <div className="space-y-2">
                      {filteredJournals.slice(0, 100).map((j) => {
                        const emp = empMap.get(String(j.userId));
                        return (
                          <div key={j.id} className="rounded-lg border bg-card px-3 py-2.5">
                            <div className="flex items-center gap-3">
                              <Avatar className="h-8 w-8 border">
                                <AvatarImage src={emp?.avatar} alt={emp?.name} />
                                <AvatarFallback className="text-[10px] bg-primary/10 text-primary">{emp?.name?.charAt(0)}</AvatarFallback>
                              </Avatar>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">{emp?.name ?? `User #${j.userId}`}</p>
                                <p className="text-xs text-muted-foreground">{formatShortDate(j.date)}</p>
                              </div>
                            </div>
                            {j.tasks && <p className="mt-2 text-sm text-muted-foreground line-clamp-2">{j.tasks}</p>}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Leave tab */}
          <TabsContent value="leave">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Rekap Cuti</CardTitle>
                <CardDescription>{filteredLeaves.length} pengajuan cuti pada periode ini</CardDescription>
              </CardHeader>
              <CardContent>
                {filteredLeaves.length === 0 ? (
                  <EmptyState icon={Palmtree} title="Tidak ada cuti" />
                ) : (
                  <div className="max-h-[32rem] overflow-y-auto scroll-area-thin pr-1">
                    <div className="space-y-2">
                      {filteredLeaves.map((l: Leave) => {
                        const emp = empMap.get(String(l.userId));
                        return (
                          <div key={l.id} className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2.5">
                            <Avatar className="h-8 w-8 border">
                              <AvatarImage src={emp?.avatar} alt={emp?.name} />
                              <AvatarFallback className="text-[10px] bg-primary/10 text-primary">{emp?.name?.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium truncate">{emp?.name ?? `User #${l.userId}`}</p>
                              <p className="text-xs text-muted-foreground">
                                {l.typeLabel || l.type} · {formatShortDate(l.startDate)} - {formatShortDate(l.endDate)} · {l.duration}h
                              </p>
                            </div>
                            <StatusBadge status={l.status} />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Izin tab */}
          <TabsContent value="izin">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Rekap Izin/Sakit</CardTitle>
                <CardDescription>{filteredIzin.length} pengajuan izin pada periode ini</CardDescription>
              </CardHeader>
              <CardContent>
                {filteredIzin.length === 0 ? (
                  <EmptyState icon={FileText} title="Tidak ada izin" />
                ) : (
                  <div className="max-h-[32rem] overflow-y-auto scroll-area-thin pr-1">
                    <div className="space-y-2">
                      {filteredIzin.map((i: Permission) => {
                        const emp = empMap.get(String(i.userId));
                        return (
                          <div key={i.id} className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2.5">
                            <Avatar className="h-8 w-8 border">
                              <AvatarImage src={emp?.avatar} alt={emp?.name} />
                              <AvatarFallback className="text-[10px] bg-primary/10 text-primary">{emp?.name?.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium truncate">{emp?.name ?? `User #${i.userId}`}</p>
                              <p className="text-xs text-muted-foreground">
                                {i.typeLabel || i.type} · {formatShortDate(i.date)} · {i.duration}h
                              </p>
                            </div>
                            <StatusBadge status={i.status} />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Summary tab */}
          <TabsContent value="summary">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Users className="h-4 w-4 text-primary" /> Ringkasan per Karyawan
                </CardTitle>
                <CardDescription>Statistik kehadiran & produktivitas periode ini</CardDescription>
              </CardHeader>
              <CardContent>
                {empStats.length === 0 ? (
                  <EmptyState icon={Users} title="Tidak ada data karyawan" />
                ) : (
                  <div className="max-h-[32rem] overflow-y-auto scroll-area-thin pr-1">
                    <div className="space-y-2">
                      {empStats
                        .sort((a, b) => b.present - a.present)
                        .map((s) => (
                          <div key={s.emp.id} className="rounded-lg border bg-card p-3">
                            <div className="flex items-center gap-3">
                              <Avatar className="h-9 w-9 border">
                                <AvatarImage src={s.emp.avatar} alt={s.emp.name} />
                                <AvatarFallback className="text-xs bg-primary/10 text-primary">{s.emp.name?.charAt(0)}</AvatarFallback>
                              </Avatar>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold truncate">{s.emp.name}</p>
                                <p className="text-xs text-muted-foreground">{s.emp.department} · {s.emp.position}</p>
                              </div>
                              <div className="flex items-center gap-1.5 rounded-lg bg-primary/5 px-2.5 py-1">
                                <TrendingUp className="h-3.5 w-3.5 text-primary" />
                                <span className="text-sm font-bold text-primary">{s.rate}%</span>
                              </div>
                            </div>
                            <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-9">
                              <StatChip label="Hadir" value={s.present} tone="primary" />
                              <StatChip label="On Time" value={s.onTime} tone="success" />
                              <StatChip label="Terlambat" value={s.late} tone="danger" />
                              <StatChip label="Early Out" value={s.earlyOut} tone="warning" />
                              <StatChip label="Lembur" value={s.lembur} tone="info" />
                              <StatChip label="Bolos" value={s.bolos} tone="danger" />
                              <StatChip label="Cuti" value={s.cuti} tone="warning" />
                              <StatChip label="Izin" value={s.izin} tone="info" />
                              <StatChip label="Jurnal" value={s.journals} tone="default" />
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}

      {/* Photo Preview Dialog */}
      {photoPreview && (
        <Dialog open onOpenChange={(o) => !o && setPhotoPreview(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Camera className="h-5 w-5 text-primary" />
                Foto Verifikasi Absensi
              </DialogTitle>
              <DialogDescription>
                {photoPreview.name} · {formatShortDate(photoPreview.date)} · {photoPreview.time}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-black">
                <img
                  src={photoPreview.photo}
                  alt="Foto verifikasi"
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.style.display = "none";
                    target.parentElement!.innerHTML =
                      '<div class="flex h-full items-center justify-center text-white/60 text-sm">Foto tidak tersedia</div>';
                  }}
                />
              </div>
              {photoPreview.location && (
                <div className="flex items-center gap-2 rounded-lg border bg-muted/30 px-3 py-2 text-sm">
                  <MapPin className="h-4 w-4 text-muted-foreground shrink-0" />
                  <span className="font-mono text-xs">{photoPreview.location}</span>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setPhotoPreview(null)}>Tutup</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function SummaryCard({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: number;
  icon: typeof Fingerprint;
  tone: "primary" | "info" | "warning" | "default";
}) {
  const toneCls = {
    primary: "bg-primary/10 text-primary",
    info: "bg-sky-100 text-sky-700",
    warning: "bg-amber-100 text-amber-700",
    default: "bg-muted text-muted-foreground",
  }[tone];
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
            <p className="mt-1 text-2xl font-bold tabular-nums">{value}</p>
          </div>
          <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${toneCls}`}>
            <Icon className="h-5 w-5" />
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

function StatChip({ label, value, tone }: { label: string; value: number; tone: string }) {
  const toneCls: Record<string, string> = {
    primary: "bg-primary/5 text-primary",
    success: "bg-emerald-50 text-emerald-700",
    danger: "bg-rose-50 text-rose-700",
    warning: "bg-amber-50 text-amber-700",
    info: "bg-sky-50 text-sky-700",
    default: "bg-muted text-muted-foreground",
  };
  return (
    <div className={`rounded-lg px-2 py-1.5 text-center ${toneCls[tone]}`}>
      <p className="text-lg font-bold tabular-nums leading-none">{value}</p>
      <p className="mt-0.5 text-[10px] uppercase tracking-wide">{label}</p>
    </div>
  );
}
