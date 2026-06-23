"use client";

import { useState } from "react";
import { Clock, Plus, Pencil, Trash2, Sunrise, Sun, Moon, Calendar } from "lucide-react";
import {
  useShifts,
  useAddShift,
  useUpdateShift,
  useDeleteShift,
} from "@/hooks/use-portal";
import { PageHeader, LoadingState, EmptyState } from "../shared";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
import type { Shift } from "@/lib/types";

function shiftIcon(name: string) {
  const n = name?.toLowerCase() || "";
  if (n.includes("pagi")) return Sunrise;
  if (n.includes("siang")) return Sun;
  if (n.includes("malam")) return Moon;
  if (n.includes("libur")) return Calendar;
  return Clock;
}

function shiftColor(name: string) {
  const n = name?.toLowerCase() || "";
  if (n.includes("pagi")) return "bg-amber-100 text-amber-700";
  if (n.includes("siang")) return "bg-sky-100 text-sky-700";
  if (n.includes("malam")) return "bg-indigo-100 text-indigo-700";
  if (n.includes("libur")) return "bg-slate-200 text-slate-600";
  return "bg-primary/10 text-primary";
}

export function ShiftsView() {
  const { data: shifts, isLoading } = useShifts();
  const addMutation = useAddShift();
  const updateMutation = useUpdateShift();
  const deleteMutation = useDeleteShift();

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Shift | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    startTime: "08:00",
    endTime: "17:00",
    date: "",
  });

  function openCreate() {
    setForm({ name: "", startTime: "08:00", endTime: "17:00", date: "" });
    setEditing(null);
    setShowForm(true);
  }

  function openEdit(s: Shift) {
    setForm({
      name: s.name,
      startTime: s.startTime || "08:00",
      endTime: s.endTime || "17:00",
      date: s.date || "",
    });
    setEditing(s);
    setShowForm(true);
  }

  function handleSave() {
    if (!form.name.trim()) {
      toast.error("Nama shift harus diisi");
      return;
    }
    if (editing) {
      updateMutation.mutate(
        { id: editing.id, data: form },
        {
          onSuccess: () => {
            toast.success("Shift diperbarui");
            setShowForm(false);
          },
        }
      );
    } else {
      addMutation.mutate(form, {
        onSuccess: () => {
          toast.success("Shift ditambahkan");
          setShowForm(false);
        },
      });
    }
  }

  function handleDelete() {
    if (!deleteId) return;
    deleteMutation.mutate(deleteId, {
      onSuccess: () => {
        toast.success("Shift dihapus");
        setDeleteId(null);
      },
    });
  }

  // Group shifts: default (no date) first, then date-specific
  const defaultShifts = (shifts ?? []).filter((s) => !s.date);
  const datedShifts = (shifts ?? []).filter((s) => s.date);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manajemen Shift"
        description="Atur definisi shift kerja karyawan"
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" /> Tambah Shift
          </Button>
        }
      />

      {/* Default shifts */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary" /> Shift Default
          </CardTitle>
          <CardDescription>Definisi shift standar yang berlaku setiap hari</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <LoadingState />
          ) : defaultShifts.length === 0 ? (
            <EmptyState
              icon={Clock}
              title="Belum ada shift default"
              description="Tambahkan shift default seperti Pagi, Siang, Malam."
              action={<Button onClick={openCreate}><Plus className="h-4 w-4" /> Tambah Shift</Button>}
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {defaultShifts.map((s) => {
                const Icon = shiftIcon(s.name);
                return (
                  <div key={s.id} className="rounded-xl border bg-card p-4">
                    <div className="flex items-start justify-between">
                      <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${shiftColor(s.name)}`}>
                        <Icon className="h-5 w-5" />
                      </span>
                      <div className="flex gap-1">
                        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(s)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => setDeleteId(s.id)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                    <p className="mt-3 text-base font-semibold">{s.name}</p>
                    <div className="mt-2 flex items-center gap-2 text-sm">
                      <span className="rounded-md bg-muted px-2 py-0.5 font-mono font-medium">{s.startTime}</span>
                      <span className="text-muted-foreground">→</span>
                      <span className="rounded-md bg-muted px-2 py-0.5 font-mono font-medium">{s.endTime}</span>
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                      Durasi: {calcDuration(s.startTime, s.endTime)}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Date-specific shifts */}
      {datedShifts.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Calendar className="h-4 w-4 text-primary" /> Shift Khusus Tanggal
            </CardTitle>
            <CardDescription>Definisi shift untuk tanggal tertentu</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {datedShifts.map((s) => {
                const Icon = shiftIcon(s.name);
                return (
                  <div key={s.id} className="rounded-xl border bg-card p-4">
                    <div className="flex items-start justify-between">
                      <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${shiftColor(s.name)}`}>
                        <Icon className="h-5 w-5" />
                      </span>
                      <div className="flex gap-1">
                        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(s)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => setDeleteId(s.id)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                    <p className="mt-3 text-base font-semibold">{s.name}</p>
                    <p className="text-xs text-muted-foreground">{s.date}</p>
                    <div className="mt-2 flex items-center gap-2 text-sm">
                      <span className="rounded-md bg-muted px-2 py-0.5 font-mono font-medium">{s.startTime}</span>
                      <span className="text-muted-foreground">→</span>
                      <span className="rounded-md bg-muted px-2 py-0.5 font-mono font-medium">{s.endTime}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Form dialog */}
      <Dialog open={showForm} onOpenChange={(o) => !o && !addMutation.isPending && !updateMutation.isPending && setShowForm(false)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Shift" : "Tambah Shift Baru"}</DialogTitle>
            <DialogDescription>
              {editing ? "Perbarui definisi shift." : "Definisikan shift kerja baru."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Nama Shift *</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="contoh: Pagi, Siang, Malam, Libur"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Jam Mulai</Label>
                <Input
                  type="time"
                  value={form.startTime}
                  onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Jam Selesai</Label>
                <Input
                  type="time"
                  value={form.endTime}
                  onChange={(e) => setForm((f) => ({ ...f, endTime: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Tanggal Khusus (opsional)</Label>
              <Input
                type="date"
                value={form.date}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
              />
              <p className="text-xs text-muted-foreground">
                Kosongkan untuk shift default. Isi untuk shift khusus tanggal tertentu.
              </p>
            </div>
            {form.startTime && form.endTime && (
              <div className="rounded-lg bg-muted/30 px-3 py-2 text-sm">
                <span className="text-muted-foreground">Durasi: </span>
                <span className="font-semibold">{calcDuration(form.startTime, form.endTime)}</span>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowForm(false)} disabled={addMutation.isPending || updateMutation.isPending}>
              Batal
            </Button>
            <Button onClick={handleSave} disabled={addMutation.isPending || updateMutation.isPending}>
              {editing ? "Simpan Perubahan" : "Tambah Shift"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus shift ini?</AlertDialogTitle>
            <AlertDialogDescription>
              Shift akan dihapus permanen. Karyawan dengan shift ini akan kehilangan referensi.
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

function calcDuration(start: string, end: string): string {
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  if (isNaN(sh) || isNaN(eh)) return "-";
  let mins = eh * 60 + em - (sh * 60 + sm);
  if (mins < 0) mins += 24 * 60; // overnight
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}j ${m}m`;
}
