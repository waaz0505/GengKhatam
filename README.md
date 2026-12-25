# GengKhatam

**Live App:** [https://waaz0505.github.io/GengKhatam/](https://waaz0505.github.io/GengKhatam/)

Aplikasi web PWA (**Android & iPhone friendly**) untuk **penjejak Khatam individu** dan **Tadarus 30 Juzuk berkumpulan** sepanjang Ramadhan.

Dibina sebagai aplikasi **produksi langsung** (*tiada mod percubaan / data palsu*) dengan **React 19 + TypeScript + Vite + Tailwind CSS + Supabase**, antaramuka **iOS Liquid Glass**, **Mod Cerah & Gelap**, serta **dwibahasa rasmi Bahasa Melayu & English**.

---

## Ciri Utama

- **iOS Liquid Glass + Latar Masjid & Rehal (Mod Cerah & Gelap):** Kad lut sinar (*frosted glass*) dengan kontras tinggi untuk semua peringkat umur serta bar navigasi kapsul kaca terapung.
- **Sorotan Sasaran Harian & Catch-Up:** Paparan jelas jumlah muka surat hari ini, anggaran masa bacaan mengikut kelajuan peribadi, amaran lembut apabila tertinggal jadual, dan pilihan **Rentak Sekata** atau **Boost Hujung Minggu**.
- **Peta Istiqamah 30 Hari & *Streak*:** Grid visual 30 hari Ramadhan yang diselaraskan merentas peranti melalui log bacaan Postgres.
- **1-Klik Mushaf Digital (`quran.com`):** Terus membuka muka surat tepat mengikut kemajuan semasa.
- **Kad Pencapaian Boleh Kongsi (PNG):** Jana imej pencapaian peribadi (`1080×1350`) untuk dikongsi ke WhatsApp Status atau media sosial tanpa mendedahkan data ahli lain.
- **Pencapaian Kolektif Kumpulan & Tadarus 30 Juzuk:** Kaunter jumlah khatam bersama, ringkasan WhatsApp 1-klik, dan grid 30 Juzuk dilindungi row-lock `FOR UPDATE`.
- **Peringatan Kalendar Telefon (`.ics`):** Eksport jadual bacaan pagi & malam terus ke Apple Calendar atau Google Calendar (tidak bergantung kepada pelayan *background* di komputer).

---

## 1. Setup Supabase (Wajib Untuk Penggunaan Langsung)

1. Cipta projek percuma di [supabase.com](https://supabase.com).
2. Buka **SQL Editor** → **New query**.
3. Tampal keseluruhan kandungan fail [`supabase/schema.sql`](supabase/schema.sql) dan tekan **Run**.
4. Di **Project Settings → API**, salin:
   - **Project URL** (`https://xxxxx.supabase.co`)
   - **`anon` / `publishable` key**
5. Konfigurasikan ke dalam aplikasi melalui salah satu cara:
   - **Untuk deployment kekal (disyorkan):** Tetapkan GitHub Repository Secrets `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` supaya ahli lain **tidak perlu** mengisi apa-apa URL/kunci.
   - **Untuk penggunaan tempatan:** Salin `.env.example` ke `.env.local` (jangan *commit* `.env.local` ke GitHub!) atau masukkan melalui dialog **Konfigurasi Supabase** pada skrin Log Masuk.

> **AMARAN KESELAMATAN:**
> Jangan sekali-kali meletakkan `service_role` atau `sb_secret_` key dalam fail `.env` frontend atau GitHub Secrets untuk GitHub Pages.

---

## 2. Deploy ke Cloud (GitHub Pages — 0% Background di Laptop)

Workflow automatik telah disediakan dalam `.github/workflows/deploy.yml`:

1. Muat naik / *push* folder `GengKhatam` ke repositori GitHub (branch `main`, abaikan `node_modules/`).
2. Pergi ke **Settings → Secrets and variables → Actions** dan tambah:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
3. Pergi ke **Settings → Pages → Build and deployment → Source** → pilih **GitHub Actions**.
4. Selepas selesai, aplikasi boleh dibuka 24 jam di `https://<username>.github.io/<repo>/` dari iPhone & Android — **tiada proses berjalan di komputer anda**.

---

## 3. Seni Bina Keselamatan

| Lapisan | Perlindungan |
| :--- | :--- |
| **RLS DENY-ALL** | Semua 6 jadual (`rooms`, `members`, `member_sessions`, `reading_logs`, `tadarus_juzuk`, `room_auth_attempts`) mengaktifkan RLS + `REVOKE ALL` daripada `anon` & `authenticated`. Tiada polisi `USING (true)`. |
| **13 RPC `SECURITY DEFINER`** | Semua akses melalui fungsi `gk_*` dengan `SET search_path = public, extensions` dan validasi input ketat. |
| **Hash & Lockout** | Kata laluan bilik & PIN ahli (4–6 digit) di-hash menggunakan **bcrypt** (`gen_salt('bf', 10)`). 5 cubaan gagal mengunci akses selama **15 minit**. |
| **Kawalan Pentadbir** | **Kunci Pendaftaran Bilik** (`gk_toggle_room_lock`), **Tukar Kata Laluan Bilik** (`gk_rotate_room_secret`), dan **Had Maksimum 30 Ahli** per bilik. |
| **Pengurusan Sesi** | Token rawak 32-byte disimpan sebagai hash **SHA-256** (luput 45 hari) + sokongan **Log Keluar Semua Peranti** (`gk_logout_all`). |
| **Had Race Condition** | `gk_tadarus_action` menggunakan row-lock `SELECT ... FOR UPDATE`. |
| **Perlindungan Frontend** | Strict CSP meta tag, tiada `dangerouslySetInnerHTML`, dan semakan automatik yang menolak `service_role` / `sb_secret_` key. |

---

## 4. Pembangunan & Ujian Tempatan

```powershell
npm.cmd install
npm.cmd test
npm.cmd run build
```

*(Nota Windows PowerShell: gunakan `npm.cmd` sekiranya pelaksanaan `npm.ps1` disekat.)*

---

## Kredit Foto Latar

- **Mod Cerah:** *Sheikh Zayed Mosque arches & calligraphy*, Wikimedia Commons (CC BY-SA 4.0).
- **Mod Gelap:** *Putra Mosque, Night Landscape, Putrajaya, Malaysia* oleh Lim Kim Keong, Wikimedia Commons (CC BY-SA 3.0).
