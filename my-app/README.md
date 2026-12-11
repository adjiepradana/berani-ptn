# Berani PTN — Petualangan Menuju PTN (PWA)

Platform web progresif (**PWA**) *mobile-first* bertema **8-bit Retro Pixel Art RPG** untuk persiapan UTBK-SNBT: menggabungkan **Asesmen (Tes Diagnostik & Tryout)**, **Lock-in Focus Timer**, dan **Komunitas Pejuang PTN**.

## Tech Stack
- **Next.js 16 (App Router) + TypeScript**
- **Tailwind CSS v4** (`Pixelify Sans` + `Plus Jakarta Sans`)
- **Supabase** (`@supabase/ssr`, `@supabase/supabase-js`) — Google OAuth, PostgreSQL, Storage, RLS
- **Zustand (`persist`)** — state Lock-in timer & autosave jawaban ujian di `localStorage`
- **KaTeX** — render rumus matematika di soal & pembahasan
- **Serwist (`@serwist/turbopack`) + `manifest.json`** — Service Worker & instalasi PWA

## Setup Lokal & Supabase

1. **Salin Environment Variables**
   ```bash
   cp .env.example .env.local
   ```
   Isi `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, dan `SUPABASE_SERVICE_ROLE_KEY` dari **Supabase Dashboard → Project Settings → API**.

2. **Jalankan Migrasi Database & RLS**
   Buka **Supabase Dashboard → SQL Editor**, lalu jalankan isi file:
   - `supabase/schema.sql` (wajib: membuat 8 tabel, trigger profil otomatis, proteksi kolom sensitif, RLS ketat, dan bucket `question-images`)
   - `supabase/seed.sql` (opsional: mengisi 1 paket Tes Diagnostik & 1 paket Tryout beserta soal KaTeX contoh)

3. **Aktifkan Google OAuth di Supabase**
   - Masuk ke **Authentication → Providers → Google**, aktifkan provider dan masukkan `Client ID` & `Client Secret` dari Google Cloud Console.
   - Di Google Cloud Console, tambahkan Authorized Redirect URI:
     `https://<your-project-ref>.supabase.co/auth/v1/callback`
   - Di **Supabase → Authentication → URL Configuration**, tambahkan `http://localhost:3000/auth/callback` (dan domain produksi Vercel Anda) ke **Redirect URLs**.

4. **Menjadikan Akun Pertama Sebagai Admin**
   - Login sekali menggunakan Google di aplikasi dan selesaikan `/onboarding`.
   - Buka **Supabase SQL Editor** dan jalankan:
     ```sql
     update public.profiles
     set role = 'admin'
     where email = 'email-admin-anda@gmail.com';
     ```
   - Setelah itu, muat ulang halaman; tombol **Admin** akan muncul di header dan Anda bisa mengakses `/admin`.

5. **Jalankan Server Development**
   ```bash
   npm install
   npm run dev
   ```
