# Keuanganku

Aplikasi keuangan pribadi (satu file `index.html`) dengan database Google Sheets: ringkasan uang pegangan, kalender gajian dan jatuh tempo, tagihan dan pemasukan per bulan (bisa dicatat sebagian), catatan transaksi harian, hutang dan piutang, tabungan wajib (dana darurat), dan tabungan umroh.

## Cara pasang

1. **Apps Script.** Buka spreadsheet database → Extensions → Apps Script. Tempel isi [`apps-script/Code.gs`](apps-script/Code.gs), lalu Save.
2. **Kode rahasia.** Project Settings → Script Properties → tambah `TOKEN` dengan nilai kode rahasia buatanmu sendiri.
3. **Deploy.** Deploy → New deployment → Web app, *Execute as: Me*, *Who has access: Anyone*. Salin Web app URL (berakhiran `/exec`).
4. **GitHub Pages.** Repo Settings → Pages → Source: *Deploy from a branch*, Branch: `main` / `(root)`.
5. **Sambungkan.** Buka halaman GitHub Pages → tab **Atur** → isi URL Web App dan kode rahasia → Simpan & sambungkan.

URL dan kode rahasia hanya disimpan di browser yang dipakai, jadi langkah 5 diulang sekali di tiap perangkat.

## Struktur data (tab di Google Sheets)

| Tab | Kolom |
|---|---|
| `db_pengaturan` | `id`, `nilai`: anggaranHidup, umrohTarget, danaDarurat, saldoAwal, tabunganWajib, tabunganTgl |
| `db_tagihan` | `id`, `nama`, `nominal`, `tgl` (tanggal jatuh tempo), `catatan`, `sampai` (YYYY-MM, opsional) |
| `db_pemasukan` | sama seperti `db_tagihan` |
| `db_transaksi` | `id`, `tgl`, `jenis` (masuk, keluar, tabung, tarik, umroh), `kategori`, `nominal`, `catatan`, `dibuat` |
| `db_hutang` | `id`, `nama`, `jenis` (hutang/piutang), `total`, `terbayar`, `catatan` |
| `db_bayar` | `id` (id transaksi), `bulan`, `k` (t = tagihan, p = pemasukan, s = tabungan wajib), `item` |

## Keamanan

Web App diset *Anyone* supaya bisa dipanggil dari GitHub Pages, jadi semua permintaan dicek dengan kode rahasia (`TOKEN`). Jangan bagikan kode rahasia itu, dan ganti nilainya di Script Properties kalau pernah bocor.
