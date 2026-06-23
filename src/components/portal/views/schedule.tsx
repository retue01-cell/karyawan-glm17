"use client";

import { useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Info,
  Users as UsersIcon,
  CalendarDays,
  Sun,
  Sunrise,
  Moon,
  CalendarOff,
  Palmtree,
  FileText,
} from "lucide-react";
import {
  useShifts,
  useEmployees,
  useShiftScheduleForMonth,
  useSaveShiftScheduleItem,
  useAllLeaves,
  useAllIzin,
} from "@/hooks/use-portal";
import { currentYearMonth, daysInMonth, todayYMD } from "@/lib/format";
import { getShiftColorStyle, getShiftShort, isLiburShift } from "@/lib/shift-colors";
import { PageHeader, LoadingState, EmptyState } from "../shared";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuthStore } from "@/store/auth";
import { toast } from "sonner";
import type { Attendance, Employee, Leave, Permission } from "@/lib/types";

// ============ Helpers ============

// Warna & huruf singkatan sekarang pakai helper global dari @/lib/shift-colors
function shiftColor(name: string): string {
  return getShiftColorStyle(name).box;
}

function shiftIcon(name: string) {
  const n = (name || "").toLowerCase();
  if (n.includes("pagi")) return Sunrise;
  if (n.includes("siang")) return Sun;
  if (n.includes("malam")) return Moon;
  if (n.includes("libur")) return CalendarOff;
  if (n.includes("cuti")) return Palmtree;
  if (n.includes("sakit") || n.includes("izin") || n.includes("dinas")) return FileText;
  return CalendarDays;
}

function monthName(m: number): string {
  return ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"][m - 1] ?? "";
}

// Cek apakah karyawan punya cuti/izin approved pada tanggal tertentu
function getApprovedStatusForDate(
  userId: string,
  dateStr: string,
  leaves?: Leave[],
  izins?: Permission[]
): { label: string; type: string } | null {
  // Cek cuti approved
  const leave = (leaves ?? []).find(
    (l) =>
      String(l.userId) === String(userId) &&
      l.status === "approved" &&
      l.startDate <= dateStr &&
      l.endDate >= dateStr
  );
  if (leave) {
    return { label: leave.typeLabel || leave.type || "Cuti", type: "cuti" };
  }
  // Cek izin approved
  const izin = (izins ?? []).find(
    (i) =>
      String(i.userId) === String(userId) &&
      i.status === "approved" &&
      i.date === dateStr
  );
  if (izin) {
    return { label: izin.typeLabel || izin.type || "Izin", type: "izin" };
  }
  return null;
}

// ============ Main Component ============

export function ScheduleView() {
  const { user } = useAuthStore();
  const isAdmin = user?.role === "admin";
  const [yearMonth, setYearMonth] = useState(currentYearMonth());

  if (isAdmin) {
    return <AdminSchedule yearMonth={yearMonth} setYearMonth={setYearMonth} />;
  }
  return <KaryawanSchedule userId={user!.id} yearMonth={yearMonth} setYearMonth={setYearMonth} />;
}

// ============ Karyawan Calendar View ============

