"use client";

import { useState } from "react";
import {
  FileText,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  Camera,
  ImageIcon,
  Stethoscope,
  Briefcase,
  MapPin,
} from "lucide-react";
import { useAuthStore } from "@/store/auth";
import {
  useIzin,
  useAllIzin,
  useSubmitIzin,
  useApproveIzin,
  useRejectIzin,
  useDeleteIzin,
  useEmployees,
} from "@/hooks/use-portal";
import { formatShortDate, todayYMD } from "@/lib/format";
import { PageHeader, StatusBadge, LoadingState, EmptyState } from "../shared";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import type { Permission } from "@/lib/types";

const IZIN_TYPES: { value: string; label: string; icon: typeof Stethoscope }[] = [
  { value: "sakit", label: "Sakit", icon: Stethoscope },
  { value: "dinas-luar", label: "Dinas Luar", icon: Briefcase },
  { value: "lainnya", label: "Lainnya", icon: FileText },
];

function getIzinLabel(type?: string): string {
  return IZIN_TYPES.find((t) => t.value === type)?.label ?? type ?? "Izin";
}

function getIzinIcon(type?: string) {
  return IZIN_TYPES.find((t) => t.value === type)?.icon ?? FileText;
}

export function PermissionView() {
  const { user } = useAuthStore();
  const isAdmin = user?.role === "admin";
  if (isAdmin) return <AdminIzin />;
  return <KaryawanIzin userId={user!.id} />;
}

