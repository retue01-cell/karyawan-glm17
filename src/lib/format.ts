// Date / time formatting helpers for Portal Karyawan (Asia/Jakarta)

const MONTHS_ID = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

const DAYS_ID = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

/** Format YYYY-MM-DD -> "Senin, 12 Januari 2026" */
export function formatLongDate(dateStr?: string): string {
  if (!dateStr) return "-";
  const d = parseDate(dateStr);
  if (!d) return dateStr;
  return `${DAYS_ID[d.getDay()]}, ${d.getDate()} ${MONTHS_ID[d.getMonth()]} ${d.getFullYear()}`;
}

/** Format YYYY-MM-DD -> "12 Jan 2026" */
export function formatShortDate(dateStr?: string): string {
  if (!dateStr) return "-";
  const d = parseDate(dateStr);
  if (!d) return dateStr;
  return `${d.getDate()} ${MONTHS_ID[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`;
}

/** Format YYYY-MM-DD -> "12/01/2026" */
export function formatNumericDate(dateStr?: string): string {
  if (!dateStr) return "-";
  const d = parseDate(dateStr);
  if (!d) return dateStr;
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${d.getFullYear()}`;
}

/** Current date in YYYY-MM-DD (Jakarta) */
export function todayYMD(): string {
  return toYMD(new Date());
}

/** Convert Date -> YYYY-MM-DD using local time */
export function toYMD(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

/** Parse YYYY-MM-DD (or similar) into a Date (local midnight) */
export function parseDate(value?: string | Date | null): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  const str = String(value).trim();
  // ISO yyyy-MM-dd or yyyy/MM/dd
  const m = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (m) {
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }
  // dd-MM-yyyy or dd/MM/yyyy
  const m2 = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (m2) {
    return new Date(Number(m2[3]), Number(m2[2]) - 1, Number(m2[1]));
  }
  const parsed = new Date(str);
  return isNaN(parsed.getTime()) ? null : parsed;
}

/** Format ISO timestamp -> "12 Jan 2026, 08:35" */
export function formatDateTime(iso?: string): string {
  if (!iso) return "-";
  const d = parseDate(iso);
  if (!d) return iso;
  return `${formatShortDate(toYMD(d))}, ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

/** Current time HH:MM (local) */
export function nowHHMM(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

/** Get current month as YYYY-MM */
export function currentYearMonth(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/** Days in a given month (1-12) */
export function daysInMonth(year: number, month1to12: number): number {
  return new Date(year, month1to12, 0).getDate();
}

/** Convert ISO/Date to relative time like "2 jam yang lalu" */
export function timeAgo(iso?: string): string {
  if (!iso) return "-";
  const d = parseDate(iso);
  if (!d) return iso;
  const diff = Date.now() - d.getTime();
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return "baru saja";
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} menit yang lalu`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} jam yang lalu`;
  const day = Math.floor(hr / 24);
  if (day < 30) return `${day} hari yang lalu`;
  return formatShortDate(toYMD(d));
}

/**
 * Hitung jumlah hari bolos sejak karyawan bergabung.
 * Bolos = tidak ada clock in selama 24 jam (1 hari) pada hari kerja.
 *
 * @param joinDate - tanggal bergabung karyawan (YYYY-MM-DD)
 * @param attendanceDates - array tanggal absensi yang punya clock in (YYYY-MM-DD)
 * @param workingDays - objek hari kerja { senin: true, selasa: true, ... }
 * @param todayStr - tanggal hari ini (opsional, default today)
 * @returns jumlah hari bolos
 */
export function countBolosDays(
  joinDate: string,
  attendanceDates: string[],
  workingDays?: Record<string, boolean>,
  todayStr?: string
): number {
  const today = todayStr || todayYMD();
  const start = parseDate(joinDate);
  const end = parseDate(today);
  if (!start || !end) return 0;

  // Set hari kerja default (Senin-Jumat) jika tidak ada
  const wd = workingDays || { senin: true, selasa: true, rabu: true, kamis: true, jumat: true, sabtu: false, minggu: false };
  const dayKeyMap = ["minggu", "senin", "selasa", "rabu", "kamis", "jumat", "sabtu"];

  // Buat set dari attendance dates untuk lookup cepat
  const attSet = new Set(attendanceDates);

  let bolosCount = 0;
  const cursor = new Date(start);
  cursor.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);

  while (cursor <= end) {
    const dateStr = toYMD(cursor);
    const dow = cursor.getDay();
    const dayKey = dayKeyMap[dow];
    const isWorkingDay = wd[dayKey] !== false; // default true jika tidak ada

    // Jika hari kerja dan tidak ada absensi clock in → bolos
    if (isWorkingDay && !attSet.has(dateStr)) {
      bolosCount++;
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  return bolosCount;
}

/**
 * Cek apakah karyawan dianggap bolos hari ini.
 * Bolos = hari kerja, sudah lewat 24 jam dari jam mulai shift, belum clock in.
 *
 * @param lastClockInDate - tanggal clock in terakhir (YYYY-MM-DD)
 * @param today - tanggal hari ini (YYYY-MM-DD)
 * @param workingDays - objek hari kerja
 * @returns true jika bolos
 */
export function isBolosToday(
  lastClockInDate: string | undefined,
  today: string,
  workingDays?: Record<string, boolean>
): boolean {
  const wd = workingDays || { senin: true, selasa: true, rabu: true, kamis: true, jumat: true, sabtu: false, minggu: false };
  const dayKeyMap = ["minggu", "senin", "selasa", "rabu", "kamis", "jumat", "sabtu"];
  const todayDate = parseDate(today);
  if (!todayDate) return false;
  const dow = todayDate.getDay();
  const dayKey = dayKeyMap[dow];
  const isWorkingDay = wd[dayKey] !== false;

  // Jika bukan hari kerja, tidak dianggap bolos
  if (!isWorkingDay) return false;

  // Jika belum pernah clock in sama sekali, cek sejak joinDate
  // Jika clock in terakhir bukan hari ini → bolos
  if (!lastClockInDate || lastClockInDate !== today) {
    return true;
  }
  return false;
}
