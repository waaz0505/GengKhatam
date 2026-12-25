# GengKhatam

**Live App:** [https://waaz0505.github.io/GengKhatam/](https://waaz0505.github.io/GengKhatam/)

Aplikasi web PWA (**Android & iPhone friendly**) untuk **penjejak Khatam individu** dan **Tadarus 30 Juzuk berkumpulan** sepanjang Ramadhan.

Direka dengan tema **Sajadah & Mushaf** (corak geometri Islamik *Rub el Hizb* halus, ikon Rehal & Mihrab tersuai, Mod Cerah & Gelap), dwibahasa rasmi **Bahasa Melayu & English**, serta aliran masuk ringkas **Kod Bilik gaya Google Meet** (`KHT-482`).

---

## Ciri Utama

- **Log Masuk Gaya Google Meet & Mesra Warga Emas:** Cipta bilik menjana kod ringkas (`KHT-482`) beserta pautan jemputan WhatsApp (`?room=KHT482`). Ahli hanya guna **Kod Bilik + Nama + PIN**, dan pentadbir boleh **Reset PIN** jika ada ahli terlupa.
- **Tab Bacaan Kemas & Teratur:** Kad utama bersepadu (kemajuan Mushaf + jalur *Sasaran Hari Ini* & anggaran minit), butang pantas `+4 Muka Surat`, 4 ikon pintas (`+1 m/s`, `Surah`, `Mushaf` ke `quran.com`, `Kongsi` Kad PNG), *Checklist 5 Waktu*, serta 3 baris ringkas (*Peta Istiqamah 30 Hari*, *Penanda Terakhir*, *Tempoh Rehat/Udzur*).
- **Pelan Bacaan & Catch-Up:** Sokongan **Rentak Sekata** dan **Boost Hujung Minggu** (ringan hari bekerja, tambah baki Sabtu & Ahad).
- **Tab Kumpulan:** Kaunter **Khatam Kolektif**, 1-klik ringkasan WhatsApp, 1-klik salin **Pautan Jemputan**, dan senarai ahli tersusun.
- **Tab Tadarus:** Grid 30 Juzuk dilindungi row-lock `FOR UPDATE` bagi mengelakkan pertindihan pilihan serentak.
- **Peringatan Kalendar Telefon (`.ics`):** Eksport jadual bacaan pagi & malam terus ke Apple Calendar atau Google Calendar.

---

## Seni Bina Keselamatan

| Lapisan | Perlindungan |
| :--- | :--- |
| **RLS DENY-ALL** | Semua 6 jadual (`rooms`, `members`, `member_sessions`, `reading_logs`, `tadarus_juzuk`, `room_auth_attempts`) mengaktifkan RLS + `REVOKE ALL` daripada `anon` & `authenticated`. |
| **14 RPC `SECURITY DEFINER`** | Semua operasi melalui fungsi `gk_*` dengan `SET search_path = public, extensions` dan validasi sempadan input. |
| **Hash & Lockout** | PIN ahli (4–6 digit) di-hash dengan **bcrypt** (`gen_salt('bf', 10)`). 5 cubaan gagal mengunci akses selama **15 minit**. |
| **Reset PIN & Kawalan Pentadbir** | `gk_admin_reset_pin` menjana PIN sementara rawak kriptografi (tanpa mendedahkan PIN lama) dan membatalkan sesi lama. Disertakan **Kunci Pendaftaran Bilik** & had **30 ahli** per bilik. |
| **Pengurusan Sesi** | Token rawak 32-byte disimpan sebagai hash **SHA-256** (luput 45 hari) + sokongan **Log Keluar Semua Peranti**. |
| **Frontend** | Strict CSP meta tag, tiada `dangerouslySetInnerHTML`, dan penyembunyian konfigurasi Supabase apabila dihos melalui GitHub Secrets. |

---

## Setup & Pembangunan

1. Cipta projek di [supabase.com](https://supabase.com), buka **SQL Editor**, tampal [`supabase/schema.sql`](supabase/schema.sql), dan tekan **Run**.
2. Tetapkan GitHub Repository Secrets: `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` *(jangan guna `service_role` key)*.
3. Untuk ujian tempatan:

```powershell
npm.cmd install
npm.cmd test
npm.cmd run build
```
