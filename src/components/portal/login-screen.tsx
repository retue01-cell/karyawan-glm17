"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Building2, Eye, EyeOff, Loader2, Lock, Mail, ShieldCheck } from "lucide-react";
import { useLogin } from "@/hooks/use-portal";
import { useAuthStore } from "@/store/auth";
import { useSettings } from "@/hooks/use-portal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";

export function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const loginMutation = useLogin();
  const setUser = useAuthStore((s) => s.setUser);
  const { data: settings } = useSettings();

  const companyName = settings?.company_name || "Portal Karyawan";
  const companyLogo = settings?.company_logo;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      toast.error("Email dan password harus diisi");
      return;
    }
    loginMutation.mutate(
      { email: email.trim(), password },
      {
        onSuccess: (user) => {
          setUser(user);
          toast.success(`Selamat datang, ${user.name}!`);
          router.refresh();
        },
        onError: (err: Error) => {
          toast.error(err.message || "Login gagal");
        },
      }
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top decorative band */}
      <div className="h-1.5 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600" />

      <main className="flex-1 grid lg:grid-cols-2">
        {/* Left: brand panel */}
        <div className="relative hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-amber-50 via-orange-50/40 to-background dark:from-amber-950/30 dark:via-orange-950/20 dark:to-background overflow-hidden">
          <div className="absolute -top-24 -right-24 h-80 w-80 rounded-full bg-amber-200/40 dark:bg-amber-500/10 blur-3xl" />
          <div className="absolute bottom-0 -left-24 h-80 w-80 rounded-full bg-orange-200/30 dark:bg-orange-500/10 blur-3xl" />

          <div className="relative flex items-center gap-3">
            {companyLogo ? (
              <img
                src={companyLogo}
                alt={companyName}
                className="h-12 w-12 rounded-xl object-cover ring-2 ring-amber-200"
              />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <Building2 className="h-6 w-6" />
              </div>
            )}
            <div>
              <p className="text-lg font-bold tracking-tight">{companyName}</p>
              <p className="text-xs text-muted-foreground">Portal Karyawan</p>
            </div>
          </div>

          <div className="relative space-y-6">
            <motion.h1
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="text-4xl font-bold leading-tight tracking-tight"
            >
              Kelola Kehadiran &<br />
              <span className="text-primary">Produktivitas</span> dengan Mudah
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 }}
              className="text-muted-foreground max-w-md"
            >
              Absensi real-time, jurnal kerja harian, pengajuan cuti & izin, serta jadwal
              shift — semua dalam satu portal modern.
            </motion.p>

            <motion.ul
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.2 }}
              className="space-y-3 text-sm"
            >
              {[
                "Absensi dengan verifikasi foto & lokasi",
                "Jurnal kerja harian terstruktur",
                "Pengajuan cuti & izin online",
                "Jadwal shift bulanan",
              ].map((item) => (
                <li key={item} className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <ShieldCheck className="h-3.5 w-3.5" />
                  </span>
                  <span className="text-foreground/90 dark:text-foreground/80">{item}</span>
                </li>
              ))}
            </motion.ul>
          </div>

          <p className="relative text-xs text-muted-foreground">
            © {new Date().getFullYear()} {companyName}. Semua hak dilindungi.
          </p>
        </div>

        {/* Right: login form */}
        <div className="flex items-center justify-center p-6 sm:p-12">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="w-full max-w-md"
          >
            <div className="lg:hidden mb-8 flex items-center gap-3">
              {companyLogo ? (
                <img
                  src={companyLogo}
                  alt={companyName}
                  className="h-11 w-11 rounded-xl object-cover ring-2 ring-amber-200"
                />
              ) : (
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                  <Building2 className="h-5 w-5" />
                </div>
              )}
              <div>
                <p className="font-bold">{companyName}</p>
                <p className="text-xs text-muted-foreground">Portal Karyawan</p>
              </div>
            </div>

            <Card className="border-border/60 shadow-sm">
              <CardHeader className="space-y-1 pb-4">
                <CardTitle className="text-2xl">Masuk ke Akun</CardTitle>
                <CardDescription>
                  Gunakan email dan password kantor Anda untuk masuk.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="email"
                        type="email"
                        placeholder="nama@company.com"
                        className="pl-9"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        autoComplete="email"
                        disabled={loginMutation.isPending}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="password">Password</Label>
                      <span className="text-xs text-muted-foreground">Min. 4 karakter</span>
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••"
                        className="pl-9 pr-9"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete="current-password"
                        disabled={loginMutation.isPending}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleSubmit(e as unknown as React.FormEvent);
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                        tabIndex={-1}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={loginMutation.isPending}
                  >
                    {loginMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Memproses...
                      </>
                    ) : (
                      "Masuk"
                    )}
                  </Button>
                </form>

              </CardContent>
            </Card>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