function KaryawanSchedule({
  userId,
  yearMonth,
  setYearMonth,
}: {
  userId: string;
  yearMonth: string;
  setYearMonth: (ym: string) => void;
}) {
  const { data: schedule, isLoading: schedLoading } = useShiftScheduleForMonth(yearMonth);
  const { data: employees, isLoading: empLoading } = useEmployees();
  const { data: shifts, isLoading: shiftLoading } = useShifts();
  const { data: allLeaves } = useAllLeaves();
  const { data: allIzin } = useAllIzin();

  const [year, month] = yearMonth.split("-").map(Number);
  const dim = daysInMonth(year, month);
  const today = todayYMD();

  const emp = (employees ?? []).find((e) => String(e.id) === String(userId));
  const mySchedule = (schedule?.[userId] ?? {}) as Record<string, string>;

  const days = Array.from({ length: dim }, (_, i) => i + 1);

  // Statistik bulan ini untuk karyawan
  const monthStats = useMemo(() => {
    let pagi = 0, siang = 0, malam = 0, libur = 0, cuti = 0, izin = 0;
    days.forEach((day) => {
      const dateStr = `${yearMonth}-${String(day).padStart(2, "0")}`;
      const approved = getApprovedStatusForDate(userId, dateStr, allLeaves, allIzin);
      if (approved) {
        if (approved.type === "cuti") cuti++;
        else izin++;
        return;
      }
      const shift = mySchedule[String(day)] || emp?.shift || "";
      const n = shift.toLowerCase();
      if (n.includes("pagi")) pagi++;
      else if (n.includes("siang")) siang++;
      else if (n.includes("malam")) malam++;
      else if (n.includes("libur")) libur++;
    });
    return { pagi, siang, malam, libur, cuti, izin };
  }, [days, yearMonth, userId, allLeaves, allIzin, mySchedule, emp]);

  function shiftMonth(delta: number) {
    const [y, m] = yearMonth.split("-").map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    setYearMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }

  if (schedLoading || empLoading || shiftLoading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Jadwal Shift Saya"
        description={`Jadwal shift bulan ${monthName(month)} ${year}`}
        actions={
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon" onClick={() => shiftMonth(-1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" onClick={() => shiftMonth(1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        }
      />

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-muted-foreground">Keterangan:</span>
        {(shifts ?? []).slice(0, 6).map((s) => (
          <span key={s.id} className={`rounded border px-2 py-0.5 ${shiftColor(s.name)}`}>
            {s.name} ({getShiftShort(s.name)})
          </span>
        ))}
        <span className="rounded border px-2 py-0.5 bg-pink-100 text-pink-800 border-pink-300">Cuti (C)</span>
        <span className="rounded border px-2 py-0.5 bg-rose-100 text-rose-700 border-rose-200">Izin/Sakit (I)</span>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Kalender {monthName(month)} {year}</CardTitle>
          <CardDescription>Shift harian Anda bulan ini · klik sel untuk detail</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"].map((d) => (
              <div key={d} className="text-center text-[11px] font-semibold uppercase text-muted-foreground pb-1">
                {d}
              </div>
            ))}
            {Array.from({ length: new Date(year, month - 1, 1).getDay() }).map((_, i) => (
              <div key={`empty-${i}`} />
            ))}
            {days.map((day) => {
              const dateStr = `${yearMonth}-${String(day).padStart(2, "0")}`;
              const approved = getApprovedStatusForDate(userId, dateStr, allLeaves, allIzin);
              const shift = approved?.label || mySchedule[String(day)] || emp?.shift || "";
              const isToday = dateStr === today;
              return (
                <div
                  key={day}
                  className={`min-h-[60px] rounded-lg border p-1.5 sm:min-h-[80px] ${
                    isToday ? "ring-2 ring-primary ring-offset-1" : ""
                  } ${shift ? shiftColor(shift) : "bg-card"}`}
                  title={approved ? `${approved.label} (disetujui)` : (shift || "Tidak ada shift")}
                >
                  <p className="text-xs font-semibold">{day}</p>
                  {shift && (
                    <div className="mt-1">
                      <p className="text-sm font-bold leading-none sm:text-base">
                        {getShiftShort(shift)}
                      </p>
                      <p className="hidden sm:block text-[9px] leading-tight mt-0.5 truncate">
                        {approved ? approved.label : shift}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Ringkasan bulan ini */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-primary" /> Ringkasan {monthName(month)} {year}
          </CardTitle>
          <CardDescription>Total kehadiran & status bulan ini</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            <StatBox label="Pagi" value={monthStats.pagi} color="bg-orange-100 text-orange-800" />
            <StatBox label="Siang" value={monthStats.siang} color="bg-sky-100 text-sky-800" />
            <StatBox label="Malam" value={monthStats.malam} color="bg-violet-100 text-violet-800" />
            <StatBox label="Libur" value={monthStats.libur} color="bg-emerald-100 text-emerald-800" />
            <StatBox label="Cuti" value={monthStats.cuti} color="bg-pink-100 text-pink-800" />
            <StatBox label="Izin/Sakit" value={monthStats.izin} color="bg-rose-100 text-rose-700" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ============ Admin Calendar View (per karyawan) ============

function AdminSchedule({
  yearMonth,
  setYearMonth,
}: {
  yearMonth: string;
  setYearMonth: (ym: string) => void;
}) {
  const { data: employees, isLoading: empLoading } = useEmployees();
  const { data: shifts, isLoading: shiftLoading } = useShifts();
  const { data: schedule, isLoading: schedLoading } = useShiftScheduleForMonth(yearMonth);
  const { data: allLeaves } = useAllLeaves();
  const { data: allIzin } = useAllIzin();
  const saveItemMutation = useSaveShiftScheduleItem();

  const [year, month] = yearMonth.split("-").map(Number);
  const dim = daysInMonth(year, month);
  const today = todayYMD();
  const [selectedEmpId, setSelectedEmpId] = useState<string>("");
  const [editDay, setEditDay] = useState<number | null>(null);

  // Dynamic shift names from database + always include "Libur"
  const shiftNames = Array.from(new Set([
    ...(shifts ?? []).map((s) => s.name),
    "Libur",
  ]));
  const days = Array.from({ length: dim }, (_, i) => i + 1);

  // Auto-select first employee
  const selectedEmp = useMemo(() => {
    if (selectedEmpId) {
      return (employees ?? []).find((e) => String(e.id) === selectedEmpId);
    }
    return (employees ?? [])[0];
  }, [selectedEmpId, employees]);

  function shiftMonth(delta: number) {
    const [y, m] = yearMonth.split("-").map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    setYearMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }

  function handleCellChange(userId: string, day: number, shift: string) {
    const dateStr = `${yearMonth}-${String(day).padStart(2, "0")}`;
    saveItemMutation.mutate(
      { userId, date: dateStr, shift },
      {
        onSuccess: () => {
          toast.success(`Shift ${dateStr} diperbarui`);
          setEditDay(null);
        },
        onError: (e: Error) => toast.error(e.message),
      }
    );
  }

  // Statistik bulan ini untuk karyawan terpilih
  const monthStats = useMemo(() => {
    if (!selectedEmp) return { pagi: 0, siang: 0, malam: 0, libur: 0, cuti: 0, izin: 0 };
    let pagi = 0, siang = 0, malam = 0, libur = 0, cuti = 0, izin = 0;
    const empSched = (schedule && schedule[selectedEmp.id]) ? schedule[selectedEmp.id] : {};
    days.forEach((day) => {
      const dateStr = `${yearMonth}-${String(day).padStart(2, "0")}`;
      const approved = getApprovedStatusForDate(selectedEmp.id, dateStr, allLeaves, allIzin);
      if (approved) {
        if (approved.type === "cuti") cuti++;
        else izin++;
        return;
      }
      const shift = (empSched && empSched[String(day)]) || selectedEmp.shift || "";
      const n = shift.toLowerCase();
      if (n.includes("pagi")) pagi++;
      else if (n.includes("siang")) siang++;
      else if (n.includes("malam")) malam++;
      else if (n.includes("libur")) libur++;
    });
    return { pagi, siang, malam, libur, cuti, izin };
  }, [selectedEmp, schedule, days, yearMonth, allLeaves, allIzin]);

  if (empLoading || shiftLoading || schedLoading) return <LoadingState />;

  if (!employees || employees.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader title="Jadwal Shift Bulanan" description={monthName(month) + " " + year} />
        <EmptyState icon={UsersIcon} title="Belum ada karyawan" description="Tambahkan karyawan terlebih dahulu di menu Karyawan." />
      </div>
    );
  }

  const empSched = selectedEmp ? ((schedule && schedule[selectedEmp.id]) ? schedule[selectedEmp.id] : {}) : {};

  return (
    <div className="space-y-6">
      <PageHeader
        title="Jadwal Shift Bulanan"
        description={`${monthName(month)} ${year} · kelola shift per karyawan`}
        actions={
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon" onClick={() => shiftMonth(-1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" onClick={() => shiftMonth(1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        }
      />

      {/* Employee selector */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              {selectedEmp && (
                <>
                  <Avatar className="h-10 w-10 border">
                    <AvatarImage src={selectedEmp.avatar} alt={selectedEmp.name} />
                    <AvatarFallback className="bg-primary/10 text-primary text-sm font-semibold">
                      {selectedEmp.name?.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm font-semibold">{selectedEmp.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {selectedEmp.department} · {selectedEmp.position} · Shift default: {selectedEmp.shift || "-"}
                    </p>
                  </div>
                </>
              )}
            </div>
            <Select value={selectedEmpId || (selectedEmp?.id ? String(selectedEmp.id) : "")} onValueChange={setSelectedEmpId}>
              <SelectTrigger className="w-full sm:w-64">
                <SelectValue placeholder="Pilih karyawan..." />
              </SelectTrigger>
              <SelectContent>
                {employees.map((e: Employee) => (
                  <SelectItem key={e.id} value={String(e.id)}>
                    {e.name} — {e.department}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {selectedEmp && (
        <>
          {/* Calendar grid */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-primary" />
                Kalender {monthName(month)} {year}
              </CardTitle>
              <CardDescription>Klik tanggal untuk edit shift · hijau = Libur · pink = Cuti · merah muda = Izin/Sakit</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                {["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"].map((d) => (
                  <div key={d} className="text-center text-[11px] font-semibold uppercase text-muted-foreground pb-1">
                    {d}
                  </div>
                ))}
                {Array.from({ length: new Date(year, month - 1, 1).getDay() }).map((_, i) => (
                  <div key={`empty-${i}`} />
                ))}
                {days.map((day) => {
                  const dateStr = `${yearMonth}-${String(day).padStart(2, "0")}`;
                  const approved = getApprovedStatusForDate(selectedEmp.id, dateStr, allLeaves, allIzin);
                  const shift = approved?.label || (empSched && empSched[String(day)]) || selectedEmp.shift || "";
                  const isToday = dateStr === today;
                  const isEditing = editDay === day;
                  const dow = new Date(year, month - 1, day).getDay();
                  const isWeekend = dow === 0 || dow === 6;

                  return (
                    <div
                      key={day}
                      className={`min-h-[70px] rounded-lg border p-1.5 sm:min-h-[90px] cursor-pointer transition-all hover:ring-2 hover:ring-primary/30 ${
                        isToday ? "ring-2 ring-primary ring-offset-1" : ""
                      } ${shift ? shiftColor(shift) : isWeekend ? "bg-muted/30" : "bg-card"}`}
                      onClick={() => {
                        if (!approved) setEditDay(isEditing ? null : day);
                      }}
                      title={approved ? `${approved.label} (disetujui - tidak bisa diubah)` : (shift ? `Klik untuk edit: ${shift}` : "Klik untuk set shift")}
                    >
                      <p className="text-xs font-semibold">{day}</p>
                      {isEditing && !approved ? (
                        <div onClick={(e) => e.stopPropagation()}>
                          <Select
                            value={shift}
                            onValueChange={(v) => handleCellChange(selectedEmp.id, day, v)}
                          >
                            <SelectTrigger className="h-8 w-full p-1 text-[11px] border-0 bg-background/90 mt-0.5">
                              <SelectValue placeholder="Pilih shift" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="·">· Kosong</SelectItem>
                              {shiftNames.map((s) => (
                                <SelectItem key={s} value={s}>{s} ({getShiftShort(s)})</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      ) : shift ? (
                        <div className="mt-1">
                          <p className="text-base font-bold leading-none sm:text-lg">
                            {getShiftShort(shift)}
                          </p>
                          <p className="hidden sm:block text-[9px] leading-tight mt-0.5 truncate">
                            {approved ? approved.label : shift}
                          </p>
                        </div>
                      ) : (
                        <p className="mt-1 text-[10px] text-muted-foreground/60">+ set</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Ringkasan bulan ini */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-primary" /> Ringkasan {monthName(month)} {year}
              </CardTitle>
              <CardDescription>Statistik shift {selectedEmp.name} bulan ini</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                <StatBox label="Pagi" value={monthStats.pagi} color="bg-orange-100 text-orange-800" />
                <StatBox label="Siang" value={monthStats.siang} color="bg-sky-100 text-sky-800" />
                <StatBox label="Malam" value={monthStats.malam} color="bg-violet-100 text-violet-800" />
                <StatBox label="Libur" value={monthStats.libur} color="bg-emerald-100 text-emerald-800" />
                <StatBox label="Cuti" value={monthStats.cuti} color="bg-pink-100 text-pink-800" />
                <StatBox label="Izin/Sakit" value={monthStats.izin} color="bg-rose-100 text-rose-700" />
              </div>
            </CardContent>
          </Card>
        </>
      )}

      <div className="flex items-start gap-2 rounded-lg border border-dashed bg-muted/20 p-4 text-xs text-muted-foreground">
        <Info className="h-4 w-4 shrink-0 mt-0.5" />
        <div>
          <p className="font-medium mb-1">Cara penggunaan:</p>
          <ul className="space-y-0.5 list-disc list-inside">
            <li>Pilih karyawan dari dropdown di atas</li>
            <li>Klik tanggal di kalender untuk edit shift</li>
            <li>Pilih shift dari dropdown (Pagi/Siang/Malam/Libur)</li>
            <li>Tanggal hijau = Libur · pink = Cuti · merah muda = Izin/Sakit</li>
            <li>Cuti/Izin yang sudah disetujui tidak bisa diubah (otomatis sinkron)</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

function StatBox({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className={`rounded-lg p-3 text-center ${color}`}>
      <p className="text-2xl font-bold tabular-nums leading-none">{value}</p>
      <p className="mt-1 text-[10px] uppercase tracking-wide font-medium">{label}</p>
    </div>
  );
}
