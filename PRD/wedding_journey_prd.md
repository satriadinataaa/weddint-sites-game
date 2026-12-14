# Product Requirements Document (PRD)

## Wedding Journey — Gamified Digital Wedding Invitation

**Versi:** 1.1  
**Status:** Draft untuk implementasi  
**Platform:** Responsive website (mobile-first)  
**Konsep:** Wedding invitation bergaya activity/journey tracker, terinspirasi dari Strava dan tema touring/petualangan.

## 1. Product Overview

Wedding Journey merupakan undangan pernikahan digital interaktif. Tamu tidak hanya melihat informasi acara, tetapi juga menjelajahi cerita pasangan, membuka checkpoint perjalanan, memperoleh *Journey Points* (JP), dan mendapatkan achievement. Informasi penting (waktu, lokasi, dan RSVP) harus selalu dapat diakses tanpa harus mengikuti gamifikasi.

### 1.1 Tujuan

- Menampilkan undangan digital yang personal, ringan, dan mudah diakses.
- Memudahkan tamu melihat detail acara dan memberikan konfirmasi kehadiran.
- Menghadirkan cerita perjalanan hubungan sebagai pengalaman interaktif.
- Memungkinkan pemilik website mengubah konten sendiri melalui halaman admin terlindungi.

### 1.2 Pengguna

| Peran | Kebutuhan utama |
|---|---|
| Tamu | Melihat undangan, foto, countdown, lokasi, RSVP, buku tamu, dan misi |
| Admin/pasangan | Login, mengelola konten yang tampil, mengatur tamu, RSVP, dan moderasi buku tamu |

## 2. Fitur Publik (MVP)

| ID | Fitur | Deskripsi | Prioritas |
|---|---|---|---|
| PUB-01 | Halaman utama | Nama pasangan, foto hero, tanggal acara, tombol mulai perjalanan | P0 |
| PUB-02 | Countdown | Hitung mundur menuju acara dalam zona waktu Asia/Jakarta | P0 |
| PUB-03 | Love Story | Timeline milestone hubungan sebagai *journey checkpoints* | P0 |
| PUB-04 | Galeri foto | Foto prewedding/touring, kategori, lightbox, optimasi gambar | P0 |
| PUB-05 | Informasi acara | Akad/resepsi, tanggal, waktu, alamat, link peta | P0 |
| PUB-06 | Personalized invitation | Tautan tamu dengan token undangan unik | P0 |
| PUB-07 | RSVP | Konfirmasi hadir/tidak, jumlah kehadiran sesuai kuota | P0 |
| PUB-08 | Buku tamu | Kirim ucapan/doa; yang ditampilkan hanya pesan berstatus published | P0 |
| PUB-09 | Journey Points | Progres dan poin dari interaksi yang sah | P0 |
| PUB-10 | Badges | Pencapaian ketika tamu menyelesaikan aktivitas | P0 |
| PUB-11 | Mini quiz | Kuis tentang pasangan | P1 |
| PUB-12 | Leaderboard opt-in | Peringkat tamu yang memilih tampil | P1 |
| PUB-13 | Photo wall | Unggahan foto dari tamu dengan moderasi | P1 |

## 3. Gamifikasi

### 3.1 Journey Points

| Misi | Poin | Ketentuan |
|---|---:|---|
| Membuka undangan | 10 | Sekali per tamu |
| Menyelesaikan Love Story | 20 | Seluruh checkpoint dibuka |
| Menjelajahi galeri | 15 | Semua kategori galeri dilihat |
| Mengisi RSVP | 30 | RSVP disimpan; perubahan tidak menambah poin |
| Mengirim ucapan | 25 | Pesan valid diterima, maksimal sekali |
| **Total** | **100** | Maksimal sekali per misi |

### 3.2 Badges

- **First Explorer:** pertama kali membuka undangan.
- **Love Traveler:** menyelesaikan Love Story.
- **Wedding Companion:** berhasil mengirim RSVP.
- **Memory Keeper:** mengirim ucapan yang valid.

Badge bersifat simbolis dan tidak menghalangi akses informasi acara.

## 4. Halaman Admin (Wajib MVP)

### 4.1 Tujuan dan akses

Website menyediakan halaman admin di path **`/admin`** untuk mengelola seluruh konten yang ditampilkan kepada tamu tanpa perlu mengubah kode aplikasi.

**Autentikasi:** HTTP Basic Authentication (Basic Auth) dengan username dan password yang hanya dimiliki admin. Semua endpoint `/admin` dan API mutasi konten harus terlindungi. Koneksi wajib HTTPS. Kredensial tidak boleh ditaruh pada frontend atau di-repository; simpan secret secara aman di konfigurasi server, idealnya password dalam bentuk hash. Terapkan rate limiting terhadap percobaan login, akses minimal, dan pencatatan aksi admin. Sebagai batasan, HTTP Basic Auth merupakan autentikasi sederhana tanpa alur logout/session management yang kaya; untuk pengembangan multi-admin dianjurkan autentikasi berbasis sesi.

