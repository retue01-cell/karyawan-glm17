"use client";

import { useEffect, useRef, useState } from "react";
import {
  Camera,
  Clock,
  Fingerprint,
  LogIn,
  LogOut,
  MapPin,
  Coffee,
  Pause,
  Plus,
  History,
  Loader2,
  CameraOff,
} from "lucide-react";
import { useAuthStore } from "@/store/auth";
import {
  useTodayAttendance,
  useAttendance,
  useAllAttendance,
  useEmployees,
  useSaveAttendance,
  useSettings,
  useLeaves,
  useIzin,
} from "@/hooks/use-portal";
import { LocationMap } from "@/components/portal/location-map";
import { formatLongDate, formatShortDate, nowHHMM, todayYMD } from "@/lib/format";
import { PageHeader, StatusBadge, LoadingState, EmptyState } from "../shared";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import type { Attendance, Employee } from "@/lib/types";

export function AttendanceView() {
  const { user } = useAuthStore();
  const isAdmin = user?.role === "admin";
  const today = todayYMD();

  if (isAdmin) {
    return <AdminAttendance />;
  }

  return <KaryawanAttendance userId={user!.id} today={today} />;
}

function KaryawanAttendance({ userId, today }: { userId: string; today: string }) {
  const { user } = useAuthStore();
  const { data: todayAtt, isLoading } = useTodayAttendance(userId, today);
  const { data: history } = useAttendance(userId);
  const { data: myLeaves } = useLeaves(userId);
  const { data: myIzin } = useIzin(userId);
  const saveMutation = useSaveAttendance();
  const { data: settings } = useSettings();

  const [showCamera, setShowCamera] = useState<null | "clockIn" | "clockOut" | "breakStart" | "breakEnd" | "overtimeStart">(null);
  const [photoPreview, setPhotoPreview] = useState<{ photo: string; name: string; date: string; time: string; location: string } | null>(null);

  const blocked = todayAtt?.isBlocked === true;

  // Helper: cek apakah ada izin/cuti approved untuk tanggal tertentu
  // Jika karyawan sudah clock in tapi kemudian izin/cuti disetujui, status berubah jadi izin/cuti
  function getApprovedStatusForDate(dateStr: string): string | null {
    // Cek cuti approved
    const leave = (myLeaves ?? []).find(
      (l) => l.status === "approved" && l.startDate <= dateStr && l.endDate >= dateStr
    );
    if (leave) return leave.typeLabel || leave.type || "Cuti";
    // Cek izin approved
    const izin = (myIzin ?? []).find(
      (i) => i.status === "approved" && i.date === dateStr
    );
    if (izin) return izin.typeLabel || izin.type || "Izin";
    return null;
  }

  // Override status: jika ada izin/cuti approved, status tampil sebagai izin/cuti
  function getDisplayStatus(a: Attendance): string | undefined {
    const approved = getApprovedStatusForDate(a.date);
    if (approved) return approved;
    return a.status;
  }

  function handleCapture(photoDataUrl: string, locationStr: string) {
    if (!todayAtt) return;
    const action = showCamera!;
    // Preserve existing photo if we're not updating clock in/out
    let photoToSave = photoDataUrl;
    // For clock in: set new photo. For clock out: set new photo (overwrites).
    // For break/overtime: keep existing verificationPhoto if present
    if (action !== "clockIn" && action !== "clockOut") {
      photoToSave = todayAtt.verificationPhoto || photoDataUrl;
    }

    const payload: Partial<Attendance> & { userId: string; date: string } = {
      id: todayAtt.id ?? undefined,
      userId,
      date: today,
      shift: todayAtt.shift,
      clockIn: todayAtt.clockIn || "",
      clockOut: todayAtt.clockOut || "",
      breakStart: todayAtt.breakStart || "",
      breakEnd: todayAtt.breakEnd || "",
      overtimeStart: todayAtt.overtimeStart || "",
      verificationPhoto: photoToSave,
      verificationLocation: locationStr,
      verificationTimestamp: new Date().toISOString(),
    };
    const time = nowHHMM();
    if (action === "clockIn") payload.clockIn = time;
    if (action === "clockOut") payload.clockOut = time;
    if (action === "breakStart") payload.breakStart = time;
    if (action === "breakEnd") payload.breakEnd = time;
    if (action === "overtimeStart") payload.overtimeStart = time;

    saveMutation.mutate(payload, {
      onSuccess: () => {
        toast.success("Absensi berhasil dicatat");
        setShowCamera(null);
      },
      onError: (e: Error) => toast.error(e.message),
    });
  }

  if (isLoading) return <LoadingState message="Memuat data absensi..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Absensi"
        description={formatLongDate(today)}
      />

      {/* Today status card */}
      <Card className="overflow-hidden border-primary/20">
        <CardHeader className="bg-gradient-to-br from-primary/5 to-transparent pb-4">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base">Status Hari Ini</CardTitle>
              <CardDescription>Shift: {todayAtt?.shift || "-"}</CardDescription>
            </div>
            <StatusBadge status={todayAtt?.status} />
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          {blocked ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <span className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                <Pause className="h-7 w-7" />
              </span>
              <p className="text-lg font-semibold">{todayAtt?.shift || "Tidak Tersedia"}</p>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Anda sedang dalam status {todayAtt?.status}. Absensi dinonaktifkan untuk hari ini.
              </p>
            </div>
          ) : (
            <>
              {/* Time grid - responsive */}
              <div className="grid grid-cols-2 gap-2 sm:gap-3 sm:grid-cols-3 lg:grid-cols-5">
                <TimeBlock label="Clock In" value={todayAtt?.clockIn} icon={LogIn} />
                <TimeBlock label="Break Start" value={todayAtt?.breakStart} icon={Coffee} />
                <TimeBlock label="Break End" value={todayAtt?.breakEnd} icon={Pause} />
                <TimeBlock label="Overtime" value={todayAtt?.overtimeStart} icon={Plus} />
                <TimeBlock label="Clock Out" value={todayAtt?.clockOut} icon={LogOut} />
              </div>

              {/* Action buttons - responsive */}
              <div className="mt-6 grid grid-cols-2 gap-2 sm:gap-3 sm:grid-cols-3 lg:grid-cols-5">
                <ActionButton
                  label="Clock In"
                  icon={LogIn}
                  tone="success"
                  disabled={!!todayAtt?.clockIn || saveMutation.isPending}
                  onClick={() => setShowCamera("clockIn")}
                />
                <ActionButton
                  label="Break Start"
                  icon={Coffee}
                  tone="info"
                  disabled={!todayAtt?.clockIn || !!todayAtt?.breakStart || saveMutation.isPending}
                  onClick={() => setShowCamera("breakStart")}
                />
                <ActionButton
                  label="Break End"
                  icon={Pause}
                  tone="warning"
                  disabled={!todayAtt?.breakStart || !!todayAtt?.breakEnd || saveMutation.isPending}
                  onClick={() => setShowCamera("breakEnd")}
                />
                <ActionButton
                  label="Mulai Lembur"
                  icon={Plus}
                  tone="default"
                  disabled={!todayAtt?.clockIn || !!todayAtt?.overtimeStart || saveMutation.isPending}
                  onClick={() => setShowCamera("overtimeStart")}
                />
                <ActionButton
                  label="Clock Out"
                  icon={LogOut}
                  tone="danger"
                  disabled={!todayAtt?.clockIn || !!todayAtt?.clockOut || saveMutation.isPending}
                  onClick={() => setShowCamera("clockOut")}
                />
              </div>

              {(settings?.face_recognition === "true" || settings?.face_recognition === "TRUE") && (
                <p className="mt-4 text-center text-xs text-muted-foreground">
                  <Camera className="inline h-3 w-3 mr-1" />
                  Verifikasi foto & lokasi diperlukan untuk setiap absensi.
                </p>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* History - mobile friendly with scroll */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <History className="h-4 w-4" /> Riwayat Absensi
          </CardTitle>
          <CardDescription>30 absensi terakhir Anda</CardDescription>
        </CardHeader>
        <CardContent>
          {!history || history.length === 0 ? (
            <EmptyState
              icon={Fingerprint}
              title="Belum ada riwayat"
              description="Riwayat absensi Anda akan tampil di sini setelah Anda melakukan absensi."
            />
          ) : (
            <div className="max-h-[28rem] overflow-y-auto scroll-area-thin pr-1">
              <div className="space-y-2">
                {history.slice(0, 30).map((a) => (
                  <div
                    key={`${a.userId}-${a.date}`}
                    className="rounded-lg border bg-card p-3"
                  >
                    <div className="flex items-center gap-2 sm:gap-3">
                      <span className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <span className="text-[9px] font-semibold uppercase leading-none">
                          {formatShortDate(a.date).split(" ")[1]}
                        </span>
                        <span className="text-base font-bold leading-tight">
                          {a.date.split("-")[2]}
                        </span>
                      </span>
                      <div className="min-w-0 flex-1 overflow-clip">
                        <p className="truncate text-sm font-medium">{formatLongDate(a.date)}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          Shift {a.shift || "-"} ·{" "}
                          {a.clockIn ? `In ${a.clockIn}` : "Tidak hadir"}
                          {a.clockOut ? ` · Out ${a.clockOut}` : ""}
                        </p>
                      </div>
                      <StatusBadge status={getDisplayStatus(a)} />
                    </div>
                    {/* Tombol popup foto verifikasi untuk clock in/out */}
                    {a.verificationPhoto && a.verificationPhoto.length > 20 && a.clockIn && (
                      <div className="mt-2 flex items-center gap-2 border-t pt-2">
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 rounded-md border bg-background px-2.5 py-1.5 text-xs font-medium hover:bg-accent transition-colors shrink-0 cursor-pointer"
                          onClick={() => {
                            setPhotoPreview({
                              photo: a.verificationPhoto,
                              name: user?.name || "Saya",
                              date: a.date,
                              time: `${a.clockIn}${a.clockOut ? " / " + a.clockOut : ""}`,
                              location: a.verificationLocation || "",
                            });
                          }}
                        >
                          <Camera className="h-3.5 w-3.5" />
                          <span>Lihat Foto</span>
                        </button>
                        {a.verificationLocation && (
                          <span className="text-[10px] text-muted-foreground truncate hidden sm:inline min-w-0">
                            <MapPin className="inline h-3 w-3 shrink-0" /> {a.verificationLocation}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Camera dialog */}
      {showCamera && (
        <CameraDialog
          action={showCamera}
          onClose={() => setShowCamera(null)}
          onCapture={handleCapture}
          isSaving={saveMutation.isPending}
        />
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

function AdminAttendance() {
  const { data: allAttendance, isLoading } = useAllAttendance();
  const { data: employees } = useEmployees();
  const [search, setSearch] = useState("");
  const [photoPreview, setPhotoPreview] = useState<{ photo: string; name: string; date: string; time: string; location: string } | null>(null);

  const today = todayYMD();
  const todayList = (allAttendance ?? []).filter((a) => a.date === today);

  const empMap = new Map<string, Employee>();
  (employees ?? []).forEach((e) => empMap.set(String(e.id), e));

  const filtered = (allAttendance ?? []).filter((a) => {
    if (!search) return true;
    const emp = empMap.get(String(a.userId));
    return (
      emp?.name.toLowerCase().includes(search.toLowerCase()) ||
      a.date.includes(search)
    );
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Absensi Karyawan"
        description={formatLongDate(today)}
        actions={
          <div className="flex items-center gap-2">
            <div className="relative">
              <Input
                placeholder="Cari karyawan / tanggal..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full sm:w-56"
              />
            </div>
          </div>
        }
      />

      {/* Today summary */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <SummaryCard
          label="Hadir Hari Ini"
          value={todayList.filter((a) => a.clockIn).length}
          icon={LogIn}
          tone="success"
        />
        <SummaryCard
          label="Sudah Clock Out"
          value={todayList.filter((a) => a.clockOut).length}
          icon={LogOut}
          tone="info"
        />
        <SummaryCard
          label="Terlambat"
          value={todayList.filter((a) => a.status?.toLowerCase() === "terlambat").length}
          icon={Clock}
          tone="danger"
        />
        <SummaryCard
          label="Cuti/Izin"
          value={todayList.filter((a) => a.isBlocked || (a.status && !a.clockIn && a.status !== "waiting")).length}
          icon={Coffee}
          tone="warning"
        />
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Semua Catatan Absensi</CardTitle>
          <CardDescription>
            {filtered.length} dari {allAttendance?.length ?? 0} catatan
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <LoadingState />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={Fingerprint}
              title="Tidak ada data"
              description="Belum ada catatan absensi yang cocok dengan pencarian."
            />
          ) : (
            <div className="max-h-[32rem] overflow-y-auto scroll-area-thin pr-1">
              <div className="space-y-2">
                {filtered.slice(0, 100).map((a) => {
                  const emp = empMap.get(String(a.userId));
                  const hasPhoto = a.verificationPhoto && a.verificationPhoto.length > 20 && a.clockIn;
                  return (
                    <div
                      key={`${a.userId}-${a.date}-${a.id ?? "n"}`}
                      className="rounded-lg border bg-card p-3"
                    >
                      <div className="flex items-center gap-2 sm:gap-3">
                        <Avatar className="h-9 w-9 border shrink-0">
                          <AvatarImage src={emp?.avatar} alt={emp?.name} />
                          <AvatarFallback className="text-xs bg-primary/10 text-primary">
                            {emp?.name?.charAt(0) ?? "?"}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1 overflow-clip">
                          <p className="truncate text-sm font-medium">
                            {emp?.name ?? `User #${a.userId}`}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {formatShortDate(a.date)} · Shift {a.shift || "-"} ·{" "}
                            {a.clockIn ? `In ${a.clockIn}` : "Tidak hadir"}
                            {a.clockOut ? ` · Out ${a.clockOut}` : ""}
                          </p>
                        </div>
                        <StatusBadge status={a.status} />
                        {/* Tombol Lihat Foto */}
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
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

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

function TimeBlock({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value?: string;
  icon: typeof LogIn;
}) {
  const filled = !!value;
  return (
    <div
      className={`rounded-lg border p-2 text-center sm:p-3 transition-colors ${
        filled ? "border-primary/30 bg-primary/5" : "border-dashed bg-muted/30"
      }`}
    >
      <Icon className={`mx-auto mb-1 h-4 w-4 ${filled ? "text-primary" : "text-muted-foreground"}`} />
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={`mt-0.5 text-sm font-bold tabular-nums ${filled ? "" : "text-muted-foreground"}`}>
        {value || "--:--"}
      </p>
    </div>
  );
}

function ActionButton({
  label,
  icon: Icon,
  tone,
  disabled,
  onClick,
}: {
  label: string;
  icon: typeof LogIn;
  tone: "success" | "info" | "warning" | "danger" | "default";
  disabled?: boolean;
  onClick: () => void;
}) {
  const toneCls = {
    success: "bg-emerald-600 hover:bg-emerald-700 text-white",
    info: "bg-sky-600 hover:bg-sky-700 text-white",
    warning: "bg-amber-500 hover:bg-amber-600 text-white",
    danger: "bg-rose-600 hover:bg-rose-700 text-white",
    default: "bg-primary hover:bg-primary/90 text-primary-foreground",
  }[tone];
  return (
    <Button
      onClick={onClick}
      disabled={disabled}
      className={`${toneCls} flex flex-col items-center gap-1 h-auto py-2.5 sm:py-3`}
    >
      <Icon className="h-4 w-4" />
      <span className="text-xs">{label}</span>
    </Button>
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
  icon: typeof LogIn;
  tone: "success" | "info" | "danger" | "warning";
}) {
  const toneCls = {
    success: "bg-emerald-100 text-emerald-700",
    info: "bg-sky-100 text-sky-700",
    danger: "bg-rose-100 text-rose-700",
    warning: "bg-amber-100 text-amber-700",
  }[tone];
  return (
    <Card>
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <div className="min-w-0">
            <p className="text-[10px] sm:text-xs uppercase tracking-wide text-muted-foreground truncate">{label}</p>
            <p className="mt-1 text-xl sm:text-2xl font-bold tabular-nums">{value}</p>
          </div>
          <span className={`flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl shrink-0 ${toneCls}`}>
            <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

function CameraDialog({
  action,
  onClose,
  onCapture,
  isSaving,
}: {
  action: "clockIn" | "clockOut" | "breakStart" | "breakEnd" | "overtimeStart";
  onClose: () => void;
  onCapture: (photo: string, location: string) => void;
  isSaving: boolean;
}) {
  const { data: settings } = useSettings();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [captured, setCaptured] = useState<string | null>(null);
  const [location, setLocation] = useState<string>("");
  const [locStatus, setLocStatus] = useState<"loading" | "ok" | "error">("loading");
  const [camError, setCamError] = useState<string | null>(null);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [officeLoc, setOfficeLoc] = useState<{ lat: number; lng: number; radius: number } | null>(null);
  const [liveClock, setLiveClock] = useState(nowHHMM());
  const [distanceToOffice, setDistanceToOffice] = useState<number | null>(null);

  // Hitung jarak user ke kantor (Haversine formula)
  function calcDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371000; // Earth radius in meters
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLng = ((lng2 - lng1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c);
  }

  // Cek apakah user dalam radius kantor
  const withinRadius = officeLoc && userCoords
    ? distanceToOffice !== null && distanceToOffice <= officeLoc.radius
    : null;

  // Hitung jarak saat kedua coords tersedia (terpisah dari init useEffect untuk hindari closure issue)
  useEffect(() => {
    if (userCoords && officeLoc && officeLoc.lat !== 0 && distanceToOffice === null) {
      const dist = calcDistance(userCoords.lat, userCoords.lng, officeLoc.lat, officeLoc.lng);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDistanceToOffice(dist);
    }
  }, [userCoords, officeLoc, distanceToOffice]);

  // Realtime clock — update every second
  useEffect(() => {
    const timer = setInterval(() => setLiveClock(nowHHMM()), 1000);
    return () => clearInterval(timer);
  }, []);

  const actionLabel: Record<typeof action, string> = {
    clockIn: "Clock In",
    clockOut: "Clock Out",
    breakStart: "Break Start",
    breakEnd: "Break End",
    overtimeStart: "Mulai Lembur",
  };

  useEffect(() => {
    let cancelled = false;

    async function start() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 480 }, height: { ideal: 360 } },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
      } catch {
        setCamError("Tidak dapat mengakses kamera. Pastikan izin kamera diberikan.");
      }
    }
    start();

    // Get location
    if (!navigator.geolocation) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLocStatus("error");
      setLocation("Geolokasi tidak didukung");
    } else {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLocStatus("ok");
          setLocation(`${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}`);
          setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          // Hitung jarak ke kantor jika office location sudah ada
          if (officeLoc && officeLoc.lat !== 0) {
            const dist = calcDistance(pos.coords.latitude, pos.coords.longitude, officeLoc.lat, officeLoc.lng);
            setDistanceToOffice(dist);
          }
        },
        () => {
          setLocStatus("error");
          setLocation("Lokasi tidak tersedia");
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
      );
    }

    // Fetch office location settings
    fetch("/api/portal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "getLocationSettings" }),
    })
      .then((r) => r.json())
      .then((json) => {
        if (json.success && json.data && !cancelled) {
          const officeLat = json.data.lat || 0;
          const officeLng = json.data.lng || 0;
          const officeRadius = json.data.radius || 100;
          setOfficeLoc({ lat: officeLat, lng: officeLng, radius: officeRadius });
          // Jika user coords sudah ada, hitung jarak
          if (userCoords && officeLat !== 0) {
            const dist = calcDistance(userCoords.lat, userCoords.lng, officeLat, officeLng);
            setDistanceToOffice(dist);
          }
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  function handleCapturePhoto() {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 480;
    canvas.height = video.videoHeight || 360;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    // Mirror for selfie view
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    // Use JPEG with 0.5 quality to keep base64 small (Google Sheets cell limit)
    const dataUrl = canvas.toDataURL("image/jpeg", 0.5);
    setCaptured(dataUrl);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
    }
  }

  function handleRetake() {
    setCaptured(null);
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "user" } })
      .then((stream) => {
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      })
      .catch(() => setCamError("Tidak dapat mengakses kamera."));
  }

  // Cek apakah foto & lokasi wajib berdasarkan settings admin
  const photoRequired = settings?.face_recognition === "true" || settings?.face_recognition === "TRUE";
  const locationRequired = settings?.location_tracking === "true" || settings?.location_tracking === "TRUE";

  // Validasi sebelum submit: foto & lokasi wajib jika setting aktif
  function validateBeforeSubmit(): boolean {
    if (photoRequired && camError) {
      toast.error("Verifikasi foto wajib — kamera tidak dapat diakses. Izinkan akses kamera di browser Anda.");
      return false;
    }
    if (locationRequired && locStatus !== "ok") {
      toast.error("Tracking lokasi wajib — lokasi Anda tidak terdeteksi. Aktifkan izin lokasi di browser Anda.");
      return false;
    }
    // Cek radius: jika di luar radius kantor, tolak
    if (officeLoc && officeLoc.lat !== 0 && withinRadius === false) {
      toast.error(`Anda di luar radius kantor! Jarak ${distanceToOffice}m, radius absensi ${officeLoc.radius}m. Mendekatilah ke kantor.`);
      return false;
    }
    return true;
  }

  // One-click capture + confirm: ambil foto dan langsung submit
  function handleCaptureAndConfirm() {
    // Validasi: jika foto wajib tapi kamera error, atau lokasi wajib tapi belum terdeteksi
    if (photoRequired && camError) {
      toast.error("Verifikasi foto wajib — kamera tidak dapat diakses. Izinkan akses kamera di browser Anda.");
      return;
    }
    if (locationRequired && locStatus !== "ok") {
      toast.error("Tracking lokasi wajib — lokasi belum terdeteksi. Tunggu hingga lokasi terdeteksi atau aktifkan izin lokasi.");
      return;
    }
    // Cek radius: jika di luar radius kantor, tolak
    if (officeLoc && officeLoc.lat !== 0 && withinRadius === false) {
      toast.error(`Anda di luar radius kantor! Jarak ${distanceToOffice}m, radius absensi ${officeLoc.radius}m. Mendekatilah ke kantor.`);
      return;
    }
    if (!videoRef.current || !canvasRef.current) {
      toast.error("Kamera belum siap");
      return;
    }
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 480;
    canvas.height = video.videoHeight || 360;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.5);
    // Stop camera stream
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
    }
    // langsung submit dengan foto yang baru diambil
    onCapture(dataUrl, location);
  }

  function handleSubmitCaptured() {
    if (!captured) {
      toast.error("Ambil foto terlebih dahulu");
      return;
    }
    if (!validateBeforeSubmit()) return;
    onCapture(captured, location);
  }

  return (
    <Dialog open onOpenChange={(o) => !o && !isSaving && onClose()}>
      <DialogContent className="sm:max-w-md max-h-[95vh] overflow-y-auto scroll-area-thin">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Fingerprint className="h-5 w-5 text-primary" />
            Verifikasi {actionLabel[action]}
          </DialogTitle>
          <DialogDescription>
            Ambil foto selfie dan pastikan lokasi Anda terdeteksi.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {/* Camera / Preview */}
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-black">
            {camError && !captured ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-white/80 p-4 text-center">
                <CameraOff className="h-8 w-8" />
                <p className="text-xs">{camError}</p>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setCamError(null);
                    navigator.mediaDevices
                      .getUserMedia({ video: { facingMode: "user" } })
                      .then((stream) => {
                        streamRef.current = stream;
                        if (videoRef.current) {
                          videoRef.current.srcObject = stream;
                          videoRef.current.play().catch(() => {});
                        }
                      })
                      .catch(() => setCamError("Gagal mengakses kamera."));
                  }}
                >
                  Coba lagi
                </Button>
              </div>
            ) : captured ? (
              <img src={captured} alt="Foto verifikasi" className="h-full w-full object-cover" />
            ) : (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="h-full w-full object-cover scale-x-[-1]"
              />
            )}
            <canvas ref={canvasRef} className="hidden" />
          </div>

          {/* Location */}
          <div className="flex items-center gap-2 rounded-lg border bg-muted/30 px-3 py-2 text-sm">
            <MapPin className="h-4 w-4 text-muted-foreground shrink-0" />
            {locStatus === "loading" ? (
              <span className="text-muted-foreground">Mendeteksi lokasi...</span>
            ) : locStatus === "ok" ? (
              <span className="font-mono text-xs">{location}</span>
            ) : (
              <span className="text-amber-600 text-xs">{location}</span>
            )}
          </div>

          {/* Radius check notification — muncul otomatis saat lokasi & office terdeteksi */}
          {locStatus === "ok" && officeLoc && officeLoc.lat !== 0 && distanceToOffice !== null && (
            <div className={`flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm border ${
              withinRadius
                ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400"
                : "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/30 dark:text-rose-400"
            }`}>
              <MapPin className={`h-4 w-4 shrink-0 ${withinRadius ? "text-emerald-500" : "text-rose-500"}`} />
              {withinRadius ? (
                <span><strong>Anda berada di area kantor</strong></span>
              ) : (
                <span><strong>Anda di luar area kantor</strong></span>
              )}
            </div>
          )}

          {/* Loading state: menghitung jarak ke kantor (office location sudah ada tapi belum terhitung) */}
          {locStatus === "ok" && officeLoc && officeLoc.lat !== 0 && distanceToOffice === null && (
            <div className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm border bg-muted/30 text-muted-foreground">
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
              <span>Menghitung jarak ke kantor...</span>
            </div>
          )}

          {/* Jika office location belum diset oleh admin */}
          {locStatus === "ok" && officeLoc && officeLoc.lat === 0 && (
            <div className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm border bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400">
              <MapPin className="h-4 w-4 shrink-0" />
              <span>Lokasi kantor belum diset oleh admin. Hubungi admin untuk mengatur lokasi absensi.</span>
            </div>
          )}

          {/* Map preview (OpenStreetMap via Leaflet) */}
          {locStatus === "ok" && userCoords && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                <MapPin className="h-3 w-3" /> Peta Lokasi
              </p>
              <LocationMap
                userLat={userCoords.lat}
                userLng={userCoords.lng}
                officeLat={officeLoc?.lat}
                officeLng={officeLoc?.lng}
                radius={officeLoc?.radius}
                className="h-44 w-full rounded-lg overflow-hidden border"
              />
              {officeLoc && officeLoc.lat !== 0 && distanceToOffice !== null && (
                <p className={`text-[11px] font-medium ${withinRadius ? "text-emerald-600" : "text-rose-600"}`}>
                  {withinRadius
                    ? "Anda berada di area kantor"
                    : "Anda di luar area kantor"}
                </p>
              )}
            </div>
          )}

          {/* Actions — One-click capture + confirm (lebih ringkas) */}
          {!captured ? (
            <Button
              onClick={handleCaptureAndConfirm}
              className="w-full"
              disabled={!!camError || isSaving || locStatus === "loading"}
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Menyimpan...
                </>
              ) : (
                <>
                  <Camera className="h-4 w-4" /> Ambil Foto & Konfirmasi {actionLabel[action]}
                </>
              )}
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleRetake} className="flex-1" disabled={isSaving}>
                Ambil Ulang
              </Button>
              <Button onClick={handleSubmitCaptured} className="flex-1" disabled={isSaving}>
                {isSaving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Menyimpan...
                  </>
                ) : (
                  `Konfirmasi ${actionLabel[action]}`
                )}
              </Button>
            </div>
          )}
        </div>

        <DialogFooter>
          <p className="text-xs text-muted-foreground text-center w-full">
            <span className="font-mono font-semibold tabular-nums text-primary">{liveClock}</span> WIB · Foto & lokasi disimpan sebagai bukti absensi.
          </p>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
