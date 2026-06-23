"use client";

import { useState } from "react";
import {
  Users,
  Plus,
  Search,
  Pencil,
  Trash2,
  Mail,
  Building2,
  Briefcase,
  Clock,
  CalendarDays,
  Palmtree,
  Camera,
} from "lucide-react";
import {
  useEmployees,
  useAddEmployee,
  useUpdateEmployee,
  useDeleteEmployee,
  useShifts,
  useUpdateLeaveBalance,
} from "@/hooks/use-portal";
import { formatShortDate } from "@/lib/format";
import { PageHeader, StatusBadge, LoadingState, EmptyState } from "../shared";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import type { Employee } from "@/lib/types";

const DEPARTMENTS = ["IT", "HR", "Finance", "Marketing", "Operations", "Sales", "Produksi"];

interface FormState {
  name: string;
  email: string;
  password: string;
  department: string;
  position: string;
  shift: string;
  status: string;
  joinDate: string;
  leaveBalance: string;
  avatar: string;
}

const emptyForm: FormState = {
  name: "",
  email: "",
  password: "",
  department: "IT",
  position: "",
  shift: "Pagi",
  status: "active",
  joinDate: new Date().toISOString().slice(0, 10),
  leaveBalance: "12",
  avatar: "",
};

export function EmployeesView() {
  const { data: employees, isLoading } = useEmployees();
  const { data: shifts } = useShifts();
  const addMutation = useAddEmployee();
  const updateMutation = useUpdateEmployee();
  const deleteMutation = useDeleteEmployee();
  const balanceMutation = useUpdateLeaveBalance();

  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("all");
  const [shiftFilter, setShiftFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"name-asc" | "name-desc" | "joinDate-asc" | "joinDate-desc">("name-asc");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [balanceEdit, setBalanceEdit] = useState<{ id: string; name: string; value: string } | null>(null);

  const shiftNames = Array.from(new Set([...(shifts ?? []).map((s) => s.name), "Pagi", "Siang", "Malam", "Libur"]));

  const filtered = (employees ?? []).filter((e) => {
    const matchSearch =
      !search ||
      e.name.toLowerCase().includes(search.toLowerCase()) ||
      e.email.toLowerCase().includes(search.toLowerCase()) ||
      e.position.toLowerCase().includes(search.toLowerCase());
    const matchDept = deptFilter === "all" || e.department === deptFilter;
    const matchShift = shiftFilter === "all" || e.shift === shiftFilter;
    return matchSearch && matchDept && matchShift;
  });

  // Sort berdasarkan pilihan user
  const sorted = [...filtered].sort((a, b) => {
    switch (sortBy) {
      case "name-asc":
        return a.name.localeCompare(b.name);
      case "name-desc":
        return b.name.localeCompare(a.name);
      case "joinDate-asc":
        return (a.joinDate || "").localeCompare(b.joinDate || "");
      case "joinDate-desc":
        return (b.joinDate || "").localeCompare(a.joinDate || "");
      default:
        return 0;
    }
  });

  function openCreate() {
    setForm(emptyForm);
    setEditing(null);
    setShowForm(true);
  }

  function openEdit(emp: Employee) {
    setForm({
      name: emp.name || "",
      email: emp.email || "",
      password: "", // don't prefill password
      department: emp.department || "IT",
      position: emp.position || "",
      shift: emp.shift || "Pagi",
      status: emp.status || "active",
      joinDate: emp.joinDate || new Date().toISOString().slice(0, 10),
      leaveBalance: String(emp.leaveBalance ?? "12"),
      avatar: emp.avatar || "",
    });
    setEditing(emp);
    setShowForm(true);
  }

  // Kompresi gambar avatar via canvas (sama seperti di account.tsx)
  function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      toast.error("Ukuran foto maksimal 3MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const maxDim = 256;
        let { width, height } = img;
        if (width > height) {
          if (width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          }
        } else {
          if (height > maxDim) {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          toast.error("Gagal memproses gambar");
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        let compressed = canvas.toDataURL("image/jpeg", 0.7);
        if (compressed.length > 45000) {
          compressed = canvas.toDataURL("image/jpeg", 0.4);
          if (compressed.length > 45000) {
            toast.error("Gambar terlalu besar. Gunakan gambar lebih kecil.");
            return;
          }
        }
        setForm((f) => ({ ...f, avatar: compressed }));
      };
      img.onerror = () => toast.error("Gagal memuat gambar");
      img.src = reader.result as string;
    };
    reader.onerror = () => toast.error("Gagal membaca file");
    reader.readAsDataURL(file);
  }

  function handleSave() {
    if (!form.name.trim() || !form.email.trim()) {
      toast.error("Nama dan email harus diisi");
      return;
    }
    if (!editing && !form.password.trim()) {
      toast.error("Password wajib diisi untuk karyawan baru");
      return;
    }
    const payload: Partial<Employee> & { name: string; email: string; password: string } = {
      name: form.name.trim(),
      email: form.email.trim(),
      password: form.password,
      department: form.department,
      position: form.position,
      shift: form.shift,
      status: form.status,
      joinDate: form.joinDate,
      leaveBalance: Number(form.leaveBalance) || 0,
      avatar: form.avatar || "",
    };
    if (editing) {
      // Don't send empty password on update
      if (!payload.password) delete payload.password;
      updateMutation.mutate(
        { id: editing.id, data: payload },
        {
          onSuccess: () => {
            toast.success("Data karyawan diperbarui");
            setShowForm(false);
          },
        }
      );
    } else {
      addMutation.mutate(payload, {
        onSuccess: () => {
          toast.success("Karyawan baru ditambahkan");
          setShowForm(false);
        },
      });
    }
  }

  function handleDelete() {
    if (!deleteId) return;
    deleteMutation.mutate(deleteId, {
      onSuccess: () => setDeleteId(null),
    });
  }

  function handleSaveBalance() {
    if (!balanceEdit) return;
    const val = Number(balanceEdit.value);
    if (isNaN(val) || val < 0) {
      toast.error("Jumlah cuti tidak valid");
      return;
    }
    balanceMutation.mutate(
      { userId: balanceEdit.id, leaveBalance: val },
      {
        onSuccess: () => {
          toast.success("Sisa cuti diperbarui");
          setBalanceEdit(null);
        },
      }
    );
  }

  const stats = {
    total: employees?.length ?? 0,
    active: (employees ?? []).filter((e) => e.status === "active").length,
    onLeave: (employees ?? []).filter((e) => e.status === "on-leave").length,
    inactive: (employees ?? []).filter((e) => e.status === "inactive").length,
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manajemen Karyawan"
        description={`${stats.total} karyawan terdaftar`}
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" /> Tambah Karyawan
          </Button>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <MiniStat label="Total" value={stats.total} tone="primary" />
        <MiniStat label="Aktif" value={stats.active} tone="success" />
        <MiniStat label="Cuti" value={stats.onLeave} tone="warning" />
        <MiniStat label="Nonaktif" value={stats.inactive} tone="default" />
      </div>

      {/* Search & filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Cari nama, email, atau jabatan..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={deptFilter} onValueChange={setDeptFilter}>
          <SelectTrigger className="w-full sm:w-44">
            <SelectValue placeholder="Departemen" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Departemen</SelectItem>
            {DEPARTMENTS.map((d) => (
              <SelectItem key={d} value={d}>{d}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={shiftFilter} onValueChange={setShiftFilter}>
          <SelectTrigger className="w-full sm:w-40">
            <SelectValue placeholder="Shift" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Shift</SelectItem>
            {shiftNames.map((s) => (
              <SelectItem key={s} value={s}>{s}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={sortBy} onValueChange={(v) => setSortBy(v as typeof sortBy)}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Urutkan" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="name-asc">Nama (A-Z)</SelectItem>
            <SelectItem value="name-desc">Nama (Z-A)</SelectItem>
            <SelectItem value="joinDate-asc">Bergabung (Terlama)</SelectItem>
            <SelectItem value="joinDate-desc">Bergabung (Terbaru)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* List */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <LoadingState />
          ) : sorted.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={Users}
                title="Tidak ada karyawan"
                description="Belum ada karyawan yang cocok dengan filter."
                action={<Button onClick={openCreate}><Plus className="h-4 w-4" /> Tambah Karyawan</Button>}
              />
            </div>
          ) : (
            <div className="max-h-[40rem] overflow-y-auto scroll-area-thin">
              <div className="divide-y">
                {sorted.map((emp) => (
                  <div key={emp.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center hover:bg-muted/30 transition-colors">
                    <Avatar className="h-11 w-11 border shrink-0">
                      <AvatarImage src={emp.avatar} alt={emp.name} />
                      <AvatarFallback className="bg-primary/10 text-primary text-sm font-semibold">
                        {emp.name?.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold truncate">{emp.name}</p>
                        <StatusBadge status={emp.status} />
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1 truncate"><Mail className="h-3 w-3 shrink-0" />{emp.email}</span>
                        <span className="flex items-center gap-1"><Building2 className="h-3 w-3 shrink-0" />{emp.department || "-"}</span>
                        <span className="flex items-center gap-1"><Briefcase className="h-3 w-3 shrink-0" />{emp.position || "-"}</span>
                        <span className="flex items-center gap-1"><Clock className="h-3 w-3 shrink-0" />Shift {emp.shift || "-"}</span>
                        <span className="flex items-center gap-1"><CalendarDays className="h-3 w-3 shrink-0" />{formatShortDate(emp.joinDate)}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setBalanceEdit({ id: emp.id, name: emp.name, value: String(emp.leaveBalance ?? "12") })}
                      >
                        <Palmtree className="h-3.5 w-3.5" />
                        <span className="ml-1 tabular-nums">{emp.leaveBalance ?? "-"}</span>
                      </Button>
                      <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => openEdit(emp)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        onClick={() => setDeleteId(emp.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit dialog */}
      <Dialog open={showForm} onOpenChange={(o) => !o && !addMutation.isPending && !updateMutation.isPending && setShowForm(false)}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Karyawan" : "Tambah Karyawan Baru"}</DialogTitle>
            <DialogDescription>
              {editing ? "Perbarui data karyawan." : "Isi data karyawan baru di bawah ini."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Nama Lengkap *</Label>
                <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Nama karyawan" />
              </div>
              <div className="space-y-2">
                <Label>Email *</Label>
                <Input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="email@company.com" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>{editing ? "Password (kosongkan jika tidak diubah)" : "Password *"}</Label>
              <Input type="text" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} placeholder="Min. 4 karakter" />
            </div>
            {/* Foto Profil */}
            <div className="space-y-2">
              <Label>Foto Profil (opsional)</Label>
              <div className="flex items-center gap-3">
                {form.avatar ? (
                  <div className="relative">
                    <img src={form.avatar} alt="Foto" className="h-16 w-16 rounded-full border-2 border-border object-cover" />
                    <button
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, avatar: "" }))}
                      className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground text-xs"
                    >
                      ×
                    </button>
                  </div>
                ) : (
                  <label className="flex h-16 w-16 cursor-pointer items-center justify-center rounded-full border-2 border-dashed bg-muted/30 text-muted-foreground hover:bg-muted">
                    <Camera className="h-5 w-5" />
                    <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
                  </label>
                )}
                <p className="text-xs text-muted-foreground">Upload foto (maks 3MB, akan dikompres otomatis)</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Departemen</Label>
                <Select value={form.department} onValueChange={(v) => setForm((f) => ({ ...f, department: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {DEPARTMENTS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Jabatan</Label>
                <Input value={form.position} onChange={(e) => setForm((f) => ({ ...f, position: e.target.value }))} placeholder="Jabatan" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Shift</Label>
                <Select value={form.shift} onValueChange={(v) => setForm((f) => ({ ...f, shift: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {shiftNames.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm((f) => ({ ...f, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Aktif</SelectItem>
                    <SelectItem value="on-leave">Cuti</SelectItem>
                    <SelectItem value="inactive">Nonaktif</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Tanggal Bergabung</Label>
                <Input type="date" value={form.joinDate} onChange={(e) => setForm((f) => ({ ...f, joinDate: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>Sisa Cuti (hari)</Label>
                <Input type="number" min="0" value={form.leaveBalance} onChange={(e) => setForm((f) => ({ ...f, leaveBalance: e.target.value }))} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowForm(false)} disabled={addMutation.isPending || updateMutation.isPending}>
              Batal
            </Button>
            <Button onClick={handleSave} disabled={addMutation.isPending || updateMutation.isPending}>
              {editing ? "Simpan Perubahan" : "Tambah Karyawan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Balance edit dialog */}
      <Dialog open={!!balanceEdit} onOpenChange={(o) => !o && !balanceMutation.isPending && setBalanceEdit(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Atur Sisa Cuti</DialogTitle>
            <DialogDescription>{balanceEdit?.name}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Label>Jumlah Cuti (hari)</Label>
            <Input
              type="number"
              min="0"
              value={balanceEdit?.value ?? ""}
              onChange={(e) => setBalanceEdit((b) => (b ? { ...b, value: e.target.value } : b))}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBalanceEdit(null)}>Batal</Button>
            <Button onClick={handleSaveBalance} disabled={balanceMutation.isPending}>Simpan</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus karyawan ini?</AlertDialogTitle>
            <AlertDialogDescription>
              Data karyawan akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.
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

function MiniStat({ label, value, tone }: { label: string; value: number; tone: "primary" | "success" | "warning" | "default" }) {
  const toneCls = {
    primary: "text-primary",
    success: "text-emerald-600",
    warning: "text-amber-600",
    default: "text-muted-foreground",
  }[tone];
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className={`mt-1 text-2xl font-bold tabular-nums ${toneCls}`}>{value}</p>
      </CardContent>
    </Card>
  );
}
