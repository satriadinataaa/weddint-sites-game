# Wedding Journey

Undangan pernikahan digital interaktif berbasis Node.js, sesuai MVP pada PRD.

## Menjalankan

```powershell
node server.js
```

Buka `http://localhost:3000` atau set port lain dengan `$env:PORT='3001'`.

Panel admin ada di `/admin`. Untuk pengembangan lokal, kredensial bawaan adalah `admin` / `weddingjourney`. Sebelum dipakai publik, jalankan dengan secret sendiri:

```powershell
$env:ADMIN_USER='nama-admin'
$env:ADMIN_PASS='password-kuat'
node server.js
```

Data tersimpan di `data/store.json`. Ubah konten undangan melalui panel admin tanpa mengedit source. Foto demo menggunakan URL Unsplash; ganti URL tersebut dengan foto pasangan dari panel `Wedding settings` atau langsung di data store.

## Yang sudah tersedia

- Landing page mobile-first dengan countdown zona waktu Asia/Jakarta.
- Personalized invitation melalui `?guest=token`.
- Love Story checkpoint, galeri kategori + lightbox, detail acara + Maps.
- RSVP dengan validasi kuota pax.
- Guestbook berstatus pending sampai disetujui admin.
- Journey Points dan badges idempotent di browser tamu.
- Admin Basic Auth, dashboard ringkas, pengaturan wedding, moderasi guestbook, RSVP, dan guest management.