### 4.2 Modul Admin

| ID | Modul | Kapabilitas | Prioritas |
|---|---|---|---|
| ADM-01 | Basic Auth | Proteksi halaman `/admin` dan endpoint administrasi | P0 |
| ADM-02 | Dashboard | Ringkasan kunjungan, total undangan, RSVP, dan buku tamu | P0 |
| ADM-03 | Wedding Settings | Edit nama pasangan, judul, deskripsi, tanggal, waktu, lokasi, link Maps, dan informasi acara | P0 |
| ADM-04 | Hero & Banner | Upload/ganti/hapus foto hero, judul halaman, teks CTA | P0 |
| ADM-05 | Gallery Manager | Upload banyak foto, edit judul/kategori, atur urutan, publish/unpublish, hapus | P0 |
| ADM-06 | Love Story Manager | Tambah/edit/hapus milestone, tanggal, deskripsi, foto, urutan, status publikasi | P0 |
| ADM-07 | Guestbook Moderation | Lihat ucapan masuk, approve/publish, unpublish/hide, hapus | P0 |
| ADM-08 | RSVP Management | Lihat daftar RSVP, filter status, total pax, ekspor CSV | P0 |
| ADM-09 | Guest Management | Tambah/edit tamu, kuota pax, buat/copy tautan undangan unik, nonaktifkan token | P0 |
| ADM-10 | Mission Configuration | Aktif/nonaktif misi dan melihat statistik penyelesaian | P1 |
| ADM-11 | Quiz Manager | Kelola pertanyaan, pilihan jawaban, jawaban benar | P1 |
| ADM-12 | Photo Wall Moderation | Review dan publikasi foto dari tamu | P1 |

### 4.3 Persyaratan CRUD Konten

**Foto:** Admin dapat upload file JPEG/PNG/WebP (dikonversi/dioptimalkan jika diperlukan), melihat preview, menentukan kategori dan caption, mengubah urutan, serta melakukan publish/unpublish dan delete. Ukuran maksimum upload dikonfigurasi di server (usulan awal 10 MB/file). Penghapusan perlu dialog konfirmasi dan harus menghindari referensi media rusak.

**Buku tamu:** Setiap pesan baru masuk dengan status `pending`, dan **tidak muncul di halaman publik sampai disetujui**. Admin dapat melihat nama pengirim, waktu, isi pesan, dan status; kemudian melakukan `approve`, `hide`, atau `delete`. Konten harus di-escape/sanitasi saat ditampilkan.

**Love Story:** Admin dapat menambah, mengedit, menghapus, menyusun urutan checkpoint, dan menyembunyikan checkpoint tanpa menghapus data.

**Informasi acara:** Setiap perubahan nama, tanggal, lokasi, dan tautan Maps dari admin muncul pada halaman publik setelah disimpan. Tanggal disimpan dengan timezone yang jelas (`Asia/Jakarta`).

### 4.4 Alur Pengguna Admin

1. Admin membuka `/admin`.
2. Browser meminta username/password melalui Basic Auth.
3. Setelah validasi di server berhasil, admin melihat dashboard.
4. Admin memilih modul, mengedit konten, melihat preview, lalu menyimpan.
5. Konten `published` terlihat di website publik; konten `draft/pending/hidden` tidak terlihat.
6. Operasi penting (terutama delete dan publish/unpublish) dicatat dalam audit log sederhana.

### 4.5 Acceptance Criteria Admin

- Akses `/admin` tanpa kredensial valid menghasilkan HTTP `401` dengan challenge `WWW-Authenticate`.
- Endpoint administratif tidak dapat dimutasi oleh pengunjung anonim, termasuk bila API dipanggil langsung.
- Username/password yang salah tidak memperoleh akses; seluruh komunikasi memakai HTTPS.
- Admin dapat upload foto, memperbarui caption dan urutan, serta melihat hasilnya di galeri publik.
- Admin dapat menghapus atau menyembunyikan foto tanpa memengaruhi konten lain.
- Ucapan baru tidak tampil sebelum approval admin.
- Admin dapat menyetujui, menyembunyikan, dan menghapus ucapan; perubahan tercermin pada halaman publik.
- Admin dapat mengubah tanggal/lokasi acara; countdown dan detail acara menggunakan data terbaru.
- Admin dapat mengelola daftar tamu dan melihat rekap RSVP.
- Input divalidasi di server; kegagalan operasi menampilkan pesan kesalahan tanpa menghilangkan data yang sudah tersimpan.

## 5. User Journey Tamu

1. Membuka link undangan personal.
2. Melihat homepage, nama pasangan, dan countdown.
3. Memilih `Start Our Journey` untuk menjelajahi Love Story dan galeri.
4. Melihat jadwal dan lokasi acara.
5. Mengisi RSVP.
6. Mengirim ucapan ke buku tamu.
7. Melihat progres Journey Points dan badges.

## 6. UI/UX

