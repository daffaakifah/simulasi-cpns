# Simulasi CPNS (SKD dan SKB)

Website statis untuk latihan simulasi SKD (TKP, TWK, TIU) dan SKB. Dibangun dengan Vite + React, tanpa backend. Semua soal berada di berkas JSON, jadi menambah paket baru cukup dengan menambah berkas data, tanpa mengubah kode.

Fitur: daftar paket dengan filter, tab per bagian, timer dengan jeda, lembar jawaban yang bisa diklik, tandai ragu, pintasan keyboard (A-E, panah, F), konfirmasi sebelum kirim, skor terhadap batas lolos dan target, rekap serta total SKD, evaluasi per aspek, kunci dan pembahasan baru muncul setelah tombol ditekan, progres tersimpan di browser, mode gelap otomatis, dan tampilan ponsel.

## Struktur

```
simulasi-cpns-web/
  public/data/
    manifest.json        daftar paket (dibaca halaman utama)
    <id-paket>.json      satu berkas per paket
  src/                   kode React (tidak perlu diubah untuk menambah soal)
  tools/
    validate.py          cek semua paket
    add_package.py       buat paket dari CSV atau JSON sederhana
    export_legacy.py     impor dari halaman HTML simulasi lama
    templates/soal-template.csv
  netlify.toml, vercel.json
```

Paket bawaan (hasil impor halaman lama): `skd-1` (SKD paket 1 + SKB 80 soal), `skd-2` (SKD paket 2), `skb-1` (SKB 55 soal), `skd-3-skb-3` (SKD paket 3 + SKB 55 soal).

## Format data

`public/data/manifest.json`:

```json
{ "packages": [ { "id": "skd-4", "title": "SKD Paket 4", "description": "...", "tags": ["SKD", "SKB"],
  "file": "data/skd-4.json", "counts": { "tkp": 45, "twk": 30 }, "updated": "2026-12-10" } ] }
```

Berkas paket:

```json
{ "id": "skd-4", "title": "...", "description": "...", "tags": ["SKD"],
  "sections": [ { "id": "tkp", "label": "TKP", "budgetSec": 2100, "pass": 166, "target": 195, "max": 225, "tip": "...",
    "items": [ { "aspek": "Pelayanan Publik", "q": "teks soal", "opts": ["A","B","C","D","E"], "pts": "35241", "exp": "pembahasan" } ] } ] }
```

- `pts` adalah 5 digit poin untuk opsi A sampai E. TWK, TIU, dan SKB memakai satu angka 5 dan empat angka 0 (misalnya `00500` berarti kunci C). TKP memakai permutasi 12345.
- `opts` disimpan dengan urutan yang sudah diacak. Aplikasi tidak mengacak lagi.
- `pass` boleh `null` (SKB tidak punya batas lolos resmi).
- Total SKD (maks 550) muncul bila bagian `tkp`, `twk`, `tiu` ketiganya selesai. Batas lolos SKD 2026: TKP 166, TWK 65, TIU 80.

## Menambah paket baru

Cara 1, CSV (paling mudah untuk banyak soal sekaligus):

1. Salin `tools/templates/soal-template.csv`, isi satu baris per soal. Kolom: `section` (tkp/twk/tiu/skb), `aspek`, `soal`, `opsi_a` sampai `opsi_e`, `kunci`, `pembahasan`.
2. `kunci` untuk TWK/TIU/SKB berupa huruf A-E. Untuk TKP berupa 5 digit poin, misalnya `35241`.
3. Jalankan:

```bash
python3 -I tools/add_package.py soal-saya.csv --id skd-4 --title "SKD Paket 4" \
  --description "Isu terkini dan HOTS" --tags SKD SKB --shuffle-seed 42
python3 -I tools/validate.py
```

`--shuffle-seed` mengacak urutan opsi secara deterministik bila opsi di CSV belum diacak (poin ikut berpindah). Tanpa opsi ini urutan dipakai apa adanya. Paket dengan id yang sama akan ditimpa, jadi memperbarui soal cukup menjalankan perintah yang sama.

