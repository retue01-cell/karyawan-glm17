"use client";

import { useRef, useState } from "react";
import {
  UserCircle,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Save,
  KeyRound,
  Building2,
  Briefcase,
  CalendarDays,
  Shield,
  Camera,
  Loader2,
} from "lucide-react";
import { useAuthStore } from "@/store/auth";
import {
  useEmployeeProfile,
  useChangePassword,
  useUpdateEmail,
  useUpdateAvatar,
} from "@/hooks/use-portal";
import { formatLongDate } from "@/lib/format";
import { PageHeader, LoadingState, StatusBadge } from "../shared";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";

export function AccountView() {
  const { user } = useAuthStore();
  // Admin hanya pakai data dari auth store (bukan dari tabel Employees)
  // Karyawan ambil profile lengkap dari tabel Employees
  const { data: profile, isLoading } = useEmployeeProfile(
    user?.role === "karyawan" ? user?.id : undefined
  );
  const changePasswordMutation = useChangePassword();
  const updateEmailMutation = useUpdateEmail();
  const avatarMutation = useUpdateAvatar();

  const [pwdForm, setPwdForm] = useState({ oldPassword: "", newPassword: "", confirmPassword: "" });
  const [emailForm, setEmailForm] = useState({ newEmail: "", password: "" });
  const [showPwd, setShowPwd] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isAdmin = user?.role === "admin";

  function handleChangePassword() {
    if (!pwdForm.oldPassword || !pwdForm.newPassword) {
      toast.error("Semua field harus diisi");
      return;
    }
    if (pwdForm.newPassword.length < 4) {
      toast.error("Password baru minimal 4 karakter");
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      toast.error("Konfirmasi password tidak cocok");
      return;
    }
    changePasswordMutation.mutate(
      {
        userId: user!.id,
        oldPassword: pwdForm.oldPassword,
        newPassword: pwdForm.newPassword,
      },
      {
        onSuccess: () => {
          toast.success("Password berhasil diubah");
          setPwdForm({ oldPassword: "", newPassword: "", confirmPassword: "" });
        },
        onError: (e: Error) => toast.error(e.message),
      }
    );
  }

  function handleChangeEmail() {
    if (!emailForm.newEmail.trim() || !emailForm.password) {
      toast.error("Email baru dan password harus diisi");
      return;
    }
    if (emailForm.newEmail === user?.email) {
      toast.error("Email baru tidak boleh sama dengan email saat ini");
      return;
    }
    updateEmailMutation.mutate(
      {
        userId: user!.id,
        newEmail: emailForm.newEmail.trim(),
        password: emailForm.password,
      },
      {
        onSuccess: () => {
          toast.success("Email berhasil diubah");
          setEmailForm({ newEmail: "", password: "" });
        },
        onError: (e: Error) => toast.error(e.message),
      }
    );
  }

  function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      toast.error("Ukuran foto maksimal 3MB");
      return;
    }

    // Kompresi gambar via canvas untuk mengurangi ukuran base64
    // (Google Sheets punya limit cell size ~50KB)
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        // Resize ke max 256x256 untuk avatar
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
        // JPEG 0.7 quality untuk ukuran kecil
        const compressed = canvas.toDataURL("image/jpeg", 0.7);

        // Cek ukuran hasil kompresi
        if (compressed.length > 45000) {
          // Jika masih terlalu besar, kompres lagi dengan quality lebih rendah
          const smaller = canvas.toDataURL("image/jpeg", 0.4);
          if (smaller.length > 45000) {
            toast.error("Gambar terlalu besar setelah kompresi. Gunakan gambar lebih kecil.");
            return;
          }
          doUploadAvatar(smaller);
        } else {
          doUploadAvatar(compressed);
        }
      };
      img.onerror = () => toast.error("Gagal memuat gambar");
      img.src = reader.result as string;
    };
    reader.onerror = () => toast.error("Gagal membaca file");
    reader.readAsDataURL(file);
  }

  function doUploadAvatar(avatarBase64: string) {
    avatarMutation.mutate(
      { userId: user!.id, avatar: avatarBase64, role: user!.role },
      {
        onSuccess: () => {
          // Update local auth store avatar agar langsung tampil
          useAuthStore.setState({ user: { ...user!, avatar: avatarBase64 } });
          toast.success("Foto profil berhasil diperbarui");
        },
        onError: (e: Error) => {
          toast.error(e.message || "Gagal mengunggah foto profil");
        },
      }
    );
  }

  // Loading hanya untuk karyawan (admin tidak fetch profile)
  if (!isAdmin && isLoading) return <LoadingState />;

  // Admin pakai data dari auth store; karyawan pakai data dari profile API
  const displayName = isAdmin ? (user?.name || "-") : (profile?.name || user?.name || "-");
  const displayEmail = isAdmin ? (user?.email || "-") : (profile?.email || user?.email || "-");
  const displayAvatar = isAdmin ? (user?.avatar) : (profile?.avatar || user?.avatar);

  return (
    <div className="space-y-6">
      <PageHeader title="Akun Saya" description="Kelola informasi dan keamanan akun Anda" />

      {/* Profile header card with avatar upload */}
      <Card className="overflow-hidden">
        <div className="h-20 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600" />
        <CardContent className="p-6 -mt-10">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <div className="relative shrink-0">
              <Avatar className="h-20 w-20 border-4 border-background">
                <AvatarImage src={displayAvatar} alt={displayName} />
                <AvatarFallback className="bg-primary text-primary-foreground text-2xl font-bold">
                  {displayName.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={avatarMutation.isPending}
                className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md hover:bg-primary/90 transition-colors disabled:opacity-50"
                title="Ganti foto profil"
              >
                {avatarMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Camera className="h-3.5 w-3.5" />
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleAvatarUpload}
              />
            </div>
            <div className="flex-1 min-w-0 pb-1">
              <h2 className="text-xl font-bold">{displayName}</h2>
              <p className="text-sm text-muted-foreground flex items-center gap-1">
                <Mail className="h-3.5 w-3.5" /> {displayEmail}
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium capitalize text-primary">
                  {user?.role}
                </span>
                {profile?.status && <StatusBadge status={profile.status} />}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Profile details + security */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardContent className="p-6 space-y-3">
            <h3 className="text-base font-semibold mb-2">Informasi Profil</h3>
            {!isAdmin && (
              <>
                <ProfileRow icon={Building2} label="Departemen" value={profile?.department} />
                <ProfileRow icon={Briefcase} label="Jabatan" value={profile?.position} />
                <ProfileRow icon={Shield} label="Shift" value={profile?.shift} />
                {profile?.joinDate && (
                  <ProfileRow icon={CalendarDays} label="Bergabung" value={formatLongDate(profile.joinDate)} />
                )}
                {profile?.leaveBalance !== undefined && (
                  <ProfileRow
                    icon={UserCircle}
                    label="Sisa Cuti"
                    value={`${profile.leaveBalance} hari`}
                  />
                )}
              </>
            )}
            {isAdmin && (
              <div className="rounded-lg border bg-muted/30 p-4 text-sm text-muted-foreground">
                <Shield className="inline h-4 w-4 mr-1.5" />
                Akun administrator dengan akses penuh ke sistem.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Security tabs - Ubah Email only for admin */}
        <Card className="lg:col-span-2">
          <CardContent className="p-6">
            {isAdmin ? (
              <Tabs defaultValue="password">
                <TabsList className="w-full justify-start">
                  <TabsTrigger value="password">
                    <KeyRound className="h-4 w-4 mr-1.5" /> Ubah Password
                  </TabsTrigger>
                  <TabsTrigger value="email">
                    <Mail className="h-4 w-4 mr-1.5" /> Ubah Email
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="password" className="mt-4">
                  <PasswordChangeForm
                    pwdForm={pwdForm}
                    setPwdForm={setPwdForm}
                    showPwd={showPwd}
                    setShowPwd={setShowPwd}
                    onSubmit={handleChangePassword}
                    isPending={changePasswordMutation.isPending}
                  />
                </TabsContent>

                <TabsContent value="email" className="mt-4">
                  <EmailChangeForm
                    currentEmail={displayEmail}
                    emailForm={emailForm}
                    setEmailForm={setEmailForm}
                    onSubmit={handleChangeEmail}
                    isPending={updateEmailMutation.isPending}
                  />
                </TabsContent>
              </Tabs>
            ) : (
              <div>
                <h3 className="text-base font-semibold mb-4 flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-primary" /> Ubah Password
                </h3>
                <PasswordChangeForm
                  pwdForm={pwdForm}
                  setPwdForm={setPwdForm}
                  showPwd={showPwd}
                  setShowPwd={setShowPwd}
                  onSubmit={handleChangePassword}
                  isPending={changePasswordMutation.isPending}
                />
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function PasswordChangeForm({
  pwdForm,
  setPwdForm,
  showPwd,
  setShowPwd,
  onSubmit,
  isPending,
}: {
  pwdForm: { oldPassword: string; newPassword: string; confirmPassword: string };
  setPwdForm: React.Dispatch<React.SetStateAction<{ oldPassword: string; newPassword: string; confirmPassword: string }>>;
  showPwd: boolean;
  setShowPwd: (v: boolean) => void;
  onSubmit: () => void;
  isPending: boolean;
}) {
  return (
    <div className="space-y-4 max-w-md">
      <div className="space-y-2">
        <Label>Password Lama</Label>
        <div className="relative">
          <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type={showPwd ? "text" : "password"}
            value={pwdForm.oldPassword}
            onChange={(e) => setPwdForm((f) => ({ ...f, oldPassword: e.target.value }))}
            className="pl-9 pr-9"
            placeholder="••••••"
          />
          <button
            type="button"
            onClick={() => setShowPwd(!showPwd)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          >
            {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>
      <div className="space-y-2">
        <Label>Password Baru</Label>
        <Input
          type={showPwd ? "text" : "password"}
          value={pwdForm.newPassword}
          onChange={(e) => setPwdForm((f) => ({ ...f, newPassword: e.target.value }))}
          placeholder="Min. 4 karakter"
        />
      </div>
      <div className="space-y-2">
        <Label>Konfirmasi Password Baru</Label>
        <Input
          type={showPwd ? "text" : "password"}
          value={pwdForm.confirmPassword}
          onChange={(e) => setPwdForm((f) => ({ ...f, confirmPassword: e.target.value }))}
          placeholder="Ulangi password baru"
        />
      </div>
      <Button onClick={onSubmit} disabled={isPending}>
        <Save className="h-4 w-4" /> Simpan Password Baru
      </Button>
    </div>
  );
}

function EmailChangeForm({
  currentEmail,
  emailForm,
  setEmailForm,
  onSubmit,
  isPending,
}: {
  currentEmail: string;
  emailForm: { newEmail: string; password: string };
  setEmailForm: React.Dispatch<React.SetStateAction<{ newEmail: string; password: string }>>;
  onSubmit: () => void;
  isPending: boolean;
}) {
  return (
    <div className="space-y-4 max-w-md">
      <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-3 text-xs text-amber-800">
        <Shield className="inline h-3.5 w-3.5 mr-1" />
        Untuk keamanan, masukkan password Anda saat ini untuk mengonfirmasi perubahan email.
      </div>
      <div className="space-y-2">
        <Label>Email Saat Ini</Label>
        <Input value={currentEmail} disabled className="bg-muted/50" />
      </div>
      <div className="space-y-2">
        <Label>Email Baru</Label>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="email"
            value={emailForm.newEmail}
            onChange={(e) => setEmailForm((f) => ({ ...f, newEmail: e.target.value }))}
            className="pl-9"
            placeholder="emailbaru@company.com"
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label>Password (Konfirmasi)</Label>
        <Input
          type="password"
          value={emailForm.password}
          onChange={(e) => setEmailForm((f) => ({ ...f, password: e.target.value }))}
          placeholder="Masukkan password Anda"
        />
      </div>
      <Button onClick={onSubmit} disabled={isPending}>
        <Save className="h-4 w-4" /> Simpan Email Baru
      </Button>
    </div>
  );
}

function ProfileRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Building2;
  label: string;
  value?: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2.5">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="truncate text-sm font-medium">{value || "-"}</p>
      </div>
    </div>
  );
}
