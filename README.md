# Sistem Peminjaman Laboratorium FPK UNAIR

Sistem informasi peminjaman ruang dan alat laboratorium Fakultas Perikanan dan Kelautan (FPK) Universitas Airlangga.

## 🚀 Tech Stack

- **Framework**: Next.js 14 (App Router) + TypeScript
- **Styling**: Tailwind CSS
- **Authentication**: Auth.js (NextAuth) v4 dengan Credentials Provider + JWT
- **Database**: Prisma ORM + SQLite (development), PostgreSQL-ready untuk production
- **Validation**: Zod + React Hook Form
- **Password Hashing**: bcryptjs
- **UI Components**: Radix UI + Lucide Icons

## 🔄 Alur Peminjaman

Mengikuti empat formulir FPK. Setiap tahap mengirim notifikasi ke orang berikutnya dan ditandatangani secara digital.

| Proses | Formulir | Urutan |
|--------|----------|--------|
| Lab untuk ujian, seminar, kuliah | 003/FPK/SP/2014 | Pemohon → Dosen → Laboran → Kasubag → dicatat masuk/keluar → lab dikunci |
| Lab untuk penelitian/praktikum | 014/PSPP/SP/2014 | Pemohon → Dosen → Laboran → Kasubag → masuk/keluar tiap hari → tanda bukti selesai (pengguna dan petugas lab) |
| Alat | 004/PPAL/SP/2014 | Pemohon → Dosen → Laboran → Kasubag → penyerahan → pengembalian (peminjam dan petugas lab) → surat bebas pinjam |
| Surat bebas pinjam | 015/SKBPAABL/SIP/2014 | Pemohon → petugas semua lab → Kasubag |

Waktu memilih alat, pemohon ditanya apakah alatnya dipakai di lab. Jadwal lab di tanggal itu langsung tampil, lengkap dengan peringatan kalau penuh serta pilihan jam dan lab lain. Lab dan alat bisa dikirim sekaligus; kalau salah satunya tidak tersedia, keduanya tidak tersimpan. Setelah terkirim, masing-masing disetujui sendiri-sendiri.

- Tanda tangan berupa QR, satu untuk tiap orang. Hasil pindainya menampilkan nama, jabatan, tanggal, jam, dan apakah isi dokumennya masih sama dengan saat ditandatangani. Selama `npm run dev`, QR memakai alamat Wi-Fi laptop, jadi HP di Wi-Fi yang sama bisa memindainya. Setelah online, isi `PUBLIC_URL`.
- KTM/KTP cukup diunggah saat mendaftar, tidak ada penitipan kartu fisik.
- Begitu diajukan, request langsung terlihat oleh dosen, Laboran, Kasubag, dan Wakil Dekan, lengkap dengan posisinya. Halaman menyegarkan diri tiap 10 detik.
- Alat diajukan minimal H-3 (`LOAN_LEAD_DAYS` di `src/lib/flow.ts`), kecuali untuk jadwal lab yang sudah diajukan.
- Penelitian wajib check-in sebelum 09.00. Pukul 07.00 yang belum check-in diingatkan lewat notifikasi dan email (isi `SMTP_*` di `.env`, dan server harus menyala). Yang telat bisa diaktifkan Laboran di menu Peminjaman Walk-in atau Check-in Penelitian.
- Pemohon eksternal boleh tanpa dosen FPK, jadi langsung ke Laboran.
- Penjaga Lab mengawasi sampai 17.00, Satpam setelahnya. Keduanya bisa mencatat lab sudah dikunci.
- Jadwal hari Sabtu dan Minggu diajukan minimal H-1. Libur nasional belum dikenali otomatis.
- Wakil Dekan memantau semua proses, lalu menerima dan menandatangani laporan.

## 📋 Fitur Autentikasi

### Login (`/login`)
- Toggle tab **Mahasiswa** | **Eksternal** dengan field NIM/NIP/NIK
- Link **"Masuk sebagai staf"** untuk akses Dosen, Laboran, Satpam, Kasubag Sarpras, Penjaga Lab, Wadek
- Show/hide password
- Loading state & error handling
- Redirect otomatis ke dashboard sesuai role

### Registrasi (`/register`)
- Pilih tipe akun: **Mahasiswa** atau **Eksternal**
- Field wajib: Nama, Username (NIM/NIP/NIK), Email, No. HP, Password + Konfirmasi
- **Upload KTM (Mahasiswa) / KTP (Eksternal)**: JPG/PNG/PDF, max 2MB, dengan preview
- Field tambahan:
  - Mahasiswa: Fakultas/Universitas (FPK/non-FPK), Program Studi (wajib jika non-FPK)
  - Eksternal: Instansi/Institusi
- File disimpan di folder `/uploads` (di luar `public`) dengan nama acak
- Validasi file di server (tipe & ukuran)

### Proteksi Route (Middleware)
Semua route `/dashboard/*` diproteksi berdasarkan role:
| Role | Route |
|------|-------|
| MAHASISWA | `/dashboard/mahasiswa` |
| EKSTERNAL | `/dashboard/eksternal` |
| DOSEN | `/dashboard/dosen` |
| LABORAN | `/dashboard/laboran` |
| SATPAM | `/dashboard/satpam` |
| KASUBAG_SARPRAS | `/dashboard/kasubag-sarpras` |
| PENJAGA_LAB | `/dashboard/penjaga-lab` |
| WADEK | `/dashboard/wadek` |

Akses lintas role diblokir dan di-redirect ke `/login`.

