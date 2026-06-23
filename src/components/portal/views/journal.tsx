"use client";

import { useState } from "react";
import {
  BookOpen,
  Plus,
  Calendar,
  Trash2,
  Edit2,
  Lightbulb,
  Target,
  AlertCircle,
  ListChecks,
  ImageIcon,
  Save,
  Search,
} from "lucide-react";
import { useAuthStore } from "@/store/auth";
import {
  useJournals,
  useAllJournals,
  useSaveJournal,
  useDeleteJournal,
  useEmployees,
} from "@/hooks/use-portal";
import { formatLongDate, formatShortDate, todayYMD } from "@/lib/format";
import { PageHeader, LoadingState, EmptyState } from "../shared";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import type { Journal } from "@/lib/types";

const emptyJournal = {
  tasks: "",
  achievements: "",
  obstacles: "",
  plan: "",
  photo: "",
};

export function JournalView() {
  const { user } = useAuthStore();
  const isAdmin = user?.role === "admin";

  if (isAdmin) {
    return <AdminJournals />;
  }
  return <KaryawanJournals userId={user!.id} />;
}

function KaryawanJournals({ userId }: { userId: string }) {
  const { data: journals, isLoading } = useJournals(userId);
  const saveMutation = useSaveJournal();
  const deleteMutation = useDeleteJournal();

  const [editing, setEditing] = useState<Journal | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyJournal);
  const [editDate, setEditDate] = useState<string>(todayYMD());

  const today = todayYMD();
  const todayJournal = journals?.find((j) => j.date === today);

  function openCreate() {
    if (todayJournal) {
      openEdit(todayJournal);
      return;
    }
    setForm(emptyJournal);
    setEditDate(today);
    setEditing(null);
    setCreating(true);
  }

  function openEdit(j: Journal) {
    setForm({
      tasks: j.tasks || "",
      achievements: j.achievements || "",
      obstacles: j.obstacles || "",
      plan: j.plan || "",
      photo: j.photo || "",
    });
    setEditDate(j.date);
    setEditing(j);
    setCreating(true);
  }

  function handleSave() {
    if (!form.tasks.trim()) {
      toast.error("Daftar tugas harus diisi");
      return;
    }
    saveMutation.mutate(
      {
        id: editing?.id,
        userId,
        date: editDate,
        ...form,
      },
      {
        onSuccess: () => {
          toast.success(editing ? "Jurnal diperbarui" : "Jurnal disimpan");
          setCreating(false);
          setEditing(null);
        },
        onError: (e: Error) => toast.error(e.message),
      }
    );
  }

  function handleDelete() {
    if (!deleteId) return;
    deleteMutation.mutate(deleteId, {
      onSuccess: () => {
        toast.success("Jurnal dihapus");
        setDeleteId(null);
      },
      onError: (e: Error) => toast.error(e.message),
    });
  }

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

  return (
    <div className="space-y-6">
      <PageHeader
        title="Jurnal Kerja"
        description={formatLongDate(today)}
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" /> {todayJournal ? "Edit Jurnal Hari Ini" : "Tulis Jurnal"}
          </Button>
        }
      />

      {/* Today status */}
      <Card className={todayJournal ? "border-emerald-200 bg-emerald-50/40" : "border-amber-200 bg-amber-50/30"}>
        <CardContent className="p-5 flex items-center gap-3">
          {todayJournal ? (
            <>
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <BookOpen className="h-5 w-5" />
              </span>
              <div className="flex-1">
                <p className="text-sm font-semibold text-emerald-800">Jurnal hari ini sudah diisi</p>
                <p className="text-xs text-emerald-700">Terakhir diperbarui {todayJournal.updatedAt ? new Date(todayJournal.updatedAt).toLocaleString("id-ID") : "-"}</p>
              </div>
              <Button variant="outline" size="sm" onClick={() => openEdit(todayJournal)}>
                <Edit2 className="h-4 w-4" /> Edit
              </Button>
            </>
          ) : (
            <>
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                <BookOpen className="h-5 w-5" />
              </span>
              <div className="flex-1">
                <p className="text-sm font-semibold text-amber-800">Jurnal hari ini belum diisi</p>
                <p className="text-xs text-amber-700">Dokumentasikan pekerjaan Anda hari ini.</p>
              </div>
              <Button size="sm" onClick={openCreate}>
                <Plus className="h-4 w-4" /> Isi Sekarang
              </Button>
            </>
          )}
        </CardContent>
      </Card>

      {/* History */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Riwayat Jurnal</CardTitle>
          <CardDescription>{journals?.length ?? 0} total jurnal</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <LoadingState />
          ) : !journals || journals.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="Belum ada jurnal"
              description="Mulai dokumentasikan pekerjaan harian Anda dengan menulis jurnal pertama."
              action={<Button onClick={openCreate}><Plus className="h-4 w-4" /> Tulis Jurnal Pertama</Button>}
            />
          ) : (
            <ScrollArea className="max-h-[36rem] pr-3 scroll-area-thin">
              <div className="space-y-3">
                {journals.map((j) => (
                  <div key={j.id} className="rounded-lg border bg-card p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                          <Calendar className="h-4 w-4" />
                        </span>
                        <div>
                          <p className="text-sm font-semibold">{formatLongDate(j.date)}</p>
                          {j.updatedAt && (
                            <p className="text-[11px] text-muted-foreground">
                              Diperbarui {new Date(j.updatedAt).toLocaleString("id-ID")}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => openEdit(j)}>
                          <Edit2 className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          onClick={() => setDeleteId(j.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <JournalField icon={ListChecks} label="Tugas" value={j.tasks} />
                      <JournalField icon={Target} label="Capaian" value={j.achievements} />
                      <JournalField icon={AlertCircle} label="Hambatan" value={j.obstacles} />
                      <JournalField icon={Lightbulb} label="Rencana Besok" value={j.plan} />
                    </div>
                    {j.photo && (
                      <div className="mt-3">
                        <img
                          src={j.photo}
                          alt="Lampiran jurnal"
                          className="h-24 w-auto rounded-lg border object-cover"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit dialog */}
      <Dialog open={creating} onOpenChange={(o) => !o && !saveMutation.isPending && setCreating(false)}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Jurnal" : "Tulis Jurnal Baru"}</DialogTitle>
            <DialogDescription>{formatLongDate(editDate)}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="flex items-center gap-1.5">
                <ListChecks className="h-4 w-4 text-primary" /> Tugas Hari Ini
              </Label>
              <Textarea
                placeholder="Apa saja yang Anda kerjakan hari ini?"
                value={form.tasks}
                onChange={(e) => setForm((f) => ({ ...f, tasks: e.target.value }))}
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-1.5">
                <Target className="h-4 w-4 text-emerald-600" /> Capaian
              </Label>
              <Textarea
                placeholder="Hasil atau pencapaian hari ini..."
                value={form.achievements}
                onChange={(e) => setForm((f) => ({ ...f, achievements: e.target.value }))}
                rows={2}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label className="flex items-center gap-1.5">
                  <AlertCircle className="h-4 w-4 text-amber-500" /> Hambatan
                </Label>
                <Textarea
                  placeholder="Kendala yang dihadapi..."
                  value={form.obstacles}
                  onChange={(e) => setForm((f) => ({ ...f, obstacles: e.target.value }))}
                  rows={2}
                />
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-1.5">
                  <Lightbulb className="h-4 w-4 text-sky-600" /> Rencana Besok
                </Label>
                <Textarea
                  placeholder="Rencana kerja besok..."
                  value={form.plan}
                  onChange={(e) => setForm((f) => ({ ...f, plan: e.target.value }))}
                  rows={2}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-1.5">
                <ImageIcon className="h-4 w-4 text-muted-foreground" /> Lampiran Foto (opsional)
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
                    <ImageIcon className="h-6 w-6" />
                    <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
                  </label>
                )}
                <p className="text-xs text-muted-foreground">Maks. 1.5MB · JPG/PNG</p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreating(false)} disabled={saveMutation.isPending}>
              Batal
            </Button>
            <Button onClick={handleSave} disabled={saveMutation.isPending}>
              <Save className="h-4 w-4" /> {editing ? "Simpan Perubahan" : "Simpan Jurnal"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus jurnal ini?</AlertDialogTitle>
            <AlertDialogDescription>
              Tindakan ini tidak dapat dibatalkan. Jurnal akan dihapus permanen.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive hover:bg-destructive/90"
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function AdminJournals() {
  const { data: journals, isLoading } = useAllJournals();
  const { data: employees } = useEmployees();
  const deleteMutation = useDeleteJournal();
  const [filterEmp, setFilterEmp] = useState("all");
  const [search, setSearch] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const empMap = new Map<string, { name?: string; avatar?: string; department?: string }>();
  (employees ?? []).forEach((e) => empMap.set(String(e.id), e));

  const filtered = (journals ?? []).filter((j) => {
    const matchEmp = filterEmp === "all" || String(j.userId) === filterEmp;
    const emp = empMap.get(String(j.userId));
    const matchSearch = !search ||
      emp?.name?.toLowerCase().includes(search.toLowerCase()) ||
      j.date.includes(search);
    return matchEmp && matchSearch;
  });

  function handleDelete() {
    if (!deleteId) return;
    deleteMutation.mutate(deleteId, {
      onSuccess: () => {
        toast.success("Jurnal berhasil dihapus");
        setDeleteId(null);
      },
      onError: (e: Error) => toast.error(e.message),
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Jurnal Karyawan" description={`${journals?.length ?? 0} total jurnal`} />

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-base">Semua Jurnal</CardTitle>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Cari nama/tanggal..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 w-full sm:w-48"
                />
              </div>
              <Select value={filterEmp} onValueChange={setFilterEmp}>
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="Semua karyawan" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Karyawan</SelectItem>
                  {(employees ?? []).map((e) => (
                    <SelectItem key={e.id} value={String(e.id)}>
                      {e.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <LoadingState />
          ) : filtered.length === 0 ? (
            <EmptyState icon={BookOpen} title="Belum ada jurnal" />
          ) : (
            <ScrollArea className="max-h-[40rem] pr-3 scroll-area-thin">
              <div className="space-y-3">
                {filtered.slice(0, 50).map((j) => {
                  const emp = empMap.get(String(j.userId));
                  return (
                    <div key={j.id} className="rounded-lg border bg-card p-4">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8 border shrink-0">
                          <AvatarImage src={emp?.avatar} alt={emp?.name} />
                          <AvatarFallback className="text-xs bg-primary/10 text-primary">
                            {emp?.name?.charAt(0) ?? "?"}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{emp?.name ?? `User #${j.userId}`}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatShortDate(j.date)}{emp?.department ? ` · ${emp.department}` : ""}
                          </p>
                        </div>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 text-destructive hover:text-destructive shrink-0 relative z-10"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteId(j.id);
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                      <div className="mt-3 grid gap-2 sm:grid-cols-2 text-sm">
                        {j.tasks && <JournalField compact icon={ListChecks} label="Tugas" value={j.tasks} />}
                        {j.achievements && <JournalField compact icon={Target} label="Capaian" value={j.achievements} />}
                        {j.obstacles && <JournalField compact icon={AlertCircle} label="Hambatan" value={j.obstacles} />}
                        {j.plan && <JournalField compact icon={Lightbulb} label="Rencana" value={j.plan} />}
                      </div>
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      {/* Delete confirm dialog */}
      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus jurnal ini?</AlertDialogTitle>
            <AlertDialogDescription>
              Jurnal karyawan ini akan dihapus permanen dari database. Tindakan ini tidak dapat dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive hover:bg-destructive/90"
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? "Menghapus..." : "Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function JournalField({
  icon: Icon,
  label,
  value,
  compact,
}: {
  icon: typeof ListChecks;
  label: string;
  value?: string;
  compact?: boolean;
}) {
  if (!value) return null;
  return (
    <div className={compact ? "" : "rounded-lg bg-muted/30 p-3"}>
      <p className={`flex items-center gap-1.5 font-medium ${compact ? "text-xs uppercase tracking-wide text-muted-foreground mb-1" : "text-xs mb-1"}`}>
        <Icon className="h-3.5 w-3.5" /> {label}
      </p>
      <p className={`text-sm whitespace-pre-wrap ${compact ? "" : "text-foreground/90"}`}>{value}</p>
    </div>
  );
}
