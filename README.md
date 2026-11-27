# Keuanganku

Aplikasi keuangan pribadi (satu file `index.html`): ringkasan uang pegangan, kalender gajian dan jatuh tempo, tagihan dan pemasukan per bulan (bisa dicatat sebagian), catatan transaksi harian, hutang dan piutang, tabungan wajib (dana darurat), dan tabungan umroh.

## Catatan

Penyimpanan data memakai database artifact Claude (`claude.use("db")`), jadi data hanya tersimpan saat halaman dibuka sebagai artifact di claude.ai. Kalau file ini dibuka langsung atau lewat GitHub Pages, tampilannya muncul tetapi data tidak bisa dimuat atau disimpan.

## Struktur data

- `app/pengaturan`: tagihan rutin, pemasukan rutin, target (jatah harian, tabungan wajib, dana darurat, umroh), saldo awal
- `transaksi/<id>`: `jenis` (masuk, keluar, tabung, tarik, umroh), `kategori`, `nominal`, `tgl`, `catatan`
- `hutang/<id>`: `nama`, `jenis` (hutang/piutang), `total`, `terbayar`, `catatan`
- `bayar/<YYYY-MM>`: transaksi yang tercatat untuk tagihan (`t`), pemasukan (`p`), dan tabungan wajib (`s`) bulan itu