Cara 2, JSON sederhana: `{"sections": {"twk": [{"aspek","soal","opsi":[5],"kunci","pembahasan"}]}}`, jalankan `add_package.py berkas.json ...` seperti di atas.

Cara 3, dari Python: bangun daftar item sendiri lalu panggil `tools/_lib.py`:

```python
from _lib import section, save_package   # jalankan dari folder tools/
items = [{"aspek": "...", "q": "...", "opts": [...], "pts": "00500", "exp": "..."}]
save_package({"id": "skd-5", "title": "SKD 5", "description": "", "tags": ["SKD"],
              "sections": [section("twk", items)]})
```

`section()` mengisi anggaran waktu, batas lolos, target, dan skor maksimal bawaan per jenis bagian (TKP 35 menit, TWK 25, TIU 40, SKB 70). Ubah lewat argumen `budget`, `pass_`, `target`, `max_`.

Cara 4, tangan: tambahkan berkas JSON ke `public/data/` dan entrinya ke `manifest.json` (jumlah soal di `counts` harus sama dengan isi berkas).

Mengimpor halaman HTML lama: `python3 -I tools/export_legacy.py simulasi-lama.html --id skd-9 --title "..." --tags SKD`.

Selalu jalankan `python3 -I tools/validate.py` sebelum commit. Alat ini memeriksa 5 opsi unik, format `pts`, dan kecocokan jumlah soal dengan manifest.

## Menjalankan lokal

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # hasil di dist/
npm run preview      # uji hasil build
```

Perlu Node.js 18 atau lebih baru dan Python 3 (hanya untuk alat di `tools/`).

## Deploy

Routing memakai hash (`#/paket/<id>`), jadi tidak perlu aturan rewrite di hosting statis.

### GitHub lalu Netlify

1. Buat repositori di GitHub, lalu dari folder proyek: `git init`, `git add .`, `git commit -m "simulasi cpns"`, `git branch -M main`, `git remote add origin <url-repo>`, `git push -u origin main`.
2. Di Netlify pilih Add new site, Import an existing project, hubungkan GitHub, pilih repositori.
3. Pengaturan terbaca otomatis dari `netlify.toml` (build `npm run build`, publish `dist`). Klik Deploy.
4. Setiap `git push` ke `main` memicu deploy ulang.

### GitHub lalu Vercel

1. Push ke GitHub seperti di atas.
2. Di Vercel pilih Add New, Project, impor repositori. Framework terdeteksi sebagai Vite (sesuai `vercel.json`), lalu Deploy.
3. Setiap push memicu deploy ulang.

## Catatan penting

- Kunci jawaban berada di berkas data (`pts`) yang dapat diunduh siapa pun yang membuka situs. Ini sengaja demi kesederhanaan: situs ini untuk latihan pribadi, bukan ujian yang aman dari kecurangan. Kunci tidak ditampilkan di layar sebelum tombol "Tampilkan kunci dan pembahasan" ditekan.
- Progres tersimpan di localStorage browser per paket. Berpindah perangkat atau menghapus data situs berarti progres hilang. Bila Anda mengganti soal pada id paket yang sama dengan jumlah soal berbeda, progres lama untuk bagian itu otomatis diabaikan.
- Soal dan kunci buatan sendiri dan bukan soal resmi. Periksa kembali pembahasan terhadap sumber resmi, terutama topik hukum dan kelembagaan.

## Tips update massal

- Simpan satu CSV per sesi simulasi (misalnya `soal/skd-4.csv`) di luar `public/`, lalu jalankan `add_package.py` untuk membuat atau menimpa paket.
- Untuk banyak paket sekaligus, buat skrip singkat (shell atau Python) yang memanggil `add_package.py` per berkas, lalu satu kali `validate.py`.
- Gunakan `--updated YYYY-MM-DD` agar urutan kartu (terbaru di atas) sesuai keinginan.
- Gunakan id yang konsisten (`skd-4`, `skb-4`, `skd-5-skb-5`) karena id menjadi kunci penyimpanan progres dan alamat `#/paket/<id>`.
- Setelah `git push`, Netlify atau Vercel membangun ulang otomatis, sehingga memperbarui ratusan soal cukup satu commit.
