/**
 * Keuanganku: API Google Sheets untuk aplikasi keuangan pribadi.
 *
 * Cara pasang (sekali saja):
 * 1. Buka spreadsheet "Database Planing keuangan Nadia" → Extensions → Apps Script.
 * 2. Hapus isi Code.gs bawaan, tempel seluruh file ini, lalu Save.
 * 3. Project Settings (ikon gerigi) → Script Properties → Add script property:
 *      Property: TOKEN    Value: kode rahasia buatanmu sendiri (bebas, minimal 12 karakter)
 * 4. Deploy → New deployment → Select type: Web app
 *      Execute as: Me
 *      Who has access: Anyone
 *    Klik Deploy, izinkan akses, lalu salin "Web app URL" (berakhiran /exec).
 * 5. Buka aplikasi → tab Atur → isi URL tadi dan kode rahasia yang sama.
 *
 * Kalau kode ini diubah, pakai Deploy → Manage deployments → Edit → Version: New version,
 * supaya URL-nya tetap sama.
 */

const SHEETS = {
  pengaturan: ['id', 'nilai'],
  tagihan: ['id', 'nama', 'nominal', 'tgl', 'catatan', 'sampai'],
  pemasukan: ['id', 'nama', 'nominal', 'tgl', 'catatan', 'sampai'],
  transaksi: ['id', 'tgl', 'jenis', 'kategori', 'nominal', 'catatan', 'dibuat'],
  hutang: ['id', 'nama', 'jenis', 'total', 'terbayar', 'catatan'],
  bayar: ['id', 'bulan', 'k', 'item'],
};
// Kolom yang harus tetap teks (supaya tanggal & kode tidak diubah otomatis oleh Sheets)
const TEXT_COLS = ['id', 'tgl', 'dibuat', 'sampai', 'bulan', 'item', 'k'];
const NUM_COLS = ['nominal', 'total', 'terbayar'];

function doGet() {
  return out({ ok: true, msg: 'Keuanganku API aktif' });
}

function doPost(e) {
  let req;
  try {
    req = JSON.parse(e.postData.contents);
  } catch (err) {
    return out({ ok: false, error: 'bad_request' });
  }
  const token = PropertiesService.getScriptProperties().getProperty('TOKEN');
  if (!token || req.token !== token) return out({ ok: false, error: 'token' });

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (req.action === 'batch') {
      (req.ops || []).forEach(function (op) {
        if (!SHEETS[op.sheet]) throw new Error('sheet tidak dikenal: ' + op.sheet);
        if (op.op === 'upsert') upsert(op.sheet, op.rows || []);
        else if (op.op === 'remove') remove(op.sheet, op.ids || []);
        else if (op.op === 'replace') replace(op.sheet, op.rows || []);
        else throw new Error('op tidak dikenal: ' + op.op);
      });
      SpreadsheetApp.flush();
    } else if (req.action !== 'all') {
      return out({ ok: false, error: 'action tidak dikenal' });
    }
    return out({ ok: true, data: all() });
  } catch (err) {
    return out({ ok: false, error: String(err && err.message || err) });
  } finally {
    lock.releaseLock();
  }
}

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function sheetOf(key) {
  const ss = SpreadsheetApp.getActive();
  const name = 'db_' + key;
  let sh = ss.getSheetByName(name);
  const head = SHEETS[key];
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold');
    sh.setFrozenRows(1);
    head.forEach(function (h, i) {
      if (TEXT_COLS.indexOf(h) >= 0) sh.getRange(2, i + 1, sh.getMaxRows() - 1, 1).setNumberFormat('@');
    });
  }
  return sh;
}

function cellOut(h, v) {
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), h === 'sampai' || h === 'bulan' ? 'yyyy-MM' : 'yyyy-MM-dd');
  return v;
}

function read(key) {
  const sh = sheetOf(key);
  const head = SHEETS[key];
  const last = sh.getLastRow();
  if (last < 2) return [];
  const vals = sh.getRange(2, 1, last - 1, head.length).getValues();
  return vals
    .filter(function (r) { return r[0] !== '' && r[0] !== null; })
    .map(function (r) {
      const o = {};
      head.forEach(function (h, i) { o[h] = cellOut(h, r[i]); });
      return o;
    });
}

function all() {
  const d = {};
  Object.keys(SHEETS).forEach(function (k) { d[k] = read(k); });
  return d;
}

function toRow(key, obj) {
  return SHEETS[key].map(function (h) {
    const v = obj[h];
    if (v === undefined || v === null) return '';
    if (NUM_COLS.indexOf(h) >= 0) return Number(v) || 0;
    if (TEXT_COLS.indexOf(h) >= 0) return String(v);
    return v;
  });
}

function upsert(key, rows) {
  if (!rows.length) return;
  const sh = sheetOf(key);
  const width = SHEETS[key].length;
  const last = sh.getLastRow();
  const ids = last >= 2 ? sh.getRange(2, 1, last - 1, 1).getValues().map(function (r) { return String(r[0]); }) : [];
  const append = [];
  rows.forEach(function (obj) {
    const row = toRow(key, obj);
    const i = ids.indexOf(String(obj.id));
    if (i >= 0) sh.getRange(i + 2, 1, 1, width).setValues([row]);
    else { append.push(row); ids.push(String(obj.id)); }
  });
  if (append.length) sh.getRange(sh.getLastRow() + 1, 1, append.length, width).setValues(append);
}

function remove(key, idList) {
  if (!idList.length) return;
  const sh = sheetOf(key);
  const last = sh.getLastRow();
  if (last < 2) return;
  const want = idList.map(String);
  const ids = sh.getRange(2, 1, last - 1, 1).getValues();
  for (let i = ids.length - 1; i >= 0; i--) {
    if (want.indexOf(String(ids[i][0])) >= 0) sh.deleteRow(i + 2);
  }
}

function replace(key, rows) {
  const sh = sheetOf(key);
  const width = SHEETS[key].length;
  const last = sh.getLastRow();
  if (last >= 2) sh.getRange(2, 1, last - 1, width).clearContent();
  if (rows.length) sh.getRange(2, 1, rows.length, width).setValues(rows.map(function (o) { return toRow(key, o); }));
}
