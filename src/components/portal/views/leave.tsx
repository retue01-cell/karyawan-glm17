"use client";

import { useState } from "react";
import {
  Palmtree,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  Clock,
  CalendarRange,
} from "lucide-react";
import { useAuthStore } from "@/store/auth";
import {
  useLeaves,
  useAllLeaves,
  useSubmitLeave,
  useApproveLeave,
  useRejectLeave,
  useDeleteLeave,
  useEmployeeProfile,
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
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import type { Leave } from "@/lib/types";

const LEAVE_TYPES: { value: string; label: string }[] = [
  { value: "tahunan", label: "Cuti Tahunan" },
  { value: "besar", label: "Cuti Besar" },
  { value: "bersama", label: "Cuti Bersama" },
  { value: "menikah", label: "Cuti Menikah" },
  { value: "melahirkan", label: "Cuti Melahirkan" },
  { value: "duka", label: "Cuti Duka" },
  { value: "haji", label: "Cuti Haji/Umroh" },
  { value: "penting", label: "Cuti Penting" },
];

function getLeaveLabel(type?: string): string {
  return LEAVE_TYPES.find((t) => t.value === type)?.label ?? type ?? "Cuti";
}

function daysBetween(start: string, end: string): number {
  const s = new Date(start + "T00:00:00");
  const e = new Date(end + "T00:00:00");
  if (isNaN(s.getTime()) || isNaN(e.getTime())) return 0;
  return Math.floor((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)) + 1;
}

export function LeaveView() {
  const { user } = useAuthStore();
  const isAdmin = user?.role === "admin";
  if (isAdmin) return <AdminLeaves />;
  return <KaryawanLeaves userId={user!.id} />;
}

function KaryawanLeaves({ userId }: { userId: string }) {
  const { data: leaves, isLoading } = useLeaves(userId);
  const { data: profile } = useEmployeeProfile(userId);
  const submitMutation = useSubmitLeave();
  const deleteMutation = useDeleteLeave();

  const [showForm, setShowForm] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({
    type: "tahunan",
    startDate: todayYMD(),
    endDate: todayYMD(),
    reason: "",
  });

  const leaveBalance = Number(profile?.leaveBalance ?? 12);
  const pendingDays = (leaves ?? [])
    .filter((l) => l.status === "pending")
    .reduce((sum, l) => sum + daysBetween(l.startDate, l.endDate), 0);

  function handleSubmit() {
    if (form.endDate < form.startDate) {
      toast.error("Tanggal akhir harus setelah tanggal mulai");
      return;
    }
    if (!form.reason.trim()) {
      toast.error("Alasan cuti harus diisi");
      return;
    }
    const duration = daysBetween(form.startDate, form.endDate);
    if (form.type === "tahunan" && duration > leaveBalance - pendingDays) {
      toast.error(`Sisa cuti tidak mencukupi. Tersisa ${leaveBalance - pendingDays} hari.`);
      return;
    }
    submitMutation.mutate(
      {
        userId,
        type: form.type,
        typeLabel: getLeaveLabel(form.type),
        startDate: form.startDate,
        endDate: form.endDate,
        duration,
        reason: form.reason.trim(),
      },
      {
        onSuccess: () => {
          toast.success("Pengajuan cuti dikirim");
          setShowForm(false);
          setForm({ type: "tahunan", startDate: todayYMD(), endDate: todayYMD(), reason: "" });
        },
        onError: (e: Error) => toast.error(e.message),
      }
    );
  }

  function handleDelete() {
    if (!deleteId) return;
    deleteMutation.mutate(deleteId, {
      onSuccess: () => {
        toast.success("Pengajuan cuti dihapus");
        setDeleteId(null);
      },
      onError: (e: Error) => toast.error(e.message),
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pengajuan Cuti"
        description="Ajukan dan pantau status cuti Anda"
        actions={
          <Button onClick={() => setShowForm(true)}>
            <Plus className="h-4 w-4" /> Ajukan Cuti
          </Button>
        }
      />

      {/* Balance cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="border-primary/20">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Sisa Cuti</p>
              <p className="mt-1 text-3xl font-bold text-primary">{leaveBalance}</p>
              <p className="text-xs text-muted-foreground">hari</p>
            </div>
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Palmtree className="h-6 w-6" />
            </span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Sedang Diajukan</p>
              <p className="mt-1 text-3xl font-bold text-amber-600">{pendingDays}</p>
              <p className="text-xs text-muted-foreground">hari menunggu</p>
            </div>
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <Clock className="h-6 w-6" />
            </span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Total Pengajuan</p>
              <p className="mt-1 text-3xl font-bold">{leaves?.length ?? 0}</p>
              <p className="text-xs text-muted-foreground">riwayat cuti</p>
            </div>
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
              <CalendarRange className="h-6 w-6" />
            </span>
          </CardContent>
        </Card>
      </div>

      {/* List */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Riwayat Pengajuan</CardTitle>
          <CardDescription>{leaves?.length ?? 0} total pengajuan</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <LoadingState />
          ) : !leaves || leaves.length === 0 ? (
            <EmptyState
              icon={Palmtree}
              title="Belum ada pengajuan cuti"
              description="Ajukan cuti Anda dan pantau status persetujuannya di sini."
              action={<Button onClick={() => setShowForm(true)}><Plus className="h-4 w-4" /> Ajukan Cuti Pertama</Button>}
            />
          ) : (
            <ScrollArea className="max-h-[36rem] pr-3 scroll-area-thin">
              <div className="space-y-3">
                {leaves.map((l) => (
                  <div key={l.id} className="rounded-lg border bg-card p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                          <Palmtree className="h-5 w-5" />
                        </span>
                        <div>
                          <p className="text-sm font-semibold">{l.typeLabel || getLeaveLabel(l.type)}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatShortDate(l.startDate)} - {formatShortDate(l.endDate)} ·{" "}
                            {l.duration} hari
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={l.status} />
                        {l.status === "pending" && (
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                            onClick={() => setDeleteId(l.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                    {l.reason && (
                      <p className="mt-3 rounded-lg bg-muted/30 p-2.5 text-sm text-foreground/80">
                        {l.reason}
                      </p>
                    )}
                    <p className="mt-2 text-[11px] text-muted-foreground">
                      Diajukan: {new Date(l.appliedAt).toLocaleString("id-ID")}
                    </p>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      {/* Submit dialog */}
      <Dialog open={showForm} onOpenChange={(o) => !o && !submitMutation.isPending && setShowForm(false)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Ajukan Cuti</DialogTitle>
            <DialogDescription>Isi formulir pengajuan cuti di bawah ini.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Jenis Cuti</Label>
              <Select value={form.type} onValueChange={(v) => setForm((f) => ({ ...f, type: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {LEAVE_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Tanggal Mulai</Label>
                <Input
                  type="date"
                  value={form.startDate}
                  onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Tanggal Akhir</Label>
                <Input
                  type="date"
                  value={form.endDate}
                  min={form.startDate}
                  onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
                />
              </div>
            </div>
            <div className="rounded-lg bg-muted/30 px-3 py-2 text-sm">
              <span className="text-muted-foreground">Durasi: </span>
              <span className="font-semibold">{daysBetween(form.startDate, form.endDate)} hari</span>
              {form.type === "tahunan" && (
                <span className="text-muted-foreground"> · Sisa setelah disetujui: {Math.max(0, leaveBalance - pendingDays - daysBetween(form.startDate, form.endDate))} hari</span>
              )}
            </div>
            <div className="space-y-2">
              <Label>Alasan Cuti</Label>
              <Textarea
                placeholder="Jelaskan alasan pengajuan cuti..."
                value={form.reason}
                onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
                rows={3}
              />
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
              Pengajuan cuti yang masih menunggu akan dihapus permanen.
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

function AdminLeaves() {
  const { data: leaves, isLoading } = useAllLeaves();
  const { data: employees } = useEmployees();
  const approveMutation = useApproveLeave();
  const rejectMutation = useRejectLeave();
  const deleteMutation = useDeleteLeave();

  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const empMap = new Map<string, { name?: string; avatar?: string; department?: string }>();
  (employees ?? []).forEach((e) => empMap.set(String(e.id), e));

  const filtered = (leaves ?? []).filter((l) => filter === "all" || l.status === filter);
  const pendingCount = (leaves ?? []).filter((l) => l.status === "pending").length;

  function handleApprove(id: string) {
    approveMutation.mutate(id, {
      onSuccess: () => toast.success("Cuti disetujui"),
      onError: (e: Error) => toast.error(e.message),
    });
  }
  function handleReject(id: string) {
    rejectMutation.mutate(id, {
      onSuccess: () => toast.success("Cuti ditolak"),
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
        title="Pengajuan Cuti"
        description={`${pendingCount} pengajuan menunggu persetujuan`}
      />

      {/* Filter tabs */}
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
              {f === "all" ? leaves?.length ?? 0 : (leaves ?? []).filter((l) => l.status === f).length}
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
              <EmptyState icon={Palmtree} title="Tidak ada pengajuan" />
            </div>
          ) : (
            <ScrollArea className="max-h-[40rem] pr-3 scroll-area-thin">
              <div className="divide-y">
                {filtered.map((l) => {
                  const emp = empMap.get(String(l.userId));
                  return (
                    <div key={l.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start">
                      <Avatar className="h-10 w-10 border shrink-0">
                        <AvatarImage src={emp?.avatar} alt={emp?.name} />
                        <AvatarFallback className="text-xs bg-primary/10 text-primary">
                          {emp?.name?.charAt(0) ?? "?"}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold">{emp?.name ?? `User #${l.userId}`}</p>
                          {emp?.department && (
                            <span className="text-xs text-muted-foreground">· {emp.department}</span>
                          )}
                          <StatusBadge status={l.status} />
                        </div>
                        <p className="mt-1 text-sm">
                          <span className="font-medium">{l.typeLabel || getLeaveLabel(l.type)}</span>
                          {" · "}
                          {formatShortDate(l.startDate)} - {formatShortDate(l.endDate)} · {l.duration} hari
                        </p>
                        {l.reason && (
                          <p className="mt-1 text-sm text-muted-foreground bg-muted/30 rounded p-2">{l.reason}</p>
                        )}
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          Diajukan: {new Date(l.appliedAt).toLocaleString("id-ID")}
                        </p>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        {l.status === "pending" && (
                          <>
                            <Button
                              size="sm"
                              variant="default"
                              className="bg-emerald-600 hover:bg-emerald-700"
                              onClick={() => handleApprove(l.id)}
                              disabled={approveMutation.isPending}
                            >
                              <CheckCircle2 className="h-4 w-4" /> Setujui
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-rose-600 hover:text-rose-700"
                              onClick={() => handleReject(l.id)}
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
                          onClick={() => setDeleteId(l.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus pengajuan ini?</AlertDialogTitle>
            <AlertDialogDescription>
              Data pengajuan cuti akan dihapus permanen dari sistem.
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
