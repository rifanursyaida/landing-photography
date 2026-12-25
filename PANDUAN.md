# Pengamanan karya dan situs MUAFI AS

Ibarat pameran: yang dipajang cetakan 720p, cetakan kecil bercap diberikan kepada yang mencoba membawanya pulang.

## Cara memasang
1. Pastikan semua perubahan tim sudah di-commit dan push.
2. Ekstrak zip ke folder utama repo. 8 file HTML tertimpa; bedanya hanya satu baris `<script src="protect.js" defer></script>`. Bila HTML sudah berubah lagi, jangan timpa: cukup tambahkan baris itu sebelum `</head>`.
3. Kirim ke branch terpisah:
   ```
   git checkout -b pengamanan
   git add -A
   git commit -m "Tambah pengamanan karya dan situs"
   git push -u origin pengamanan
   ```
4. Vercel membuat Preview Deployment. Buka tautannya dan periksa:
   - klik kanan pada foto memunculkan watermark;
   - `<alamat-preview>/assets/1.webp` di tab baru menampilkan foto kecil ber-watermark;
   - galeri, lightbox, dan kedua simulator tetap berfungsi;
   - Console tidak menampilkan error Content Security Policy.
5. Bila lolos, merge ke `main` (ini deploy production). Bila bermasalah: Vercel > Deployments > Instant Rollback.

## Rate limit (di dashboard Vercel, tidak bisa lewat kode ini)
Firewall > Configure > New Rule: Request Path = `/api/foto`, aksi Rate Limit, Fixed Window 60 detik, 30 permintaan per IP. Simpan lalu Publish. Paket Hobby mendapat 1 aturan rate limit per project.

## Lapisan dan hasil uji
| Percobaan | Perlindungan | Hasil uji |
| --- | --- | --- |
| Klik kanan | Menu diblok, versi 240p ber-watermark muncul | Lolos |
| Memaksa menu muncul lalu "Simpan gambar" | Lapisan teratas adalah kanvas 240p ber-watermark | Lapisan terbukti; menu asli browser tidak bisa diuji otomatis |
| Seret foto, salin semua | Diblok; teks tetap bisa disalin | Lolos |
| Cetak | Foto disembunyikan | Lolos |
| Pindah jendela (alat screenshot), PrtScn | Foto diburamkan, clipboard ditimpa | Hanya penghalang; PrtScn tidak diuji |
| Buka alamat foto, curl, pengunduh | Server mengirim 240p ber-watermark | Lolos di tiruan |
| Situs lain menempel foto / membingkai halaman | Ditolak | Lolos di tiruan |
| Path traversal dan input aneh ke `/api/foto` | Ditolak (400/404) | Lolos; celah null byte ditemukan saat uji lalu ditambal |
| Bot pelatihan AI | `robots.txt` | Hanya bot yang patuh |

Foto yang dikirim ke pengunjung: sisi pendek maksimal 720 px (105 foto, 94,6 MB menjadi 9,6 MB), hak cipta ditanam di metadata, file di repo tidak diubah. Foto <= 720 px tidak disentuh.

"Tiruan" = server lokal yang meniru aturan rute dari `vercel build` (CLI 68.9.0), diuji dengan Chromium. Belum diuji di server Vercel asli, Firefox, Safari, atau ponsel.

## Yang tidak bisa dicegah
- Screenshot sistem atau foto layar dengan kamera.
- Mengambil file 720p lewat DevTools atau cache.
- Memalsukan header `Sec-Fetch-Dest` dan `Referer`: terbukti mendapat 720p.
- JavaScript dimatikan: lapisan browser hilang (lapisan server tetap ada).
- Cakupan paket ini situs yang di-deploy, bukan isi repo.

## Perlu persetujuanmu: fungsi server
Draft meminta analisis sebelum menambah backend. `api/foto.js` diperlukan karena situs statis tidak bisa mengirim versi lain saat foto dibuka langsung tanpa menyimpan file kedua. Ia hanya berjalan pada akses langsung. Bila tidak disetujui, hapus folder `api/` serta bagian `functions` dan `redirects` di `vercel.json`.

## Efek samping
- Foto tidak muncul di Google Images; pratinjau tautan di media sosial bisa ber-watermark.
- Foto buram saat pindah jendela (matikan lewat `BURAM_SAAT_PINDAH_JENDELA` di `protect.js`).
- Ctrl+S diblok.
- Script atau font dari situs luar yang ditambahkan nanti akan diblok CSP sampai dimasukkan ke `vercel.json`.
- CSP masih memakai `'unsafe-inline'` karena halaman memakai script dan `onclick` di dalam HTML.
- GPS dipertahankan sesuai keputusanmu. Untuk membuangnya, ganti `.keepMetadata()` dengan `.keepIccProfile()` di `build.js`.

## Perawatan
Foto baru cukup ditaruh di `assets/`. Halaman baru perlu baris `protect.js`.

## Uji penyerangan dengan Strix (jalankan sendiri)
Butuh Docker dan API key LLM (berbayar per token), atau akun app.strix.ai.
```
strix -n -t ./ --scan-mode standard --max-budget 5
strix -n -t https://muafias.vercel.app --max-budget 5
```