- Visual sporty, modern, dengan sentuhan wedding yang elegan.
- Terinspirasi activity tracker: route line, checkpoint, progress bar, dan achievement card.
- Mobile-first; seluruh navigasi utama mudah dijangkau di layar kecil.
- Dashboard admin berorientasi fungsi: tabel, pencarian, filter, tombol CRUD, preview foto, dan dialog konfirmasi.
- Mendukung `prefers-reduced-motion` dan aksesibilitas dasar.

## 7. Arsitektur Teknis (Usulan)

| Lapisan | Stack |
|---|---|
| Frontend | Next.js, TypeScript |
| Styling | Tailwind CSS |
| Backend/API | Next.js Route Handlers / Server Actions |
| Database | PostgreSQL (opsi: Supabase) |
| Media | Object storage (opsi: Supabase Storage) |
| Hosting | Vercel atau server yang kompatibel |
| Admin Auth | HTTP Basic Auth, validasi server-side di seluruh route admin dan API admin |

**Catatan:** Untuk satu akun admin, Basic Auth cukup untuk MVP bila HTTPS, secret management, proteksi API, dan rate limiting diterapkan dengan benar. Tidak perlu sistem RBAC atau microservices pada fase ini.

## 8. Data Model (Logical)

| Entity | Field inti |
|---|---|
| `weddings` | id, couple_names, event_date, timezone, venue, map_url, description |
| `site_content` | id, wedding_id, section_key, content_json, published_at, updated_at |
| `guests` | id, wedding_id, display_name, invite_token_hash, max_pax, active |
| `rsvps` | id, guest_id, attendance_status, pax_count, updated_at |
| `stories` | id, wedding_id, title, description, event_date, photo_url, sort_order, status |
| `gallery_items` | id, wedding_id, category, caption, image_url, sort_order, status |
| `guestbook_entries` | id, wedding_id, guest_id, name, message, moderation_status, created_at |
| `missions` | id, wedding_id, mission_key, points, active |
| `mission_completions` | id, guest_id, mission_id, completed_at |
| `achievements` | id, code, title, description |
| `guest_achievements` | id, guest_id, achievement_id, earned_at |
| `admin_audit_logs` | id, action, entity_type, entity_id, timestamp, metadata |

**Constraint penting:** `UNIQUE(guest_id, mission_id)` pada `mission_completions`. Nilai poin dihitung/divalidasi server-side, bukan dari request frontend.

## 9. Non-functional Requirements

| Aspek | Target |
|---|---|
| Responsiveness | Mobile, tablet, desktop |
| Performance | Target LCP ≤ 2,5 detik dalam kondisi uji yang disepakati |
| Accessibility | Target WCAG 2.2 AA |
| Availability | Target operasional 99,5% selama periode acara |
| Keamanan | HTTPS, Basic Auth admin, server validation, rate limiting, sanitasi output |
| Storage | Foto di object storage, batas upload dan validasi MIME/content |
| Recovery | Backup database dan prosedur restore diuji sebelum go-live |
| Browser | Versi modern Chrome, Safari, Firefox, Edge |

## 10. Roadmap

### Phase 1 — MVP: Wedding Foundation

Homepage, countdown, Love Story, galeri, informasi acara, personalized links, RSVP, dan buku tamu.

### Phase 2 — MVP: Gamification & Admin CMS

Journey Points, badges, **halaman `/admin` dengan Basic Auth**, pengaturan konten, upload foto, moderasi buku tamu, manajemen tamu, dan monitoring RSVP.

### Phase 3 — Post-MVP

Mini quiz, leaderboard opt-in, photo wall, dan achievement tambahan.

### Phase 4 — Wedding Day Expansion

QR checkpoint di venue, live challenges, dan shareable journey recap.

## 11. KPI Awal

| KPI | Sasaran |
|---|---|
| Invitation open rate | ≥70% |
| RSVP completion rate | ≥80% dari undangan yang dibuka |
| Love Story completion rate | ≥50% |
| Guestbook participation | ≥30% |
| Misi rata-rata terselesaikan | ≥3 dari 5 |
| Critical defect saat acara | 0 |

Target bersifat awal dan perlu divalidasi setelah peluncuran.

## 12. Definition of Done

- Seluruh fitur P0 berjalan dan lulus pengujian.
- Admin dapat login dengan Basic Auth; route dan API admin terlindungi.
- Admin dapat mengubah isi undangan tanpa perubahan source code.
- Admin dapat mengupload/mengedit/menyembunyikan/menghapus foto.
- Admin dapat memoderasi buku tamu; hanya pesan approved yang terlihat publik.
- RSVP tersimpan dan kuota kehadiran tervalidasi.
- Journey Points idempotent (tidak bertambah akibat refresh/retry).
- Informasi waktu, lokasi, dan RSVP selalu dapat diakses tanpa memainkan misi.
- Pengujian responsive, keamanan dasar, backup/restore, dan performa dilakukan.

---

**Keputusan produk:** Admin CMS dengan Basic Auth, termasuk Gallery Manager dan Guestbook Moderation, adalah bagian dari **wajib MVP (P0)**, bukan fitur tambahan.
