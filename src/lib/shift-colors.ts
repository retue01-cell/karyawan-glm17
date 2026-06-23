/**
 * Standard warna shift & status untuk dipakai global di seluruh web app.
 * Digunakan di: schedule.tsx, attendance.tsx, dashboard.tsx, reports.tsx, dll.
 *
 * Palet warna (pastel lembut, kontras tetap jelas):
 * - Pagi       = oranye pastel
 * - Siang      = biru lembut
 * - Malam      = ungu lembut
 * - Libur      = hijau mint
 * - Cuti       = pink pastel
 * - Izin/Sakit = merah muda desaturasi
 * - Dinas Luar = kuning lembut
 */

export interface ShiftColorStyle {
  /** Background + text + border untuk kotak/badge */
  box: string;
  /** Warna text saja (untuk teks inline) */
  text: string;
  /** Warna solid (untuk dot/indikator) */
  solid: string;
}

/**
 * Ambil style warna berdasarkan nama shift/status.
 * Mendukung: Pagi, Siang, Malam, Libur, Cuti, Izin, Sakit, Dinas Luar
 */
export function getShiftColorStyle(name: string): ShiftColorStyle {
  const n = (name || "").toLowerCase();
  // Pagi = oranye pastel
  if (n.includes("pagi"))
    return {
      box: "bg-orange-100 text-orange-800 border-orange-300",
      text: "text-orange-600",
      solid: "bg-orange-400",
    };
  // Siang = biru lembut
  if (n.includes("siang"))
    return {
      box: "bg-sky-100 text-sky-800 border-sky-300",
      text: "text-sky-600",
      solid: "bg-sky-400",
    };
  // Malam = ungu lembut
  if (n.includes("malam"))
    return {
      box: "bg-violet-100 text-violet-800 border-violet-300",
      text: "text-violet-600",
      solid: "bg-violet-400",
    };
  // Libur = hijau mint
  if (n.includes("libur"))
    return {
      box: "bg-emerald-100 text-emerald-800 border-emerald-300",
      text: "text-emerald-600",
      solid: "bg-emerald-400",
    };
  // Cuti = pink pastel
  if (n.includes("cuti") || n.includes("tahunan") || n.includes("besar") || n.includes("menikah") || n.includes("melahirkan") || n.includes("duka") || n.includes("haji") || n.includes("penting") || n.includes("bersama"))
    return {
      box: "bg-pink-100 text-pink-800 border-pink-300",
      text: "text-pink-600",
      solid: "bg-pink-400",
    };
  // Izin/Sakit = merah muda desaturasi (rose muted)
  if (n.includes("sakit") || n.includes("izin"))
    return {
      box: "bg-rose-100 text-rose-700 border-rose-200",
      text: "text-rose-500",
      solid: "bg-rose-300",
    };
  // Dinas Luar = kuning lembut
  if (n.includes("dinas"))
    return {
      box: "bg-yellow-100 text-yellow-800 border-yellow-300",
      text: "text-yellow-600",
      solid: "bg-yellow-400",
    };
  // Default = muted
  return {
    box: "bg-muted text-muted-foreground border-border",
    text: "text-muted-foreground",
    solid: "bg-muted-foreground",
  };
}

/** Ambil huruf singkatan shift (P/S/M/L/C/I/S/D) */
export function getShiftShort(name: string): string {
  const n = (name || "").toLowerCase();
  if (n.includes("pagi")) return "P";
  if (n.includes("siang")) return "S";
  if (n.includes("malam")) return "M";
  if (n.includes("libur")) return "L";
  if (n.includes("cuti")) return "C";
  // Sakit, Izin, Dinas Luar, dan semua unsur izin → gunakan "I"
  if (n.includes("sakit") || n.includes("izin") || n.includes("dinas") || n.includes("lainnya")) return "I";
  return n.charAt(0).toUpperCase() || "-";
}

/** Cek apakah shift = Libur */
export function isLiburShift(name: string): boolean {
  return (name || "").toLowerCase().includes("libur");
}

/** Cek apakah status = Cuti */
export function isCutiStatus(name: string): boolean {
  const n = (name || "").toLowerCase();
  return n.includes("cuti") || n.includes("tahunan") || n.includes("menikah") || n.includes("melahirkan") || n.includes("duka") || n.includes("haji") || n.includes("penting") || n.includes("besar") || n.includes("bersama");
}

/** Cek apakah status = Izin/Sakit/Dinas */
export function isIzinStatus(name: string): boolean {
  const n = (name || "").toLowerCase();
  return n.includes("izin") || n.includes("sakit") || n.includes("dinas");
}
