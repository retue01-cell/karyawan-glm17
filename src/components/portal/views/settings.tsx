"use client";

import { useEffect, useState } from "react";
import {
  Settings as SettingsIcon,
  Building2,
  Clock,
  MapPin,
  Shield,
  Save,
  Calendar,
  Camera,
} from "lucide-react";
import {
  useSettings,
  useSaveSetting,
  useLocationSettings,
  useSaveLocationSettings,
} from "@/hooks/use-portal";
import { PageHeader, LoadingState } from "../shared";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import type { Settings } from "@/lib/types";

const DAYS = [
  { key: "senin", label: "Senin" },
  { key: "selasa", label: "Selasa" },
  { key: "rabu", label: "Rabu" },
  { key: "kamis", label: "Kamis" },
  { key: "jumat", label: "Jumat" },
  { key: "sabtu", label: "Sabtu" },
  { key: "minggu", label: "Minggu" },
];

export function SettingsView() {
  const { data: settings, isLoading } = useSettings();
  const { data: location } = useLocationSettings();
  const saveSetting = useSaveSetting();
  const saveLocation = useSaveLocationSettings();

  const [form, setForm] = useState<Settings>({});
  const [workingDays, setWorkingDays] = useState<Record<string, boolean>>({});
  const [locForm, setLocForm] = useState({ lat: "0", lng: "0", radius: "100" });

  useEffect(() => {
    if (settings) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setForm(settings);
      try {
        const wd = JSON.parse(settings.working_days || "{}");
        setWorkingDays(wd);
      } catch {
        setWorkingDays({});
      }
    }
  }, [settings]);

  useEffect(() => {
    if (location) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLocForm({
        lat: String(location.lat || 0),
        lng: String(location.lng || 0),
        radius: String(location.radius || 100),
      });
    }
  }, [location]);

  function handleSaveCompany() {
    saveSetting.mutate(
      { key: "company_name", value: form.company_name || "" },
      { onSuccess: () => toast.success("Nama perusahaan disimpan") }
    );
    if (form.company_logo !== undefined) {
      saveSetting.mutate({ key: "company_logo", value: form.company_logo || "" });
    }
  }

  // Upload logo via file → kompresi base64
  function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      toast.error("Ukuran logo maksimal 3MB");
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
        setForm((f) => ({ ...f, company_logo: compressed }));
        toast.success("Logo siap disimpan. Klik Simpan untuk menerapkan.");
      };
      img.onerror = () => toast.error("Gagal memuat gambar");
      img.src = reader.result as string;
    };
    reader.onerror = () => toast.error("Gagal membaca file");
    reader.readAsDataURL(file);
  }

  function handleSaveAttendance() {
    const keys: (keyof Settings)[] = [
      "late_tolerance",
      "early_in_threshold",
      "diligent_threshold",
      "outside_tolerance",
      "default_leave_balance",
    ];
    keys.forEach((k) => {
      if (form[k] !== undefined) {
        saveSetting.mutate({ key: k, value: String(form[k]) });
      }
    });
    toast.success("Pengaturan absensi disimpan");
  }

  function handleSaveWorkingDays() {
    saveSetting.mutate(
      { key: "working_days", value: JSON.stringify(workingDays) },
      { onSuccess: () => toast.success("Hari kerja disimpan") }
    );
  }

  function handleSaveToggles() {
    saveSetting.mutate({
      key: "face_recognition",
      value: form.face_recognition === "true" || form.face_recognition === "TRUE" ? "true" : "false",
    });
    saveSetting.mutate({
      key: "location_tracking",
      value: form.location_tracking === "true" || form.location_tracking === "TRUE" ? "true" : "false",
    });
    toast.success("Pengaturan keamanan disimpan");
  }

  function handleSaveLocation() {
    const lat = parseFloat(locForm.lat);
    const lng = parseFloat(locForm.lng);
    const radius = parseInt(locForm.radius, 10);
    if (isNaN(lat) || isNaN(lng) || isNaN(radius)) {
      toast.error("Koordinat dan radius harus angka valid");
      return;
    }
    saveLocation.mutate(
      { lat, lng, radius },
      {
        onSuccess: () => toast.success("Lokasi kantor disimpan"),
        onError: (e: Error) => toast.error(e.message),
      }
    );
  }

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      toast.error("Geolokasi tidak didukung browser ini");
      return;
    }
    toast.info("Mendeteksi lokasi Anda...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocForm((f) => ({
          ...f,
          lat: pos.coords.latitude.toFixed(6),
          lng: pos.coords.longitude.toFixed(6),
        }));
        toast.success("Lokasi terdeteksi");
      },
      () => toast.error("Gagal mendeteksi lokasi"),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  if (isLoading || !settings) return <LoadingState />;

  const bool = (v?: string) => v === "true" || v === "TRUE";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pengaturan Sistem"
        description="Konfigurasi aplikasi portal karyawan"
      />

      <Tabs defaultValue="company">
        <TabsList className="w-full justify-start overflow-x-auto">
          <TabsTrigger value="company"><Building2 className="h-4 w-4 mr-1.5" /> Perusahaan</TabsTrigger>
          <TabsTrigger value="attendance"><Clock className="h-4 w-4 mr-1.5" /> Absensi</TabsTrigger>
          <TabsTrigger value="schedule"><Calendar className="h-4 w-4 mr-1.5" /> Hari Kerja</TabsTrigger>
          <TabsTrigger value="security"><Shield className="h-4 w-4 mr-1.5" /> Keamanan</TabsTrigger>
          <TabsTrigger value="location"><MapPin className="h-4 w-4 mr-1.5" /> Lokasi</TabsTrigger>
        </TabsList>

        {/* Company */}
        <TabsContent value="company">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Informasi Perusahaan</CardTitle>
              <CardDescription>Data perusahaan yang ditampilkan di aplikasi</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 max-w-xl">
              <div className="space-y-2">
                <Label>Nama Perusahaan</Label>
                <Input
                  value={form.company_name || ""}
                  onChange={(e) => setForm((f) => ({ ...f, company_name: e.target.value }))}
                  placeholder="PT. Contoh Perusahaan"
                />
              </div>
              <div className="space-y-2">
                <Label>Logo Perusahaan</Label>
                <div className="flex items-center gap-3">
                  {form.company_logo ? (
                    <div className="relative">
                      <img src={form.company_logo} alt="Logo" className="h-16 w-16 rounded-lg object-cover border-2" />
                      <button
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, company_logo: "" }))}
                        className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground text-xs"
                      >
                        ×
                      </button>
                    </div>
                  ) : (
                    <label className="flex h-16 w-16 cursor-pointer items-center justify-center rounded-lg border-2 border-dashed bg-muted/30 text-muted-foreground hover:bg-muted">
                      <Camera className="h-5 w-5" />
                      <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
                    </label>
                  )}
                  <p className="text-xs text-muted-foreground">Upload foto logo (maks 3MB, dikompres otomatis) atau masukkan URL di bawah</p>
                </div>
                <Input
                  value={form.company_logo || ""}
                  onChange={(e) => setForm((f) => ({ ...f, company_logo: e.target.value }))}
                  placeholder="https://... (URL logo) atau upload foto di atas"
                />
              </div>
              <Button onClick={handleSaveCompany} disabled={saveSetting.isPending}>
                <Save className="h-4 w-4" /> Simpan
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Attendance */}
        <TabsContent value="attendance">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Pengaturan Absensi</CardTitle>
              <CardDescription>Toleransi dan ambang batas status kehadiran</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 max-w-xl">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Toleransi Terlambat (menit)</Label>
                  <Input
                    type="number"
                    value={form.late_tolerance || ""}
                    onChange={(e) => setForm((f) => ({ ...f, late_tolerance: e.target.value }))}
                  />
                  <p className="text-xs text-muted-foreground">Maks. telat untuk "On Time"</p>
                </div>
                <div className="space-y-2">
                  <Label>Ambang Early In (menit)</Label>
                  <Input
                    type="number"
                    value={form.early_in_threshold || ""}
                    onChange={(e) => setForm((f) => ({ ...f, early_in_threshold: e.target.value }))}
                  />
                  <p className="text-xs text-muted-foreground">Lebih awal dari ini = Early In</p>
                </div>
                <div className="space-y-2">
                  <Label>Ambang Rajin (menit)</Label>
                  <Input
                    type="number"
                    value={form.diligent_threshold || ""}
                    onChange={(e) => setForm((f) => ({ ...f, diligent_threshold: e.target.value }))}
                  />
                  <p className="text-xs text-muted-foreground">Lebih awal dari ini = Rajin</p>
                </div>
                <div className="space-y-2">
                  <Label>Toleransi Outside (menit)</Label>
                  <Input
                    type="number"
                    value={form.outside_tolerance || ""}
                    onChange={(e) => setForm((f) => ({ ...f, outside_tolerance: e.target.value }))}
                  />
                  <p className="text-xs text-muted-foreground">Toleransi lembur sebelum "Outside"</p>
                </div>
                <div className="space-y-2">
                  <Label>Default Sisa Cuti (hari)</Label>
                  <Input
                    type="number"
                    value={form.default_leave_balance || ""}
                    onChange={(e) => setForm((f) => ({ ...f, default_leave_balance: e.target.value }))}
                  />
                  <p className="text-xs text-muted-foreground">Sisa cuti default karyawan baru</p>
                </div>
              </div>
              <Button onClick={handleSaveAttendance} disabled={saveSetting.isPending}>
                <Save className="h-4 w-4" /> Simpan Pengaturan
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Working days */}
        <TabsContent value="schedule">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Hari Kerja</CardTitle>
              <CardDescription>Pilih hari yang termasuk hari kerja</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 max-w-xl">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {DAYS.map((d) => (
                  <div
                    key={d.key}
                    className={`flex items-center justify-between rounded-lg border p-3 ${
                      workingDays[d.key] ? "border-primary/30 bg-primary/5" : ""
                    }`}
                  >
                    <Label htmlFor={`wd-${d.key}`} className="cursor-pointer">{d.label}</Label>
                    <Switch
                      id={`wd-${d.key}`}
                      checked={!!workingDays[d.key]}
                      onCheckedChange={(v) => setWorkingDays((w) => ({ ...w, [d.key]: v }))}
                    />
                  </div>
                ))}
              </div>
              <Button onClick={handleSaveWorkingDays} disabled={saveSetting.isPending}>
                <Save className="h-4 w-4" /> Simpan Hari Kerja
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security */}
        <TabsContent value="security">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Pengaturan Keamanan</CardTitle>
              <CardDescription>Kontrol verifikasi absensi</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 max-w-xl">
              <div className="flex items-center justify-between rounded-lg border p-4">
                <div>
                  <p className="text-sm font-medium">Verifikasi Foto</p>
                  <p className="text-xs text-muted-foreground">Wajibkan foto saat absensi</p>
                </div>
                <Switch
                  checked={bool(form.face_recognition)}
                  onCheckedChange={(v) =>
                    setForm((f) => ({ ...f, face_recognition: v ? "true" : "false" }))
                  }
                />
              </div>
              <div className="flex items-center justify-between rounded-lg border p-4">
                <div>
                  <p className="text-sm font-medium">Tracking Lokasi</p>
                  <p className="text-xs text-muted-foreground">Wajibkan lokasi GPS saat absensi</p>
                </div>
                <Switch
                  checked={bool(form.location_tracking)}
                  onCheckedChange={(v) =>
                    setForm((f) => ({ ...f, location_tracking: v ? "true" : "false" }))
                  }
                />
              </div>
              <Button onClick={handleSaveToggles} disabled={saveSetting.isPending}>
                <Save className="h-4 w-4" /> Simpan
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Location */}
        <TabsContent value="location">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Lokasi Kantor</CardTitle>
              <CardDescription>
                Tentukan titik koordinat kantor dan radius absensi yang diizinkan
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 max-w-xl">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Latitude</Label>
                  <Input
                    type="text"
                    value={locForm.lat}
                    onChange={(e) => setLocForm((f) => ({ ...f, lat: e.target.value }))}
                    placeholder="-6.123456"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Longitude</Label>
                  <Input
                    type="text"
                    value={locForm.lng}
                    onChange={(e) => setLocForm((f) => ({ ...f, lng: e.target.value }))}
                    placeholder="106.123456"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Radius Absensi (meter)</Label>
                <Input
                  type="number"
                  value={locForm.radius}
                  onChange={(e) => setLocForm((f) => ({ ...f, radius: e.target.value }))}
                  placeholder="100"
                />
                <p className="text-xs text-muted-foreground">
                  Karyawan harus berada dalam radius ini dari titik kantor untuk absensi
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={useCurrentLocation}>
                  <MapPin className="h-4 w-4" /> Gunakan Lokasi Saya
                </Button>
                <Button onClick={handleSaveLocation} disabled={saveLocation.isPending}>
                  <Save className="h-4 w-4" /> Simpan Lokasi
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="flex items-center gap-2 rounded-lg border border-dashed bg-muted/20 p-4 text-xs text-muted-foreground">
        <SettingsIcon className="h-4 w-4 shrink-0" />
        <p>
          Perubahan pengaturan langsung tersimpan ke database Google Sheets dan berlaku
          seketika untuk seluruh pengguna.
        </p>
      </div>
    </div>
  );
}