### Akun Staf (Seed Script)
Akun staf **tidak bisa mendaftar sendiri**. Akun dosen dan petugas lab dibuat Kasubag di menu **Dosen dan Petugas**. Akun awal dari seed script:
- `dosen001` (contoh dosen pembimbing)
- `laboran001` (Laboran)
- `satpam001` (Satpam)
- `kasubag001` (Kasubag Sarpras)
- `penjaga001` (Penjaga Lab / Pak Nanto)
- `wadek001` (Wadek)

Password default: `staff123456` (dapat diubah via `STAFF_DEFAULT_PASSWORD` di `.env`)

## 🛠 Setup & Installation

### Prasyarat
- Node.js 18+
- npm/yarn/pnpm

### Langkah Instalasi

```bash
# 1. Clone repository
git clone <repository-url>
cd Lab-FKP-Unair

# 2. Install dependencies
npm install

# 3. Setup environment variables
cp .env.example .env
# Edit .env jika diperlukan

# 4. Generate Prisma Client
npm run db:generate

# 5. Samakan database dengan schema (pakai db:push, bukan db:migrate)
npm run db:push

# 6. Isi akun staf, lab, dan contoh alat
npm run db:seed

# 7. Jalankan development server
npm run dev
```

Buka http://localhost:3000

### Environment Variables (`.env`)

```env
# Database (SQLite untuk development)
DATABASE_URL="file:./dev.db"

# NextAuth
NEXTAUTH_SECRET="your-super-secret-key-change-in-production-min-32-chars"
NEXTAUTH_URL="http://localhost:3000"

# Kunci segel tanda tangan digital. Jangan diganti setelah dipakai, karena surat lama akan terbaca tidak sah
SIGNATURE_SECRET="string-acak-panjang-yang-lain"

# Staff default password
STAFF_DEFAULT_PASSWORD="staff123456"

# Upload directory (di luar public)
UPLOAD_DIR="./uploads"
```

> **Penting**: Ganti `NEXTAUTH_SECRET` dengan string acak panjang minimal 32 karakter untuk production. Generate dengan: `openssl rand -base64 32`

## 📁 Struktur Folder

```
src/
├── app/
│   ├── (auth)/              # Route group untuk halaman auth (tanpa sidebar)
│   │   ├── login/page.tsx   # Halaman login
│   │   └── register/page.tsx # Halaman registrasi
│   ├── api/
│   │   ├── auth/[...nextauth]/route.ts  # NextAuth handler
│   │   ├── register/route.ts             # API registrasi + upload
│   │   └── uploads/[...path]/route.ts    # Serve file upload (protected)
│   ├── dashboard/
│   │   ├── mahasiswa/page.tsx
│   │   ├── eksternal/page.tsx
│   │   ├── laboran/page.tsx
│   │   ├── satpam/page.tsx
│   │   ├── kasubag-sarpras/page.tsx
│   │   ├── penjaga-lab/page.tsx
│   │   └── wadek/page.tsx
│   ├── layout.tsx           # Root layout + SessionProvider
│   ├── globals.css          # Global styles + Tailwind
│   └── page.tsx             # Landing page
├── components/
│   ├── ui/                  # Reusable UI components
│   │   ├── button.tsx
│   │   ├── input.tsx
│   │   ├── file-upload.tsx
│   │   ├── role-toggle.tsx
│   │   └── card.tsx
│   └── layout/
│       └── DashboardLayout.tsx  # Sidebar + header per role
├── lib/
│   ├── auth.ts              # NextAuth configuration
│   ├── prisma.ts            # Prisma client singleton
│   ├── utils.ts             # Utility functions (cn)
│   └── validations.ts       # Zod schemas
├── middleware.ts            # Role-based route protection
└── prisma/
    ├── schema.prisma        # Database schema
    └── seed.ts              # Staff account seeder
```

## 🎨 Desain & Tema

- **Warna utama**: Biru/Teal (nuansa perikanan/kelautan - identitas UNAIR/FPK)
- **Layout login**: Split screen desktop (branding kiri, form kanan), single column mobile
- **Responsif**: Mobile-first dengan Tailwind
- **Komponen reusable**: `Input`, `Button`, `FileUpload`, `RoleToggle`, `Card`

## 🔐 Keamanan

- Password di-hash dengan bcrypt (cost factor 12)
- JWT session dengan expiry 8 jam
- Validasi file upload di server (bukan hanya client)
- `passwordHash` dan `idCardPath` tidak di-expose ke client
- Rate limiting disarankan untuk production (mis. via Upstash/Redis)
- HTTPS wajib untuk production

## 📝 Scripts Tersedia

```bash
npm run dev          # Development server
npm run build        # Production build
npm run start        # Production server
npm run lint         # ESLint
npm run db:generate  # Generate Prisma Client
npm run db:push      # Push schema ke DB (tanpa migration)
npm run db:migrate   # Run migration
npm run db:seed      # Seed akun staf
npm run db:studio    # Prisma Studio (GUI database)
```

## 🚀 Deployment

### Vercel (Recommended)
1. Push ke GitHub
2. Import di Vercel
3. Set environment variables
4. Deploy

> **Catatan**: SQLite tidak cocok untuk serverless. Untuk production, ganti `DATABASE_URL` ke PostgreSQL (Vercel Postgres, Neon, Supabase, dll) dan provider di `schema.prisma` ke `"postgresql"`.

### Docker
```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run db:generate && npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

## 📄 Lisensi

Internal FPK UNAIR - EXCELLENCE WITH MORALITY