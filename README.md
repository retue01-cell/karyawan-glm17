# Portal Karyawan

Sistem manajemen kehadiran dan produktivitas karyawan berbasis web yang modern. Dibangun dengan **Next.js 16**, **TypeScript**, **Tailwind CSS**, dan **shadcn/ui** di frontend, serta **Google Apps Script** dengan **Google Sheets** sebagai database backend.

## Fitur Utama

### Untuk Karyawan
- **Dashboard** — Ringkasan status kehadiran hari ini & statistik personal
- **Absensi** — Clock in/out dengan verifikasi foto (kamera) & lokasi GPS
- **Jurnal Kerja** — Dokumentasi tugas, capaian, hambatan, dan rencana harian
- **Pengajuan Cuti** — Ajukan cuti tahunan, besar, menikah, dll. dengan monitoring sisa cuti
- **Pengajuan Izin/Sakit** — Ajukan izin harian dengan lampiran surat
- **Jadwal Shift** — Lihat jadwal shift bulanan personal
- **Akun Saya** — Ubah password & email

### Untuk Admin
- **Dashboard** — Ringkasan operasional: kehadiran, pengajuan pending, statistik
- **Manajemen Karyawan** — CRUD karyawan, atur sisa cuti
- **Manajemen Shift** — Definisikan shift (Pagi/Siang/Malam) dengan jam & toleransi
- **Jadwal Shift Bulanan** — Grid kalender untuk mengatur shift seluruh karyawan
- **Rekap Laporan** — Rekap absensi, jurnal, cuti, izin dengan filter tanggal & export CSV
- **Pengaturan Sistem** — Konfigurasi perusahaan, toleransi absensi, hari kerja, lokasi kantor
- **Approval Cuti & Izin** — Setujui/tolak pengajuan karyawan

## Tech Stack

| Layer | Teknologi |
|-------|-----------|
| Frontend | Next.js 16 (App Router), TypeScript 5, Tailwind CSS 4 |
| UI Components | shadcn/ui (New York), Lucide Icons, Framer Motion |
| State Management | Zustand (auth), TanStack Query (server state) |
| Backend | Google Apps Script (Web App) |
| Database | Google Sheets |
| Deployment | Vercel (frontend) |

## Arsitektur

```
Browser (Client)  →  Next.js API Route (/api/portal)  →  Google Apps Script Web App  →  Google Sheets
```

- Frontend mengirim request ke `/api/portal` (Route Handler Next.js)
- Route Handler mem-forward request ke Google Apps Script menggunakan `text/plain` content type
- Google Apps Script memproses request dan mengembalikan JSON dari Google Sheets
- Semua URL backend disembunyikan di server-side (tidak exposed ke client)

## Akun Demo

| Peran | Email | Password |
|-------|-------|----------|
| Admin | `admin@company.com` | `admin123` |
| Karyawan | `ahmad@company.com` | `pass` |

## Menjalankan Secara Lokal

### Prasyarat
- Node.js 18+ atau Bun
- Google Account (untuk Apps Script backend)

### Langkah-langkah

1. **Clone repository**
   ```bash
   git clone https://github.com/username/portal-karyawan.git
   cd portal-karyawan
   ```

2. **Install dependencies**
   ```bash
   bun install
   # atau
   npm install
   ```

3. **Konfigurasi environment**
   ```bash
   cp .env.example .env.local
   ```
   Edit `.env.local` dan masukkan URL Google Apps Script Web App Anda.

4. **Jalankan development server**
   ```bash
   bun run dev
   # atau
   npm run dev
   ```

5. Buka `http://localhost:3000` di browser.

## Setup Backend (Google Apps Script)

Jika Anda ingin setup backend sendiri:

1. Buat Google Spreadsheet baru
2. Buka **Extensions > Apps Script**
3. Buat file berikut dan salin kode dari folder `upload/`:
   - `Code.gs` — Entry point & routing
   - `Database.gs` — Helper CRUD Google Sheets
   - `Auth.gs` — Autentikasi
   - `Employee.gs` — Manajemen karyawan
   - `Attendance.gs` — Absensi
   - `Journal.gs` — Jurnal kerja
   - `Leave.gs` — Pengajuan cuti
   - `Permission.gs` — Pengajuan izin/sakit
   - `Settings.gs` — Pengaturan & shift
4. Ganti `SPREADSHEET_ID` di `Database.gs` dengan ID spreadsheet Anda
5. Deploy sebagai Web App:
   - **Deploy > New deployment**
   - Type: **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
6. Salin URL Web App ke `.env.local` sebagai `GAS_URL`
7. Jalankan fungsi `initDatabase` sekali untuk inisialisasi sheet & data seed

## Deploy ke Vercel

1. Push repository ke GitHub
2. Buka [vercel.com](https://vercel.com) dan import repository
3. Tambahkan Environment Variable:
   - `GAS_URL` = URL Google Apps Script Web App Anda
4. Deploy — Vercel akan otomatis build dengan `next build`
5. Aplikasi siap digunakan!

## Struktur Project

```
src/
├── app/
│   ├── api/portal/route.ts    # Proxy ke Google Apps Script
│   ├── layout.tsx              # Root layout + providers
│   ├── page.tsx                # Entry point (auth gate + view router)
│   └── globals.css             # Tema & global styles
├── components/
│   ├── portal/
│   │   ├── app-shell.tsx       # Sidebar + header layout
│   │   ├── login-screen.tsx    # Halaman login
│   │   ├── nav-config.ts       # Konfigurasi navigasi
│   │   ├── shared.tsx          # Komponen UI bersama
│   │   └── views/              # Semua modul aplikasi
│   │       ├── dashboard.tsx
│   │       ├── attendance.tsx
│   │       ├── journal.tsx
│   │       ├── leave.tsx
│   │       ├── permission.tsx
│   │       ├── employees.tsx
│   │       ├── shifts.tsx
│   │       ├── schedule.tsx
│   │       ├── reports.tsx
│   │       ├── settings.tsx
│   │       └── account.tsx
│   └── ui/                     # shadcn/ui components
├── hooks/
│   ├── use-portal.ts           # TanStack Query hooks untuk API
│   └── use-toast.ts
├── lib/
│   ├── api.ts                  # API client
│   ├── types.ts                # TypeScript types
│   ├── format.ts               # Date/time helpers
│   └── utils.ts
└── store/
    └── auth.ts                 # Zustand auth store
```

## Scripts

| Command | Deskripsi |
|---------|-----------|
| `bun run dev` | Jalankan development server |
| `bun run build` | Build untuk produksi |
| `bun run lint` | Cek kualitas kode dengan ESLint |

## Lisensi

MIT License — bebas digunakan untuk keperluan personal maupun komersial.
