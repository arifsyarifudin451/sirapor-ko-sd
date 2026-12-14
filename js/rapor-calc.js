/* SiRapor-KO SD — rumus bersama (DIBANGKITKAN dari RaporCalcFactory_ di Kode.gs; jangan disunting manual). */
window.RaporCalc = (function RaporCalcFactory_() {
  'use strict';
  var ROMAWI = ['I', 'II', 'III', 'IV', 'V', 'VI'];
  var EJAAN = { I: 'Satu', II: 'Dua', III: 'Tiga', IV: 'Empat', V: 'Lima', VI: 'Enam' };
  var FASE_KELAS = { I: 'A', II: 'A', III: 'B', IV: 'B', V: 'C', VI: 'C' };
  var URUTAN_KATA = ['Pertama', 'Kedua', 'Ketiga', 'Keempat', 'Kelima', 'Keenam', 'Ketujuh', 'Kedelapan', 'Kesembilan', 'Kesepuluh'];
  var FRASA_INTRA = {
    A: ['sangat baik dalam menguasai', 'menunjukkan pemahaman yang sangat baik dalam'],
    B: ['menunjukan penguasaan yang baik dalam', 'sudah baik dalam menguasai'],
    C: ['cukup baik dalam memahami', 'menunjukan pemahaman yang cukup baik dalam'],
    D: ['perlu bimbingan dalam', 'perlu pendampingan dalam']
  };
  var FRASA_KOKU = {
    M: ['Mahir dalam menguasai', 'menunjukkan pemahaman yang Mahir dalam'],
    C: ['menunjukan penguasaan yang Cakap dalam', 'sudah Cakap dalam menguasai'],
    B: ['Berkembang baik dalam memahami', 'menunjukan pemahaman yang Berkembang baik dalam'],
    BB: ['perlu bimbingan dalam', 'perlu pendampingan dalam']
  };
  var KATA_PREDIKAT = { A: 'Sangat baik', B: 'Baik', C: 'Cukup', D: 'Perlu bimbingan' };
  var NAMA_CAPAIAN = { M: 'Mahir', C: 'Cakap', B: 'Berkembang', BB: 'Belum Berkembang' };

  function isBlank(v) { return v === null || v === undefined || String(v).trim() === ''; }
  function num(v) {
    if (isBlank(v)) return null;
    var n = Number(String(v).trim().replace(',', '.'));
    return isFinite(n) ? n : null;
  }
  /** ROUND ala Excel: 0,5 dibulatkan menjauhi nol; koreksi presisi 15 digit seperti Excel. */
  function round(n, d) {
    if (n === null || n === undefined || !isFinite(n)) return null;
    d = d || 0;
    var x = parseFloat(Number(n).toPrecision(15));
    var f = Math.pow(10, d);
    var r = Math.round(Math.abs(x) * f + 1e-9) / f;
    return x < 0 ? -r : r;
  }
  /** AVERAGE ala Excel: sel kosong diabaikan. */
  function avg(list) {
    var s = 0, c = 0;
    for (var i = 0; i < list.length; i++) { var v = num(list[i]); if (v !== null) { s += v; c++; } }
    return c ? s / c : null;
  }
  function cfgNum(cfg, key, def) { var v = cfg ? num(cfg[key]) : null; return v === null ? def : v; }
  function predikat(n, cfg) {
    n = num(n); if (n === null) return '';
    n = round(n);
    if (n >= cfgNum(cfg, 'Batas_A', 81)) return 'A';
    if (n >= cfgNum(cfg, 'Batas_B', 71)) return 'B';
    if (n >= cfgNum(cfg, 'Batas_C', 61)) return 'C';
    return 'D';
  }
  function kataPredikat(p, cfg) { return (cfg && cfg['Kata_' + p]) || KATA_PREDIKAT[p] || ''; }
  function capaian(n, cfg) {
    n = num(n); if (n === null) return '';
    n = round(n);
    if (n >= cfgNum(cfg, 'Batas_M', 81)) return 'M';
    if (n >= cfgNum(cfg, 'Batas_Cakap', 71)) return 'C';
    if (n >= cfgNum(cfg, 'Batas_Berkembang', 61)) return 'B';
    return 'BB';
  }
  function frasa(map, kode, isKoku) {
    var def = (isKoku ? FRASA_KOKU : FRASA_INTRA)[kode] || ['', ''];
    var it = map && map[kode];
    if (!it) return def[0];
    var p1 = isBlank(it.Pilihan_1) ? def[0] : String(it.Pilihan_1);
    var p2 = isBlank(it.Pilihan_2) ? def[1] : String(it.Pilihan_2);
    return String(it.Pilihan_Aktif) === '2' ? p2 : p1;
  }
  function clean(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
  function panggilan(siswa) {
    if (!siswa) return '';
    if (!isBlank(siswa.Nama_Panggilan)) return clean(siswa.Nama_Panggilan);
    return clean(String(siswa.Nama_Siswa || '').split(' ')[0]);
  }
  function masukNTS(tpCfg, i) {
    var t = tpCfg && tpCfg[i];
    if (!t || isBlank(t.Masuk_NTS)) return i < 4;
    var v = String(t.Masuk_NTS).toUpperCase();
    return v === 'YA' || v === 'TRUE' || v === '1' || v === 'Y';
  }

  /**
   * Hitung satu baris nilai intrakurikuler.
   * row  : {TP1..TP8, PTS, SUM}
   * o    : {tp:[{Teks_TP, Masuk_NTS}]x8, frasa:{A:{..}}, panggilan, kktp}
   */
  function hitungNilai(row, o) {
    row = row || {}; o = o || {};
    var tps = [], i, filled = 0;
    for (i = 0; i < 8; i++) { var v = num(row['TP' + (i + 1)]); v = v === null ? null : round(v); tps.push(v); if (v !== null) filled++; }
    var pts = num(row.PTS), sum = num(row.SUM);
    var ntsList = [];
    for (i = 0; i < 8; i++) if (masukNTS(o.tp, i)) ntsList.push(tps[i]);
    ntsList.push(pts);
    var nts = round(avg(ntsList));
    var rapor = round(avg(tps.concat([sum])));
    var maxI = -1, minI = -1;
    for (i = 0; i < 8; i++) {
      if (tps[i] === null) continue;
      if (maxI < 0 || tps[i] > tps[maxI]) maxI = i;
      if (minI < 0 || tps[i] < tps[minI]) minI = i;
    }
    var res = {
      TP: tps, NTS: nts, Nilai_Rapor: rapor, Predikat: predikat(rapor, o.kktp),
      Kata_NTS: nts === null ? '' : kataPredikat(predikat(nts, o.kktp), o.kktp), Predikat_NTS: predikat(nts, o.kktp),
      Nilai_Maks: maxI < 0 ? null : tps[maxI], TP_Maks: maxI < 0 ? '' : maxI + 1,
      Nilai_Min: minI < 0 ? null : tps[minI], TP_Min: minI < 0 ? '' : minI + 1,
      Deskripsi_Max: '-', Deskripsi_Min: '-', Terisi: filled, Satu_Baris: false
    };
    if (maxI >= 0) {
      var p = o.panggilan || '';
      var teksMax = o.tp && o.tp[maxI] ? o.tp[maxI].Teks_TP : '';
      res.Deskripsi_Max = clean('Ananda ' + p + ' ' + frasa(o.frasa, predikat(tps[maxI], o.kktp)) + ' ' + (teksMax || ''));
      if (filled === 1 || tps[maxI] === tps[minI]) {
        res.Deskripsi_Min = ''; res.Satu_Baris = true;
      } else {
        var teksMin = o.tp && o.tp[minI] ? o.tp[minI].Teks_TP : '';
        res.Deskripsi_Min = clean('Ananda ' + p + ' ' + frasa(o.frasa, predikat(tps[minI], o.kktp)) + ' ' + (teksMin || ''));
      }
    }
    return res;
  }

  /**
   * Hitung kokurikuler satu siswa pada satu tema.
   * row : {Skor_1..Skor_8}
   * o   : {pasangan:[{Dimensi,Subdimensi}]x8, frasa:{M:{..}}, panggilan, judul, kktp, teks(i, cap) opsional}
   */
  function hitungKoku(row, o) {
    row = row || {}; o = o || {};
    var cap = [], skor = [], maxI = -1, minI = -1, n = 0;
    for (var i = 0; i < 8; i++) {
      var pr = o.pasangan && o.pasangan[i];
      var s = (pr && !isBlank(pr.Subdimensi)) ? num(row['Skor_' + (i + 1)]) : null;
      s = s === null ? null : round(s);
      skor.push(s); cap.push(s === null ? '' : capaian(s, o.kktp));
      if (s === null) continue;
      n++;
      if (maxI < 0 || s > skor[maxI]) maxI = i;
      if (minI < 0 || s < skor[minI]) minI = i;
    }
    var res = { Skor: skor, Capaian: cap, Predikat: cap.join(','), Deskripsi_Max: '-', Deskripsi_Min: '', Paragraf: '-' };
    if (maxI < 0) return res;
    function teks(idx) {
      if (typeof o.teks === 'function') { var t = o.teks(idx, cap[idx]); if (!isBlank(t)) return t; }
      return o.pasangan[idx].Subdimensi;
    }
    var p = o.panggilan || '';
    res.Deskripsi_Max = clean(frasa(o.frasa, cap[maxI], true) + ' ' + teks(maxI));
    var dua = n > 1 && skor[maxI] !== skor[minI];
    res.Deskripsi_Min = dua ? clean(frasa(o.frasa, cap[minI], true) + ' ' + teks(minI)) : '';
    res.Paragraf = clean('Ananda ' + p + ' ' + res.Deskripsi_Max + (dua ? ' dan masih ' + res.Deskripsi_Min : '') +
      (isBlank(o.judul) ? '' : ' pada Tema ' + o.judul));
    return res;
  }

  function faseAktif(m, fase) {
    var f = String(m.Fase_Aktif || 'A,B,C').toUpperCase();
    return f.indexOf(String(fase || 'A').toUpperCase()) >= 0;
  }
  function aktif(m) { return String(m.Status || 'Aktif') !== 'Nonaktif'; }
  function urut(a, b) { return (num(a.Urutan) || 999) - (num(b.Urutan) || 999); }
  /** Daftar mapel (urut cetak) untuk satu rombel; dipakai Leger & kelengkapan. */
  function mapelRombel(list, fase) {
    return (list || []).filter(function (m) { return aktif(m) && faseAktif(m, fase); }).sort(urut);
  }
  /** Daftar mapel milik satu siswa: agama sesuai kode, seni sesuai pilihan (opsi). */
  function mapelSiswa(list, siswa, fase, opsi) {
    opsi = opsi || {};
    var kodeAgama = String((siswa && siswa.Kode_Agama) || '');
    var seni = String((siswa && siswa.Seni_Pilihan) || '');
    return mapelRombel(list, fase).filter(function (m) {
      if (m.Kelompok === 'Agama') return String(m.Kode_Agama) === kodeAgama;
      if (m.Kelompok === 'Seni Pilihan' && opsi.seni !== 'semua' && seni) return m.Kode === seni;
      return true;
    });
  }
  /** Peringkat kompetisi (nilai sama = peringkat sama: 1,2,2,4). */
  function ranking(values) {
    return values.map(function (v) {
      if (v === null || v === undefined || v === '') return '';
      var r = 1;
      for (var i = 0; i < values.length; i++) if (values[i] !== null && values[i] !== '' && values[i] > v) r++;
      return r;
    });
  }
  function ejaanKelas(k) { k = String(k || ''); return EJAAN[k] ? k + ' (' + EJAAN[k] + ')' : k; }
  function kelasBerikut(k) { var i = ROMAWI.indexOf(String(k)); return i >= 0 && i < 5 ? ROMAWI[i + 1] : ''; }
  function faseKelas(k) { return FASE_KELAS[String(k)] || 'A'; }
  function urutanKata(n) { return URUTAN_KATA[n - 1] || ('ke-' + n); }

  return {
    ROMAWI: ROMAWI, EJAAN: EJAAN, FRASA_INTRA: FRASA_INTRA, FRASA_KOKU: FRASA_KOKU, KATA_PREDIKAT: KATA_PREDIKAT,
    NAMA_CAPAIAN: NAMA_CAPAIAN, isBlank: isBlank, num: num, round: round, avg: avg, predikat: predikat,
    kataPredikat: kataPredikat, capaian: capaian, frasa: frasa, panggilan: panggilan, masukNTS: masukNTS,
    hitungNilai: hitungNilai, hitungKoku: hitungKoku, mapelRombel: mapelRombel, mapelSiswa: mapelSiswa,
    ranking: ranking, ejaanKelas: ejaanKelas, kelasBerikut: kelasBerikut, faseKelas: faseKelas, urutanKata: urutanKata,
    clean: clean
  };
})();