function KaryawanIzin({ userId }: { userId: string }) {
  const { user } = useAuthStore();
  const { data: izins, isLoading } = useIzin(userId);
  const submitMutation = useSubmitIzin();
  const deleteMutation = useDeleteIzin();

  const [showForm, setShowForm] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [photoPreview, setPhotoPreview] = useState<{ photo: string; name: string; date: string; type: string; location: string } | null>(null);
  const [form, setForm] = useState({
    type: "sakit",
    date: todayYMD(),
    duration: "1",
    reason: "",
    photo: "",
  });

  function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      toast.error("Ukuran foto maksimal 1.5MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setForm((f) => ({ ...f, photo: reader.result as string }));
    reader.readAsDataURL(file);
  }

  function handleSubmit() {
    if (!form.reason.trim()) {
      toast.error("Alasan izin harus diisi");
      return;
    }
    submitMutation.mutate(
      {
        userId,
        type: form.type,
        typeLabel: getIzinLabel(form.type),
        date: form.date,
        duration: form.duration,
        reason: form.reason.trim(),
        hasAttachment: form.photo ? "true" : "false",
        verificationPhoto: form.photo,
        verificationLocation: "",
        verificationTimestamp: new Date().toISOString(),
      },
      {
        onSuccess: () => {
          toast.success("Pengajuan izin dikirim");
          setShowForm(false);
          setForm({ type: "sakit", date: todayYMD(), duration: "1", reason: "", photo: "" });
        },
        onError: (e: Error) => toast.error(e.message),
      }
    );
  }

  function handleDelete() {
    if (!deleteId) return;
    deleteMutation.mutate(deleteId, {
      onSuccess: () => {
        toast.success("Pengajuan izin dihapus");
        setDeleteId(null);
      },
      onError: (e: Error) => toast.error(e.message),
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pengajuan Izin / Sakit"
        description="Ajukan izin ketidakhadiran harian"
        actions={
          <Button onClick={() => setShowForm(true)}>
            <Plus className="h-4 w-4" /> Ajukan Izin
          </Button>
        }
      />

      {/* Type cards */}
      <div className="grid grid-cols-3 gap-3">
        {IZIN_TYPES.map((t) => {
          const Icon = t.icon;
          const count = (izins ?? []).filter((i) => i.type === t.value).length;
          return (
            <Card key={t.value} className="border-border/60">
              <CardContent className="p-4 text-center">
                <span className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </span>
                <p className="text-xs font-medium">{t.label}</p>
                <p className="text-lg font-bold tabular-nums">{count}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* List */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Riwayat Pengajuan</CardTitle>
          <CardDescription>{izins?.length ?? 0} total pengajuan</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <LoadingState />
          ) : !izins || izins.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="Belum ada pengajuan izin"
              description="Ajukan izin/sakit dan pantau status persetujuannya."
              action={<Button onClick={() => setShowForm(true)}><Plus className="h-4 w-4" /> Ajukan Izin</Button>}
            />
          ) : (
            <div className="max-h-[36rem] overflow-y-auto scroll-area-thin pr-1">
              <div className="space-y-3">
                {izins.map((i) => {
                  const Icon = getIzinIcon(i.type);
                  return (
                    <div key={i.id} className="rounded-lg border bg-card p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <Icon className="h-5 w-5" />
                          </span>
                          <div>
                            <p className="text-sm font-semibold">{i.typeLabel || getIzinLabel(i.type)}</p>
                            <p className="text-xs text-muted-foreground">
                              {formatShortDate(i.date)} · {i.duration} hari
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={i.status} />
                          {i.status === "pending" && (
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 text-destructive hover:text-destructive"
                              onClick={() => setDeleteId(i.id)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </div>
                      {i.reason && (
                        <p className="mt-3 rounded-lg bg-muted/30 p-2.5 text-sm text-foreground/80">
                          {i.reason}
                        </p>
                      )}
                      {i.verificationPhoto && i.verificationPhoto.length > 20 && (
                        <div className="mt-2 flex items-center gap-2 border-t pt-2">
                          <button
                            type="button"
                            className="inline-flex items-center gap-1 rounded-md border bg-background px-2.5 py-1.5 text-xs font-medium hover:bg-accent transition-colors shrink-0 cursor-pointer"
                            onClick={() => {
                              setPhotoPreview({
                                photo: i.verificationPhoto,
                                name: user?.name || "Saya",
                                date: i.date,
                                type: i.typeLabel || getIzinLabel(i.type),
                                location: i.verificationLocation || "",
                              });
                            }}
                          >
                            <Camera className="h-3.5 w-3.5" />
                            <span>Lihat Lampiran</span>
                          </button>
                        </div>
                      )}
                      <p className="mt-2 text-[11px] text-muted-foreground">
                        Diajukan: {new Date(i.appliedAt).toLocaleString("id-ID")}
                      </p>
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
                Lampiran {photoPreview.type}
              </DialogTitle>
              <DialogDescription>
                {photoPreview.name} · {formatShortDate(photoPreview.date)}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-black">
                <img
                  src={photoPreview.photo}
                  alt="Lampiran"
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

      {/* Form dialog */}
      <Dialog open={showForm} onOpenChange={(o) => !o && !submitMutation.isPending && setShowForm(false)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Ajukan Izin / Sakit</DialogTitle>
            <DialogDescription>Isi formulir pengajuan izin di bawah ini.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Jenis Izin</Label>
              <Select value={form.type} onValueChange={(v) => setForm((f) => ({ ...f, type: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {IZIN_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Tanggal</Label>
                <Input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Durasi (hari)</Label>
                <Input
                  type="number"
                  min="1"
                  max="30"
                  value={form.duration}
                  onChange={(e) => setForm((f) => ({ ...f, duration: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Alasan</Label>
              <Textarea
                placeholder="Jelaskan alasan izin..."
                value={form.reason}
                onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-1.5">
                <ImageIcon className="h-4 w-4 text-muted-foreground" /> Lampiran/Surat (opsional)
              </Label>
              <div className="flex items-center gap-3">
                {form.photo ? (
                  <div className="relative">
                    <img src={form.photo} alt="Lampiran" className="h-20 w-20 rounded-lg border object-cover" />
                    <button
                      onClick={() => setForm((f) => ({ ...f, photo: "" }))}
                      className="absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground text-xs"
                    >
                      ×
                    </button>
                  </div>
                ) : (
                  <label className="flex h-20 w-20 cursor-pointer items-center justify-center rounded-lg border border-dashed bg-muted/30 text-muted-foreground hover:bg-muted">
                    <Camera className="h-6 w-6" />
                    <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
                  </label>
                )}
                <p className="text-xs text-muted-foreground">Surat sakit / bukti lainnya. Maks. 1.5MB</p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowForm(false)} disabled={submitMutation.isPending}>
              Batal
            </Button>
            <Button onClick={handleSubmit} disabled={submitMutation.isPending}>
              Kirim Pengajuan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Batalkan pengajuan ini?</AlertDialogTitle>
            <AlertDialogDescription>
              Pengajuan izin yang masih menunggu akan dihapus permanen.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function AdminIzin() {
  const { data: izins, isLoading } = useAllIzin();
  const { data: employees } = useEmployees();
  const approveMutation = useApproveIzin();
  const rejectMutation = useRejectIzin();
  const deleteMutation = useDeleteIzin();

  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [photoPreview, setPhotoPreview] = useState<{ photo: string; name: string; date: string; type: string; location: string } | null>(null);

  const empMap = new Map<string, { name?: string; avatar?: string; department?: string }>();
  (employees ?? []).forEach((e) => empMap.set(String(e.id), e));

  const filtered = (izins ?? []).filter((i) => filter === "all" || i.status === filter);
  const pendingCount = (izins ?? []).filter((i) => i.status === "pending").length;

  function handleApprove(id: string) {
    approveMutation.mutate(id, {
      onSuccess: () => toast.success("Izin disetujui"),
      onError: (e: Error) => toast.error(e.message),
    });
  }
  function handleReject(id: string) {
    rejectMutation.mutate(id, {
      onSuccess: () => toast.success("Izin ditolak"),
      onError: (e: Error) => toast.error(e.message),
    });
  }
  function handleDelete() {
    if (!deleteId) return;
    deleteMutation.mutate(deleteId, {
      onSuccess: () => {
        toast.success("Pengajuan dihapus");
        setDeleteId(null);
      },
      onError: (e: Error) => toast.error(e.message),
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pengajuan Izin / Sakit"
        description={`${pendingCount} pengajuan menunggu persetujuan`}
      />

      <div className="flex flex-wrap gap-2">
        {(["all", "pending", "approved", "rejected"] as const).map((f) => (
          <Button
            key={f}
            variant={filter === f ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter(f)}
          >
            {f === "all" ? "Semua" : f === "pending" ? "Menunggu" : f === "approved" ? "Disetujui" : "Ditolak"}
            <span className="ml-1.5 rounded-full bg-background/50 px-1.5 text-xs">
              {f === "all" ? izins?.length ?? 0 : (izins ?? []).filter((i) => i.status === f).length}
            </span>
          </Button>
        ))}
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <LoadingState />
          ) : filtered.length === 0 ? (
            <div className="p-6">
              <EmptyState icon={FileText} title="Tidak ada pengajuan" />
            </div>
          ) : (
            <div className="max-h-[40rem] overflow-y-auto scroll-area-thin pr-1">
              <div className="divide-y">
                {filtered.map((i) => {
                  const emp = empMap.get(String(i.userId));
                  const Icon = getIzinIcon(i.type);
                  return (
                    <div key={i.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start">
                      <Avatar className="h-10 w-10 border shrink-0">
                        <AvatarImage src={emp?.avatar} alt={emp?.name} />
                        <AvatarFallback className="text-xs bg-primary/10 text-primary">
                          {emp?.name?.charAt(0) ?? "?"}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="flex h-6 w-6 items-center justify-center rounded bg-primary/10 text-primary">
                            <Icon className="h-3.5 w-3.5" />
                          </span>
                          <p className="text-sm font-semibold">{emp?.name ?? `User #${i.userId}`}</p>
                          <StatusBadge status={i.status} />
                        </div>
                        <p className="mt-1 text-sm">
                          <span className="font-medium">{i.typeLabel || getIzinLabel(i.type)}</span>
                          {" · "}
                          {formatShortDate(i.date)} · {i.duration} hari
                        </p>
                        {i.reason && (
                          <p className="mt-1 text-sm text-muted-foreground bg-muted/30 rounded p-2">{i.reason}</p>
                        )}
                        {i.verificationPhoto && i.verificationPhoto.length > 20 && (
                          <div className="mt-2">
                            <button
                              type="button"
                              className="inline-flex items-center gap-1 rounded-md border bg-background px-2.5 py-1.5 text-xs font-medium hover:bg-accent transition-colors shrink-0 cursor-pointer"
                              onClick={() => {
                                setPhotoPreview({
                                  photo: i.verificationPhoto,
                                  name: emp?.name ?? `User #${i.userId}`,
                                  date: i.date,
                                  type: i.typeLabel || getIzinLabel(i.type),
                                  location: i.verificationLocation || "",
                                });
                              }}
                            >
                              <Camera className="h-3.5 w-3.5" />
                              <span>Lihat Lampiran</span>
                            </button>
                          </div>
                        )}
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          Diajukan: {new Date(i.appliedAt).toLocaleString("id-ID")}
                        </p>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        {i.status === "pending" && (
                          <>
                            <Button
                              size="sm"
                              className="bg-emerald-600 hover:bg-emerald-700"
                              onClick={() => handleApprove(i.id)}
                              disabled={approveMutation.isPending}
                            >
                              <CheckCircle2 className="h-4 w-4" /> Setujui
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-rose-600 hover:text-rose-700"
                              onClick={() => handleReject(i.id)}
                              disabled={rejectMutation.isPending}
                            >
                              <XCircle className="h-4 w-4" /> Tolak
                            </Button>
                          </>
                        )}
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 text-destructive"
                          onClick={() => setDeleteId(i.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus pengajuan ini?</AlertDialogTitle>
            <AlertDialogDescription>
              Data pengajuan izin akan dihapus permanen dari sistem.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Photo Preview Dialog */}
      {photoPreview && (
        <Dialog open onOpenChange={(o) => !o && setPhotoPreview(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Camera className="h-5 w-5 text-primary" />
                Lampiran {photoPreview.type}
              </DialogTitle>
              <DialogDescription>
                {photoPreview.name} · {formatShortDate(photoPreview.date)}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-black">
                <img
                  src={photoPreview.photo}
                  alt="Lampiran"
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
