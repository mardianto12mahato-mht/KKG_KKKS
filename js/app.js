/* ============================================================
   app.js — Shell, router, login Google, dan semua halaman
   Semua data dari server lewat KKG.Q / KKG.T / KKG.H (lihat api.js)
   ============================================================ */
(function () {
  'use strict';

  var K = window.KKG, Q = K.Q, T = K.T, H = K.H, Sesi = K.Sesi, Data = K.Data, API = K.API;
  var CFG = window.CONFIG || {};

  var FORUM = ['KKG', 'KKKS'];
  var JABATAN = ['Pembina', 'Ketua', 'Sekretaris', 'Bendahara', 'Anggota'];
  var PERAN = ['admin', 'kepsek', 'guru'];
  var STATUS_JADWAL = ['Terjadwal', 'Berlangsung', 'Selesai', 'Dibatalkan'];
  var HADIR = ['Hadir', 'Izin', 'Alpa'];

  /* ---------- Utilitas ---------- */
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function isoHariIni() { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date()); }
  function fmtTanggal(iso) {
    if (!iso) return '-';
    var d = new Date(iso + 'T00:00:00+07:00');
    if (isNaN(d)) return esc(iso);
    return d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });
  }
  function fmtBulan(iso) {
    var d = new Date(iso + '-01T00:00:00+07:00');
    return d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });
  }
  function urut(arr, k) { return arr.slice().sort(function (a, b) { return String(a[k] || '').localeCompare(String(b[k] || ''), 'id'); }); }
  function pill(teks, jenis) { return '<span class="pill pill-' + (jenis || 'draft') + '">' + esc(teks) + '</span>'; }
  function statusPill(s) {
    var m = { 'Terjadwal': 'terjadwal', 'Berlangsung': 'menunggu', 'Selesai': 'aktif', 'Dibatalkan': 'ditolak' };
    return pill(s || 'Terjadwal', m[s] || 'terjadwal');
  }
  function ikon(nama) {
    var p = {
      beranda: 'M3 10l9-7 9 7v10a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
      kalender: 'M3 5h18v16H3z M3 9h18 M8 3v4 M16 3v4',
      data: 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zm0 6c0 1.7 3.6 3 8 3s8-1.3 8-3m-16 6c0 1.7 3.6 3 8 3s8-1.3 8-3',
      materi: 'M4 4h11l5 5v11H4z M15 4v5h5',
      dokumentasi: 'M3 6h18v14H3z M8 14l3-3 3 3 2-2 4 4 M8 10a1 1 0 1 0 0-.01',
      kepengurusan: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21c0-4 4-6 8-6s8 2 8 6',
      laporan: 'M4 20V10 M10 20V4 M16 20v-8 M22 20H2',
      pengaturan: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1-2 3.4-.2-.1a1.7 1.7 0 0 0-1.9.1 1.7 1.7 0 0 0-.8 1.5V22h-4v-.2a1.7 1.7 0 0 0-.8-1.5 1.7 1.7 0 0 0-1.9-.1l-.2.1-2-3.4.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3v-4h.2a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1 2-3.4.2.1a1.7 1.7 0 0 0 1.9-.1A1.7 1.7 0 0 0 9 2.2V2h4v.2a1.7 1.7 0 0 0 .8 1.5 1.7 1.7 0 0 0 1.9.1l.2-.1 2 3.4-.1.1a1.7 1.7 0 0 0-.3 1.8 1.7 1.7 0 0 0 1.5 1h.2v4h-.2a1.7 1.7 0 0 0-1.5 1z',
      tambah: 'M12 5v14 M5 12h14',
      ubah: 'M4 20h4L19 9l-4-4L4 16z',
      hapus: 'M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13',
      unduh: 'M12 4v12 M7 11l5 5 5-5 M4 20h16',
      keluar: 'M9 21H5V3h4 M16 17l5-5-5-5 M21 12H9',
      cari: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z M21 21l-4.3-4.3'
    }[nama] || '';
    return '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + p + '"/></svg>';
  }
  function avatar(url, nama) {
    if (url) return '<img class="avatar" src="' + esc(url) + '" alt="' + esc(nama) + '" loading="lazy">';
    var ini = String(nama || '?').split(/\s+/).map(function (s) { return s.charAt(0); }).slice(0, 2).join('').toUpperCase();
    return '<span class="avatar avatar-ini" aria-hidden="true">' + esc(ini) + '</span>';
  }
  function toast(msg, jenis) {
    var w = $('#toast-wrap'), t = document.createElement('div');
    t.className = 'toast toast-' + (jenis || 'info');
    t.textContent = msg;
    w.appendChild(t);
    setTimeout(function () { t.classList.add('keluar'); setTimeout(function () { t.remove(); }, 250); }, 3200);
  }
  function errMsg(er) { return (er && er.message) || 'Terjadi kesalahan.'; }

  /* ---------- Izin (cermin aturan server; server tetap pemutus akhir) ---------- */
  function bolehTambah(ent) {
    var me = Sesi.me; if (!me) return false;
    if (me.peran === 'admin') return true;
    if (me.peran === 'kepsek') return ['guru', 'kepsek', 'dokumentasi', 'kehadiran'].indexOf(ent) > -1;
    return false;
  }
  function bolehUbah(ent, row) {
    var me = Sesi.me; if (!me) return false;
    if (me.peran === 'admin') return true;
    if (me.peran === 'kepsek') {
      if (ent === 'guru' || ent === 'kepsek') return !row || row.id_sekolah === me.id_sekolah;
      return ent === 'dokumentasi' || ent === 'kehadiran';
    }
    return me.peran === 'guru' && ent === 'guru' && !!row && row.id === me.id_ref;
  }
  function bolehHapus() { return !!Sesi.me && Sesi.me.peran === 'admin'; }

  /* ---------- Skema form (mengikuti kolom sheet di backend) ---------- */
  var SKEMA = {
    sekolah: { label: 'Sekolah', kolom: [
      { k: 'nama', l: 'Nama sekolah', wajib: 1 },
      { k: 'alamat', l: 'Alamat', tipe: 'area' },
      { k: 'id_kepsek', l: 'Kepala sekolah', tipe: 'ref', ref: 'kepsek', kosong: 'Belum ditentukan' }
    ]},
    kepsek: { label: 'Kepala Sekolah', foto: 'foto_link', kolom: [
      { k: 'nama', l: 'Nama', wajib: 1 },
      { k: 'nip', l: 'NIP' },
      { k: 'id_sekolah', l: 'Sekolah', tipe: 'ref', ref: 'sekolah', wajib: 1 },
      { k: 'no_hp', l: 'No. HP' }
    ]},
    guru: { label: 'Guru', foto: 'foto_link', kolom: [
      { k: 'nama', l: 'Nama', wajib: 1 },
      { k: 'nip', l: 'NIP' },
      { k: 'id_sekolah', l: 'Sekolah', tipe: 'ref', ref: 'sekolah', wajib: 1 },
      { k: 'mapel', l: 'Mata pelajaran / kelas' },
      { k: 'no_hp', l: 'No. HP' }
    ]},
    pengurus: { label: 'Pengurus', kolom: [
      { k: 'forum', l: 'Forum', tipe: 'pilih', opsi: FORUM, wajib: 1 },
      { k: 'jabatan', l: 'Jabatan', tipe: 'pilih', opsi: JABATAN, wajib: 1 },
      { k: 'nama', l: 'Nama pengurus', wajib: 1 },
      { k: 'sekolah', l: 'Asal sekolah' },
      { k: 'periode', l: 'Periode (mis. 2026-2028)' }
    ]},
    materi: { label: 'Materi', kolom: [
      { k: 'judul', l: 'Judul materi', wajib: 1 },
      { k: 'forum', l: 'Forum', tipe: 'pilih', opsi: FORUM, wajib: 1 },
      { k: 'deskripsi', l: 'Deskripsi', tipe: 'area' },
      { k: 'berkas_link', l: 'Tautan berkas (Drive)', tipe: 'url' }
    ]},
    tutor: { label: 'Tutor', kolom: [
      { k: 'nama', l: 'Nama tutor / pembicara', wajib: 1 },
      { k: 'keahlian', l: 'Keahlian' },
      { k: 'instansi', l: 'Instansi' },
      { k: 'kontak', l: 'Kontak' }
    ]},
    jadwal: { label: 'Jadwal Kegiatan', kolom: [
      { k: 'forum', l: 'Forum', tipe: 'pilih', opsi: FORUM, wajib: 1 },
      { k: 'tanggal', l: 'Tanggal', tipe: 'tanggal', wajib: 1 },
      { k: 'jam', l: 'Jam', tipe: 'jam', wajib: 1 },
      { k: 'tempat', l: 'Tempat' },
      { k: 'id_materi', l: 'Materi', tipe: 'ref', ref: 'materi', kosong: 'Belum dipilih' },
      { k: 'id_tutor', l: 'Tutor', tipe: 'ref', ref: 'tutor', kosong: 'Belum dipilih' },
      { k: 'status', l: 'Status', tipe: 'pilih', opsi: STATUS_JADWAL }
    ]},
    kehadiran: { label: 'Kehadiran', kolom: [
      { k: 'id_jadwal', l: 'Kegiatan', tipe: 'ref', ref: 'jadwal', wajib: 1, fmt: 'jadwal' },
      { k: 'id_guru', l: 'Guru', tipe: 'ref', ref: 'guru', wajib: 1 },
      { k: 'status_hadir', l: 'Status', tipe: 'pilih', opsi: HADIR, wajib: 1 }
    ]},
    users: { label: 'Pengguna', kolom: [
      { k: 'email', l: 'Email Google', tipe: 'email', wajib: 1 },
      { k: 'nama', l: 'Nama', wajib: 1 },
      { k: 'peran', l: 'Peran', tipe: 'pilih', opsi: PERAN, wajib: 1 },
      { k: 'id_sekolah', l: 'Sekolah', tipe: 'ref', ref: 'sekolah', kosong: 'Tidak terkait sekolah' },
      { k: 'id_ref', l: 'ID guru/kepsek terkait (opsional)' }
    ]}
  };

  // Untuk menampilkan label relasi (id → nama)
  function labelRef(ref, row, lookup) {
    if (ref === 'jadwal') return fmtTanggal(row.tanggal) + ' · ' + (row.forum || '');
    return row.nama || row.judul || row.id;
  }

  /* ---------- Shell ---------- */
  var Shell = {
    menu: [],
    tampil: function (on) { $('#shell').hidden = !on; $('#login').hidden = on; },
    gambarMenu: function () {
      var aktif = (location.hash.replace(/^#\/?/, '').split('?')[0]) || 'beranda';
      $('#menu').innerHTML = this.menu.map(function (m) {
        return '<a href="#/' + m.id + '" class="menu-link' + (m.id === aktif ? ' aktif' : '') + '" data-id="' + m.id + '">' +
          ikon(m.id) + '<span>' + esc(m.label) + '</span></a>';
      }).join('');
      var me = Sesi.me || {};
      $('#user-chip').innerHTML = avatar('', me.nama) + '<span class="user-nama">' + esc(me.nama || '') + '</span>';
    },
    terapkanBoot: function (b) {
      this.menu = b.menu || [];
      try { sessionStorage.setItem('kkg_boot', JSON.stringify(b)); } catch (e) { }
      this.gambarMenu();
    }
  };

  /* ---------- Router ---------- */
  var Router = {
    seq: 0, rute: {},
    daftar: function (id, def) { this.rute[id] = def; },

    parse: function () {
      var h = location.hash.replace(/^#\/?/, '').split('?');
      var q = {};
      (h[1] || '').split('&').forEach(function (kv) {
        if (!kv) return;
        var p = kv.split('=');
        q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || '');
      });
      return { id: h[0] || 'beranda', q: q };
    },

    tampilkan: function () {
      if (!Sesi.me) return;
      var r = this.parse();
      var izin = Shell.menu.some(function (m) { return m.id === r.id; });
      if (!izin || !this.rute[r.id]) { location.hash = '#/beranda'; return; }
      var def = this.rute[r.id];
      var seq = ++this.seq;
      var el = $('#app');
      var ctx = {
        el: el, q: r.q,
        basi: function () { return seq !== Router.seq; }
      };
      var menuMeta = Shell.menu.filter(function (m) { return m.id === r.id; })[0];
      $('#judul-halaman').textContent = def.judul || (menuMeta && menuMeta.label) || '';
      document.title = ($('#judul-halaman').textContent) + ' · KKG & KKKS';
      Shell.gambarMenu();
      if (typeof closeNav === 'function') closeNav();

      var skel = setTimeout(function () {
        if (seq === Router.seq) el.innerHTML = '<div class="skeleton-wrap">' + '<div class="skeleton"></div>'.repeat(3) + '</div>';
      }, 90);
      Promise.resolve().then(function () { return def.render(ctx); }).catch(function (er) {
        if (seq === Router.seq) el.innerHTML = '<div class="card empty"><p>' + esc(errMsg(er)) + '</p>' +
          '<button class="btn btn-sekunder" onclick="KKGRouter.muatUlang()">Coba lagi</button></div>';
      }).then(function () { clearTimeout(skel); el.classList.remove('memuat-ulang'); });

      // Prefetch saat idle untuk menu lain
      if (window.requestIdleCallback) requestIdleCallback(function () { prefetchMenu(); }, { timeout: 2500 });
      else setTimeout(prefetchMenu, 900);
    },

    muatUlang: function () {
      var el = $('#app');
      if (el && el.children.length) el.classList.add('memuat-ulang');
      this.tampilkan();
    }
  };

  function prefetchMenu() {
    Shell.menu.forEach(function (m) {
      var d = Router.rute[m.id];
      if (d && d.muat) Data.prefetch(d.muat({}));
    });
  }

  // Niat pengguna: kursor/jari di menu → ambil data halaman tersebut segera
  document.addEventListener('mouseover', function (e) {
    var a = e.target.closest && e.target.closest('a.menu-link');
    if (!a) return;
    var d = Router.rute[a.dataset.id];
    if (d && d.muat) Data.prefetch(d.muat({}));
  }, { passive: true });

  // Data berubah di latar: render ulang diam, tapi jangan ganggu form/modal yang sedang diisi
  window.onDataBerubah = function () {
    if (Sesi.me && $('#modal').hidden) Router.muatUlang();
  };
  window.onSesiBerakhir = function (pesan) {
    Shell.tampil(false);
    showLogin(pesan || 'Sesi berakhir. Silakan masuk kembali.');
  };

  /* ---------- Modal ---------- */
  function bukaModal(judul, html, onMount) {
    $('#modal-judul').textContent = judul;
    $('#modal-isi').innerHTML = html;
    $('#modal').hidden = false;
    document.body.classList.add('modal-terbuka');
    if (onMount) onMount($('#modal-isi'));
    var first = $('#modal-isi input, #modal-isi select, #modal-isi textarea');
    if (first) first.focus();
  }
  function tutupModal() { $('#modal').hidden = true; $('#modal-isi').innerHTML = ''; document.body.classList.remove('modal-terbuka'); }

  // Form generik dari skema
  function formGenerik(ent, row, lookups, opsi) {
    var s = SKEMA[ent], id = 'f-' + ent;
    var fields = s.kolom.filter(function (c) { return !(opsi && opsi.kecuali && opsi.kecuali.indexOf(c.k) > -1); }).map(function (c) {
      var nilai = row ? (row[c.k] || '') : '';
      if (c.k === 'id_sekolah' && Sesi.me && Sesi.me.peran === 'kepsek' && !row) nilai = Sesi.me.id_sekolah;
      var wajib = c.wajib ? ' required' : '';
      var tanda = c.wajib ? ' <span class="wajib">*</span>' : '';
      var input;
      if (c.tipe === 'area') input = '<textarea name="' + c.k + '" rows="3"' + wajib + '>' + esc(nilai) + '</textarea>';
      else if (c.tipe === 'pilih') {
        input = '<select name="' + c.k + '"' + wajib + '>' + (c.wajib ? '' : '<option value="">-</option>') +
          c.opsi.map(function (o) { return '<option' + (o === nilai ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>';
      } else if (c.tipe === 'ref') {
        var daftar = (lookups[c.ref] || []).slice();
        if (c.k === 'id_sekolah' && Sesi.me && Sesi.me.peran === 'kepsek') daftar = daftar.filter(function (r) { return r.id === Sesi.me.id_sekolah; });
        input = '<select name="' + c.k + '"' + wajib + '>' + (c.wajib ? '' : '<option value="">' + esc(c.kosong || '-') + '</option>') +
          daftar.map(function (r) {
            return '<option value="' + esc(r.id) + '"' + (r.id === nilai ? ' selected' : '') + '>' + esc(labelRef(c.ref, r, lookups)) + '</option>';
          }).join('') + '</select>';
      } else {
        var t = c.tipe === 'tanggal' ? 'date' : c.tipe === 'jam' ? 'time' : c.tipe === 'url' ? 'url' : c.tipe === 'email' ? 'email' : 'text';
        if (c.k === 'tanggal' && !nilai) nilai = isoHariIni();
        input = '<input type="' + t + '" name="' + c.k + '" value="' + esc(nilai) + '"' + wajib + '>';
      }
      return '<label class="field"><span>' + esc(c.l) + tanda + '</span>' + input + '<small class="err" data-err="' + c.k + '"></small></label>';
    }).join('');

    var foto = '';
    if (s.foto) {
      foto = '<label class="field"><span>Foto</span>' +
        '<input type="file" name="__foto" accept="image/jpeg,image/png,image/webp">' +
        '<small class="caption">JPG/PNG/WEBP, maksimal sekitar 4 MB.</small></label>';
    }
    return '<form id="' + id + '" class="form" novalidate>' + fields + foto +
      '<div class="form-aksi"><button type="button" class="btn btn-sekunder" data-batal>Batal</button>' +
      '<button type="submit" class="btn btn-utama">Simpan</button></div></form>';
  }

  function bacaFile(file) {
    return new Promise(function (ok, gagal) {
      var r = new FileReader();
      r.onload = function () { ok({ base64: String(r.result).split(',')[1], mime: file.type }); };
      r.onerror = function () { gagal(new Error('Berkas tidak dapat dibaca.')); };
      r.readAsDataURL(file);
    });
  }

  // Pasang perilaku form: validasi, simpan, unggah foto
  function pasangForm(ent, row, onSelesai) {
    var f = $('#f-' + ent);
    if (!f) return;
    f.addEventListener('click', function (e) { if (e.target.hasAttribute('data-batal')) tutupModal(); });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var obj = {}, kosong = [];
      SKEMA[ent].kolom.forEach(function (c) {
        var el = f.elements[c.k];
        if (!el) return;
        obj[c.k] = String(el.value || '').trim();
        if (c.wajib && !obj[c.k]) kosong.push(c.k);
      });
      f.querySelectorAll('[data-err]').forEach(function (s) { s.textContent = ''; });
      if (kosong.length) {
        kosong.forEach(function (k) { var s = f.querySelector('[data-err="' + k + '"]'); if (s) s.textContent = 'Wajib diisi.'; });
        toast('Lengkapi isian yang wajib.', 'warning');
        return;
      }
      if (row && row.id) obj.id = row.id;
      var btn = f.querySelector('[type=submit]'); btn.disabled = true; btn.textContent = 'Menyimpan…';
      var fileEl = f.elements.__foto;
      var langkah = Promise.resolve();
      if (fileEl && fileEl.files && fileEl.files[0]) {
        langkah = bacaFile(fileEl.files[0]).then(function (b) {
          return K.Unggah(b.base64, b.mime, ent).then(function (r) { obj[SKEMA[ent].foto] = r.url; });
        });
      }
      langkah.then(function () { return T(ent, obj); }).then(function () {
        tutupModal(); toast('Data berhasil disimpan.', 'sukses');
        if (onSelesai) onSelesai();
      }).catch(function (er) {
        btn.disabled = false; btn.textContent = 'Simpan';
        if (er && er.fields) {
          er.fields.forEach(function (k) { var s = f.querySelector('[data-err="' + k + '"]'); if (s) s.textContent = er.message; });
        }
        toast(errMsg(er), 'error');
      });
    });
  }

  function konfirmasiHapus(judul, teks, onYa) {
    bukaModal('Hapus ' + judul + '?',
      '<p class="muted">' + esc(teks) + ' Tindakan ini tidak dapat dibatalkan.</p>' +
      '<div class="form-aksi"><button class="btn btn-sekunder" data-batal>Batal</button>' +
      '<button class="btn btn-bahaya" id="ya-hapus">Hapus</button></div>',
      function (m) {
        m.querySelector('[data-batal]').onclick = tutupModal;
        m.querySelector('#ya-hapus').onclick = function () {
          this.disabled = true;
          onYa().then(function () { tutupModal(); toast('Data dihapus.', 'sukses'); })
            .catch(function (er) { toast(errMsg(er), 'error'); tutupModal(); });
        };
      });
  }

  /* ---------- Komponen tabel data ---------- */
  function tabelData(ent, baris, cols, opsi) {
    if (!baris.length) return emptyState('Belum ada data ' + (SKEMA[ent] ? SKEMA[ent].label.toLowerCase() : '') + '.', opsi);
    var head = cols.map(function (c) { return '<th>' + esc(c.l) + '</th>'; }).join('');
    var body = baris.map(function (r) {
      var sel = cols.map(function (c) { return '<td>' + (c.render ? c.render(r) : esc(r[c.k])) + '</td>'; }).join('');
      var aksi = '';
      if (bolehUbah(ent, r)) aksi += '<button class="icon-btn" data-ubah="' + esc(r.id) + '" aria-label="Ubah">' + ikon('ubah') + '</button>';
      if (bolehHapus()) aksi += '<button class="icon-btn icon-bahaya" data-hapus="' + esc(r.id) + '" aria-label="Hapus">' + ikon('hapus') + '</button>';
      return '<tr>' + sel + '<td class="aksi">' + aksi + '</td></tr>';
    }).join('');
    return '<div class="tabel-wrap"><table class="tabel"><thead><tr>' + head + '<th></th></tr></thead><tbody>' + body + '</tbody></table></div>';
  }
  function emptyState(pesan, opsi) {
    var tombol = opsi && opsi.tambahEnt && bolehTambah(opsi.tambahEnt)
      ? '<button class="btn btn-utama" data-tambah="' + opsi.tambahEnt + '">' + ikon('tambah') + 'Tambah</button>' : '';
    return '<div class="card empty"><svg class="empty-ilus" viewBox="0 0 64 64" aria-hidden="true"><rect x="10" y="14" width="44" height="36" rx="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M18 28h28M18 36h18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' +
      '<p>' + esc(pesan) + '</p>' + tombol + '</div>';
  }

  // Pasang handler tambah/ubah/hapus pada area halaman (delegasi)
  function pasangAksiData(el, ent, opsi) {
    el.onclick = function (e) {
      var t = e.target.closest('[data-tambah],[data-ubah],[data-hapus]');
      if (!t) return;
      var id = t.dataset.ubah || t.dataset.hapus;
      if (t.dataset.tambah) return bukaFormTambah(ent, opsi);
      if (t.dataset.ubah) return opsi.cariBaris(id).then(function (row) { bukaFormUbah(ent, row, opsi); });
      if (t.dataset.hapus) return opsi.cariBaris(id).then(function (row) {
        konfirmasiHapus(SKEMA[ent].label, opsi.labelBaris(row) + '.', function () {
          return H(ent, id).then(function () { Router.muatUlang(); });
        });
      });
    };
  }

  function bukaFormTambah(ent, opsi) {
    lookupsUntuk(ent).then(function (lk) {
      bukaModal('Tambah ' + SKEMA[ent].label, formGenerik(ent, null, lk), function () {
        pasangForm(ent, null, function () { Router.muatUlang(); });
      });
    }).catch(function (er) { toast(errMsg(er), 'error'); });
  }
  function bukaFormUbah(ent, row, opsi) {
    lookupsUntuk(ent).then(function (lk) {
      bukaModal('Ubah ' + SKEMA[ent].label, formGenerik(ent, row, lk), function () {
        pasangForm(ent, row, function () { Router.muatUlang(); });
      });
    }).catch(function (er) { toast(errMsg(er), 'error'); });
  }

  // Daftar relasi untuk dropdown form
  function lookupsUntuk(ent) {
    var refs = {};
    SKEMA[ent].kolom.forEach(function (c) { if (c.tipe === 'ref') refs[c.ref] = 1; });
    var keys = Object.keys(refs);
    return Promise.all(keys.map(function (r) { return Q(r); })).then(function (hasil) {
      var lk = {};
      keys.forEach(function (r, i) { lk[r] = hasil[i]; });
      return lk;
    });
  }

  /* ---------- HALAMAN: BERANDA ---------- */
  Router.daftar('beranda', {
    judul: 'Beranda',
    muat: function () { return [['data.list', { ent: 'sekolah' }], ['data.list', { ent: 'guru' }], ['data.list', { ent: 'kepsek' }], ['data.list', { ent: 'jadwal' }], ['data.list', { ent: 'pengurus' }], ['data.list', { ent: 'dokumentasi' }]]; },
    render: function (ctx) {
      return Promise.all([Q('sekolah'), Q('guru'), Q('kepsek'), Q('jadwal'), Q('pengurus'), Q('dokumentasi')]).then(function (h) {
        if (ctx.basi()) return;
        var sekolah = h[0], guru = h[1], kepsek = h[2], jadwal = h[3], pengurus = h[4], dok = h[5];
        var hari = isoHariIni(), bulan = hari.slice(0, 7);
        var akan = jadwal.filter(function (j) { return j.tanggal >= hari && j.status !== 'Dibatalkan'; })
          .sort(function (a, b) { return a.tanggal < b.tanggal ? -1 : 1; }).slice(0, 4);
        var bulanIni = jadwal.filter(function (j) { return String(j.tanggal).slice(0, 7) === bulan; }).length;
        var me = Sesi.me || {};

        var stat = function (label, val, ic) {
          return '<div class="card stat"><div class="stat-ikon">' + ikon(ic) + '</div><div><div class="stat-val">' + val + '</div><div class="caption">' + label + '</div></div></div>';
        };

        var terdekat = akan.length ? akan.map(function (j) {
          return '<li class="item-jadwal"><div class="tgl"><span>' + esc(String(j.tanggal).slice(8, 10)) + '</span><small>' +
            esc(new Date(j.tanggal + 'T00:00:00+07:00').toLocaleDateString('id-ID', { month: 'short', timeZone: 'Asia/Jakarta' })) + '</small></div>' +
            '<div><strong>' + esc(j.forum) + ' · ' + esc(j.jam || '') + '</strong><div class="caption">' + esc(j.tempat || 'Tempat belum ditentukan') + '</div></div>' +
            statusPill(j.status) + '</li>';
        }).join('') : '<li class="muted">Belum ada kegiatan terdekat.</li>';

        // Bagan kepengurusan: Pembina = seluruh kepsek; pengurus inti; anggota per sekolah
        var pembina = kepsek.map(function (k) { return '<span class="chip">' + esc(k.nama) + '</span>'; }).join('') || '<span class="muted">Belum diisi</span>';
        var inti = JABATAN.slice(1, 4).map(function (jab) {
          var o = pengurus.filter(function (p) { return p.jabatan === jab; });
          return '<div class="bagan-baris"><span class="label-jab">' + esc(jab) + '</span><span>' +
            (o.length ? o.map(function (p) { return esc(p.nama) + ' <small class="caption">(' + esc(p.forum) + ')</small>'; }).join(', ') : '<span class="muted">Belum diisi</span>') + '</span></div>';
        }).join('');
        var anggota = sekolah.map(function (s) {
          var g = guru.filter(function (x) { return x.id_sekolah === s.id; });
          return '<div class="sekolah-anggota"><strong>' + esc(s.nama) + '</strong><div class="caption">' +
            (g.length ? g.map(function (x) { return esc(x.nama); }).join(' · ') : 'Belum ada guru terdaftar') + '</div></div>';
        }).join('');

        ctx.el.innerHTML =
          '<section class="hero card"><div><h1>Selamat datang, ' + esc(me.nama || '') + '</h1>' +
          '<p class="muted">Peran Anda: <strong>' + esc(me.peran === 'admin' ? 'Admin' : me.peran === 'kepsek' ? 'Kepala Sekolah' : 'Guru') + '</strong></p></div></section>' +
          '<section class="stats">' +
          stat('Sekolah', sekolah.length, 'beranda') + stat('Guru', guru.length, 'data') +
          stat('Kegiatan bulan ini', bulanIni, 'kalender') + stat('Dokumentasi', dok.length, 'dokumentasi') +
          '</section>' +
          '<div class="grid-2">' +
          '<section class="card"><h2>Kegiatan Terdekat</h2><ul class="daftar-jadwal">' + terdekat + '</ul></section>' +
          '<section class="card"><h2>Bagan Kepengurusan</h2>' +
          '<div class="bagan-baris"><span class="label-jab">Penasehat / Pembina</span><span class="chips">' + pembina + '</span></div>' +
          inti + '<h3>Anggota per sekolah</h3>' + anggota + '</section>' +
          '</div>';
      });
    }
  });

  /* ---------- HALAMAN: KALENDER ---------- */
  Router.daftar('kalender', {
    judul: 'Kalender Kegiatan',
    muat: function () { return [['data.list', { ent: 'jadwal' }], ['data.list', { ent: 'materi' }], ['data.list', { ent: 'tutor' }]]; },
    render: function (ctx) {
      var forum = ctx.q.forum || 'Semua';
      return Promise.all([Q('jadwal'), Q('materi'), Q('tutor')]).then(function (h) {
        if (ctx.basi()) return;
        var materi = {}, tutor = {};
        h[1].forEach(function (m) { materi[m.id] = m.judul; });
        h[2].forEach(function (t) { tutor[t.id] = t.nama; });
        var data = h[0].filter(function (j) { return forum === 'Semua' || j.forum === forum; })
          .sort(function (a, b) { return a.tanggal < b.tanggal ? -1 : a.tanggal > b.tanggal ? 1 : String(a.jam).localeCompare(String(b.jam)); });

        var grup = {};
        data.forEach(function (j) { var k = String(j.tanggal).slice(0, 7); (grup[k] = grup[k] || []).push(j); });
        var filter = ['Semua'].concat(FORUM).map(function (f) {
          return '<a class="chip-filter' + (f === forum ? ' aktif' : '') + '" href="#/kalender?forum=' + encodeURIComponent(f) + '">' + esc(f) + '</a>';
        }).join('');

        var isi = Object.keys(grup).sort().map(function (bln) {
          return '<h2 class="bulan">' + esc(fmtBulan(bln)) + '</h2>' + grup[bln].map(function (j) {
            return '<article class="card kegiatan"><div class="tgl tgl-besar"><span>' + esc(String(j.tanggal).slice(8, 10)) + '</span></div>' +
              '<div class="kegiatan-info"><strong>' + esc(j.forum) + ' · ' + esc(j.jam || '') + '</strong>' +
              '<div class="caption">' + esc(fmtTanggal(j.tanggal)) + ' · ' + esc(j.tempat || '-') + '</div>' +
              '<div class="caption">Materi: ' + esc(materi[j.id_materi] || '-') + ' · Tutor: ' + esc(tutor[j.id_tutor] || '-') + '</div></div>' +
              '<div class="kegiatan-aksi">' + statusPill(j.status) +
              (bolehUbah('jadwal') ? '<button class="icon-btn" data-ubah="' + esc(j.id) + '" aria-label="Ubah">' + ikon('ubah') + '</button>' : '') +
              (bolehHapus() ? '<button class="icon-btn icon-bahaya" data-hapus="' + esc(j.id) + '" aria-label="Hapus">' + ikon('hapus') + '</button>' : '') +
              '</div></article>';
          }).join('');
        }).join('');

        var tambah = bolehTambah('jadwal') ? '<button class="btn btn-utama" data-tambah="jadwal">' + ikon('tambah') + 'Tambah Jadwal</button>' : '';
        ctx.el.innerHTML = '<div class="toolbar"><div class="chips-filter">' + filter + '</div>' + tambah + '</div>' +
          (isi || emptyState('Belum ada jadwal kegiatan.', null));

        pasangAksiData(ctx.el, 'jadwal', {
          cariBaris: function (id) { return Promise.resolve(h[0].filter(function (r) { return r.id === id; })[0]); },
          labelBaris: function (r) { return fmtTanggal(r.tanggal) + ' pukul ' + (r.jam || ''); }
        });
      });
    }
  });

  /* ---------- HALAMAN: DATA ---------- */
  Router.daftar('data', {
    judul: 'Data Sekolah',
    muat: function (q) { var e = (q && q.ent) || 'sekolah'; return [['data.list', { ent: e }], ['data.list', { ent: 'sekolah' }]]; },
    render: function (ctx) {
      var tabs = [['sekolah', 'Sekolah'], ['kepsek', 'Kepala Sekolah'], ['guru', 'Guru']];
      if (Sesi.me && Sesi.me.peran === 'admin') tabs.push(['users', 'Pengguna']);
      var ent = ctx.q.ent && tabs.some(function (t) { return t[0] === ctx.q.ent; }) ? ctx.q.ent : 'sekolah';
      var cari = (ctx.q.cari || '').toLowerCase();
      return Promise.all([Q(ent), Q('sekolah')]).then(function (h) {
        if (ctx.basi()) return;
        var rows = h[0], sekolah = {};
        h[1].forEach(function (s) { sekolah[s.id] = s.nama; });
        var namaSekolah = function (r) { return sekolah[r.id_sekolah] || r.id_sekolah || '-'; };
        if (cari) rows = rows.filter(function (r) { return JSON.stringify(r).toLowerCase().indexOf(cari) > -1; });
        rows = urut(rows, 'nama');

        var kolom = {
          sekolah: [{ k: 'nama', l: 'Nama', render: function (r) { return '<strong>' + esc(r.nama) + '</strong>'; } }, { k: 'alamat', l: 'Alamat' }],
          kepsek: [{ k: 'nama', l: 'Nama', render: function (r) { return '<div class="orang">' + avatar(r.foto_link, r.nama) + '<strong>' + esc(r.nama) + '</strong></div>'; } },
            { k: 'nip', l: 'NIP' }, { k: 'sekolah', l: 'Sekolah', render: function (r) { return esc(namaSekolah(r)); } }],
          guru: [{ k: 'nama', l: 'Nama', render: function (r) { return '<div class="orang">' + avatar(r.foto_link, r.nama) + '<strong>' + esc(r.nama) + '</strong></div>'; } },
            { k: 'nip', l: 'NIP' }, { k: 'sekolah', l: 'Sekolah', render: function (r) { return esc(namaSekolah(r)); } }, { k: 'mapel', l: 'Mapel / Kelas' }],
          users: [{ k: 'nama', l: 'Nama' }, { k: 'email', l: 'Email' }, { k: 'peran', l: 'Peran', render: function (r) { return pill(r.peran, r.peran === 'admin' ? 'terjadwal' : 'draft'); } }]
        }[ent];

        var kontrol = '<div class="toolbar"><form class="cari" method="get" action="#/data"><input type="hidden" name="ent" value="' + ent + '">' +
          '<label class="cari-box">' + ikon('cari') + '<input name="cari" value="' + esc(ctx.q.cari || '') + '" placeholder="Cari nama..." aria-label="Cari"></label></form>' +
          (bolehTambah(ent) ? '<button class="btn btn-utama" data-tambah="' + ent + '">' + ikon('tambah') + 'Tambah</button>' : '') + '</div>';

        ctx.el.innerHTML = '<nav class="tab-bar" role="tablist">' + tabs.map(function (t) {
          return '<a href="#/data?ent=' + t[0] + '" class="tab' + (t[0] === ent ? ' aktif' : '') + '">' + esc(t[1]) + '</a>';
        }).join('') + '</nav>' + kontrol +
          '<div class="card kartu-tabel">' + tabelData(ent, rows, kolom, { tambahEnt: ent }) + '</div>';

        pasangAksiData(ctx.el, ent, {
          cariBaris: function (id) { return Promise.resolve(h[0].filter(function (r) { return r.id === id; })[0]); },
          labelBaris: function (r) { return r.nama || r.judul || r.email || ''; }
        });
      });
    }
  });

  /* ---------- HALAMAN: MATERI & TUTOR ---------- */
  Router.daftar('materi', {
    judul: 'Materi & Tutor',
    muat: function () { return [['data.list', { ent: 'materi' }], ['data.list', { ent: 'tutor' }]]; },
    render: function (ctx) {
      return Promise.all([Q('materi'), Q('tutor')]).then(function (h) {
        if (ctx.basi()) return;
        var materi = urut(h[0], 'judul'), tutor = urut(h[1], 'nama');
        var kartuMateri = materi.length ? materi.map(function (m) {
          return '<article class="card kartu-materi"><div class="kartu-head">' + pill(m.forum, m.forum === 'KKG' ? 'aktif' : 'terjadwal') + '</div>' +
            '<h3>' + esc(m.judul) + '</h3><p class="muted">' + esc(m.deskripsi || '') + '</p>' +
            '<div class="kartu-aksi">' + (m.berkas_link ? '<a class="btn btn-sekunder" href="' + esc(m.berkas_link) + '" target="_blank" rel="noopener">Buka Berkas</a>' : '') +
            (bolehUbah('materi') ? '<button class="icon-btn" data-ubah="' + esc(m.id) + '" data-ent="materi" aria-label="Ubah">' + ikon('ubah') + '</button>' : '') +
            (bolehHapus() ? '<button class="icon-btn icon-bahaya" data-hapus="' + esc(m.id) + '" data-ent="materi" aria-label="Hapus">' + ikon('hapus') + '</button>' : '') +
            '</div></article>';
        }).join('') : emptyState('Belum ada materi.', { tambahEnt: 'materi' });

        var kartuTutor = tutor.length ? tutor.map(function (t) {
          return '<article class="card kartu-tutor">' + avatar('', t.nama) + '<div class="tutor-info"><strong>' + esc(t.nama) + '</strong>' +
            '<div class="caption">' + esc(t.keahlian || '') + '</div><div class="caption">' + esc(t.instansi || '') + '</div></div>' +
            '<div class="kartu-aksi">' +
            (bolehUbah('tutor') ? '<button class="icon-btn" data-ubah="' + esc(t.id) + '" data-ent="tutor" aria-label="Ubah">' + ikon('ubah') + '</button>' : '') +
            (bolehHapus() ? '<button class="icon-btn icon-bahaya" data-hapus="' + esc(t.id) + '" data-ent="tutor" aria-label="Hapus">' + ikon('hapus') + '</button>' : '') +
            '</div></article>';
        }).join('') : emptyState('Belum ada tutor.', { tambahEnt: 'tutor' });

        ctx.el.innerHTML = '<div class="toolbar"><h2>Materi KKG &amp; KKKS</h2>' +
          (bolehTambah('materi') ? '<button class="btn btn-utama" data-tambah="materi">' + ikon('tambah') + 'Tambah Materi</button>' : '') + '</div>' +
          '<div class="grid-materi">' + kartuMateri + '</div>' +
          '<div class="toolbar"><h2>Tutor / Pembicara</h2>' +
          (bolehTambah('tutor') ? '<button class="btn btn-utama" data-tambah="tutor">' + ikon('tambah') + 'Tambah Tutor</button>' : '') + '</div>' +
          '<div class="grid-tutor">' + kartuTutor + '</div>';

        // Dua entitas dalam satu halaman: ent diambil dari data-ent
        ctx.el.onclick = function (e) {
          var t = e.target.closest('[data-tambah],[data-ubah],[data-hapus]');
          if (!t) return;
          var ent = t.dataset.ent || t.dataset.tambah;
          var id = t.dataset.ubah || t.dataset.hapus;
          if (t.dataset.tambah) return bukaFormTambah(ent, null);
          var lista = ent === 'materi' ? materi : tutor;
          var row = lista.filter(function (r) { return r.id === id; })[0];
          if (t.dataset.ubah) return bukaFormUbah(ent, row, null);
          konfirmasiHapus(SKEMA[ent].label, (row.nama || row.judul) + '.', function () {
            return H(ent, id).then(function () { Router.muatUlang(); });
          });
        };
      });
    }
  });

  /* ---------- HALAMAN: DOKUMENTASI ---------- */
  Router.daftar('dokumentasi', {
    judul: 'Dokumentasi',
    muat: function () { return [['data.list', { ent: 'dokumentasi' }], ['data.list', { ent: 'jadwal' }]]; },
    render: function (ctx) {
      return Promise.all([Q('dokumentasi'), Q('jadwal')]).then(function (h) {
        if (ctx.basi()) return;
        var jadwal = {}; h[1].forEach(function (j) { jadwal[j.id] = j; });
        var grup = {};
        h[0].forEach(function (d) { (grup[d.id_jadwal || '-'] = grup[d.id_jadwal || '-'] || []).push(d); });
        var kunci = Object.keys(grup).sort(function (a, b) {
          var ta = jadwal[a] ? jadwal[a].tanggal : '', tb = jadwal[b] ? jadwal[b].tanggal : '';
          return ta < tb ? 1 : -1;
        });

        var tombolUnggah = bolehTambah('dokumentasi') ? '<button class="btn btn-utama" id="btn-unggah">' + ikon('tambah') + 'Unggah Dokumentasi</button>' : '';
        var isi = kunci.length ? kunci.map(function (k) {
          var j = jadwal[k];
          return '<section class="card grup-dok"><header><strong>' + esc(j ? j.forum + ' · ' + fmtTanggal(j.tanggal) : 'Kegiatan tidak ditemukan') + '</strong>' +
            '<span class="caption">' + grup[k].length + ' foto</span></header><div class="galeri">' +
            grup[k].map(function (d) {
              return '<figure class="foto"><img src="' + esc(d.link_foto) + '" alt="' + esc(d.judul) + '" loading="lazy">' +
                '<figcaption>' + esc(d.judul) + (d.keterangan ? '<br><small class="caption">' + esc(d.keterangan) + '</small>' : '') + '</figcaption></figure>';
            }).join('') + '</div></section>';
        }).join('') : emptyState('Belum ada dokumentasi kegiatan.', null);

        ctx.el.innerHTML = '<div class="toolbar"><h2>Galeri Kegiatan</h2>' + tombolUnggah + '</div>' + isi;

        var btn = $('#btn-unggah', ctx.el);
        if (btn) btn.onclick = function () { bukaFormDokumentasi(h[1]); };
      });
    }
  });

  function bukaFormDokumentasi(jadwal) {
    var opsi = jadwal.slice().sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : -1; }).map(function (j) {
      return '<option value="' + esc(j.id) + '">' + esc(fmtTanggal(j.tanggal) + ' · ' + j.forum) + '</option>';
    }).join('');
    bukaModal('Unggah Dokumentasi',
      '<form id="f-dok" class="form" novalidate>' +
      '<label class="field"><span>Kegiatan <span class="wajib">*</span></span><select name="id_jadwal" required>' + opsi + '</select></label>' +
      '<label class="field"><span>Judul <span class="wajib">*</span></span><input name="judul" required></label>' +
      '<label class="field"><span>Tanggal</span><input type="date" name="tanggal" value="' + isoHariIni() + '"></label>' +
      '<label class="field"><span>Keterangan</span><textarea name="keterangan" rows="2"></textarea></label>' +
      '<label class="field"><span>Foto (bisa lebih dari satu) <span class="wajib">*</span></span><input type="file" name="foto" accept="image/jpeg,image/png,image/webp" multiple required></label>' +
      '<div class="form-aksi"><button type="button" class="btn btn-sekunder" data-batal>Batal</button><button type="submit" class="btn btn-utama">Unggah</button></div></form>',
      function (m) {
        var f = m.querySelector('#f-dok');
        f.addEventListener('click', function (e) { if (e.target.hasAttribute('data-batal')) tutupModal(); });
        f.addEventListener('submit', function (e) {
          e.preventDefault();
          var files = Array.prototype.slice.call(f.elements.foto.files || []);
          if (!f.elements.judul.value.trim() || !files.length) { toast('Judul dan foto wajib diisi.', 'warning'); return; }
          var btn = f.querySelector('[type=submit]'); btn.disabled = true; btn.textContent = 'Mengunggah…';
          var berhasil = 0;
          files.reduce(function (p, file, i) {
            return p.then(function () {
              return bacaFile(file).then(function (b) {
                return K.Unggah(b.base64, b.mime, 'dok').then(function (r) {
                  return T('dokumentasi', {
                    id_jadwal: f.elements.id_jadwal.value,
                    judul: files.length > 1 ? f.elements.judul.value.trim() + ' (' + (i + 1) + ')' : f.elements.judul.value.trim(),
                    tanggal: f.elements.tanggal.value || isoHariIni(),
                    link_foto: r.url,
                    keterangan: f.elements.keterangan.value.trim()
                  });
                }).then(function () { berhasil++; });
              });
            });
          }, Promise.resolve()).then(function () {
            tutupModal(); toast(berhasil + ' foto berhasil diunggah.', 'sukses'); Router.muatUlang();
          }).catch(function (er) {
            btn.disabled = false; btn.textContent = 'Unggah';
            toast(errMsg(er) + (berhasil ? ' (' + berhasil + ' foto sudah tersimpan)' : ''), 'error');
            if (berhasil) Router.muatUlang();
          });
        });
      });
  }

  /* ---------- HALAMAN: KEPENGURUSAN ---------- */
  Router.daftar('kepengurusan', {
    judul: 'Kepengurusan',
    muat: function () { return [['data.list', { ent: 'pengurus' }]]; },
    render: function (ctx) {
      return Q('pengurus').then(function (rows) {
        if (ctx.basi()) return;
        var forum = ctx.q.forum || 'KKG';
        var list = rows.filter(function (p) { return p.forum === forum; });
        var urutan = function (p) { return JABATAN.indexOf(p.jabatan); };
        list = list.slice().sort(function (a, b) { return urutan(a) - urutan(b); });
        var kolom = [
          { k: 'jabatan', l: 'Jabatan', render: function (r) { return pill(r.jabatan, r.jabatan === 'Pembina' ? 'terjadwal' : r.jabatan === 'Ketua' ? 'aktif' : 'draft'); } },
          { k: 'nama', l: 'Nama', render: function (r) { return '<strong>' + esc(r.nama) + '</strong>'; } },
          { k: 'sekolah', l: 'Asal sekolah' },
          { k: 'periode', l: 'Periode' }
        ];
        var tabs = FORUM.map(function (f) {
          return '<a href="#/kepengurusan?forum=' + f + '" class="tab' + (f === forum ? ' aktif' : '') + '">' + f + '</a>';
        }).join('');
        ctx.el.innerHTML = '<nav class="tab-bar">' + tabs + '</nav>' +
          '<div class="toolbar"><h2>Struktur Pengurus ' + esc(forum) + '</h2>' +
          (bolehTambah('pengurus') ? '<button class="btn btn-utama" data-tambah="pengurus">' + ikon('tambah') + 'Tambah Pengurus</button>' : '') + '</div>' +
          '<div class="card kartu-tabel">' + tabelData('pengurus', list, kolom, { tambahEnt: 'pengurus' }) + '</div>';
        pasangAksiData(ctx.el, 'pengurus', {
          cariBaris: function (id) { return Promise.resolve(rows.filter(function (r) { return r.id === id; })[0]); },
          labelBaris: function (r) { return r.jabatan + ' — ' + r.nama; }
        });
      });
    }
  });

  /* ---------- HALAMAN: LAPORAN ---------- */
  Router.daftar('laporan', {
    judul: 'Laporan Kegiatan',
    muat: function () { return [['laporan.ringkas', { forum: 'Semua' }]]; },
    render: function (ctx) {
      var forum = ctx.q.forum || 'Semua', dari = ctx.q.dari || '', sampai = ctx.q.sampai || '';
      return QA('laporan.ringkas', { forum: forum, dari: dari, sampai: sampai }).then(function (L) {
        if (ctx.basi()) return;
        var r = L.ringkasan, st = L.status || {}, hs = L.hadirPerSekolah || {};
        var maks = Math.max.apply(null, [1].concat(Object.keys(hs).map(function (k) { return hs[k]; })));
        var namaSekolah = Object.keys(hs).sort();

        // Diagram batang SVG: kehadiran per sekolah
        var lebarBar = 560, tinggi = 28, gap = 10;
        var bar = namaSekolah.length ? '<svg class="grafik" viewBox="0 0 ' + lebarBar + ' ' + (namaSekolah.length * (tinggi + gap) + 10) + '" role="img" aria-label="Kehadiran per sekolah">' +
          namaSekolah.map(function (n, i) {
            var lebar = Math.round((hs[n] / maks) * 300), y = i * (tinggi + gap) + 5;
            return '<text x="0" y="' + (y + 18) + '" class="sumbu">' + esc(n.length > 26 ? n.slice(0, 25) + '…' : n) + '</text>' +
              '<rect x="200" y="' + y + '" width="' + lebar + '" height="' + tinggi + '" rx="6" fill="#1E6FD9"/>' +
              '<text x="' + (210 + lebar) + '" y="' + (y + 18) + '" class="nilai">' + hs[n] + '</text>';
          }).join('') + '</svg>' : '<p class="muted">Belum ada data kehadiran pada rentang ini.</p>';

        var totalSt = Object.keys(st).reduce(function (a, k) { return a + st[k]; }, 0) || 1;
        var statusBar = Object.keys(st).length ? Object.keys(st).map(function (k) {
          return '<div class="status-baris"><span>' + statusPill(k) + '</span><div class="track"><div class="fill" style="width:' + Math.round(st[k] / totalSt * 100) + '%"></div></div><strong>' + st[k] + '</strong></div>';
        }).join('') : '<p class="muted">Belum ada kegiatan.</p>';

        var filter = '<form class="filter card" method="get" action="#/laporan">' +
          '<label class="field"><span>Forum</span><select name="forum">' + ['Semua'].concat(FORUM).map(function (f) { return '<option' + (f === forum ? ' selected' : '') + '>' + f + '</option>'; }).join('') + '</select></label>' +
          '<label class="field"><span>Dari</span><input type="date" name="dari" value="' + esc(dari) + '"></label>' +
          '<label class="field"><span>Sampai</span><input type="date" name="sampai" value="' + esc(sampai) + '"></label>' +
          '<button class="btn btn-utama" type="submit">Terapkan</button></form>';

        ctx.el.innerHTML = filter +
          '<div class="stats">' +
          '<div class="card stat"><div><div class="stat-val">' + r.totalKegiatan + '</div><div class="caption">Total kegiatan</div></div></div>' +
          '<div class="card stat"><div><div class="stat-val">' + r.sudahDokumentasi + '</div><div class="caption">Sudah berdokumentasi</div></div></div>' +
          '<div class="card stat"><div><div class="stat-val">' + r.totalMateri + '</div><div class="caption">Materi</div></div></div>' +
          '<div class="card stat"><div><div class="stat-val">' + r.totalTutor + '</div><div class="caption">Tutor</div></div></div>' +
          '</div>' +
          '<div class="grid-2">' +
          '<section class="card"><h2>Kehadiran per Sekolah</h2>' + bar + '</section>' +
          '<section class="card"><h2>Status Kegiatan</h2>' + statusBar + '</section>' +
          '</div>' +
          '<div class="toolbar"><h2>Rincian Kegiatan</h2><div class="aksi-grup">' +
          '<button class="btn btn-sekunder" id="btn-csv">' + ikon('unduh') + 'Unduh Excel (CSV)</button>' +
          '<button class="btn btn-utama" id="btn-pdf">' + ikon('unduh') + 'Simpan PDF</button></div></div>' +
          '<div class="card kartu-tabel" id="area-cetak">' + tabelLaporan(L.baris) + '</div>';

        $('#btn-csv', ctx.el).onclick = function () { unduhCsv(L.baris); };
        $('#btn-pdf', ctx.el).onclick = function () { window.print(); };
      });
    }
  });

  function tabelLaporan(baris) {
    if (!baris.length) return emptyState('Tidak ada kegiatan pada filter ini.', null);
    return '<div class="tabel-wrap"><table class="tabel"><thead><tr><th>Tanggal</th><th>Jam</th><th>Forum</th><th>Tempat</th><th>Materi</th><th>Tutor</th><th>Status</th><th>Dokumentasi</th></tr></thead><tbody>' +
      baris.map(function (b) {
        return '<tr><td>' + esc(fmtTanggal(b.tanggal)) + '</td><td>' + esc(b.jam) + '</td><td>' + esc(b.forum) + '</td><td>' + esc(b.tempat) + '</td><td>' + esc(b.materi) + '</td><td>' + esc(b.tutor) + '</td><td>' + statusPill(b.status) + '</td><td>' + esc(b.dokumentasi) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }

  function unduhCsv(baris) {
    var kepala = ['Tanggal', 'Jam', 'Forum', 'Tempat', 'Materi', 'Tutor', 'Status', 'Dokumentasi'];
    var kutip = function (v) { return '"' + String(v === undefined || v === null ? '' : v).replace(/"/g, '""') + '"'; };
    var isi = [kepala.join(',')].concat(baris.map(function (b) {
      return [b.tanggal, b.jam, b.forum, b.tempat, b.materi, b.tutor, b.status, b.dokumentasi].map(kutip).join(',');
    })).join('\r\n');
    var blob = new Blob(['﻿' + isi], { type: 'text/csv;charset=utf-8' });   // BOM agar Excel membaca UTF-8
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'laporan-kegiatan-kkg-kkks.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  /* ---------- HALAMAN: PENGATURAN ---------- */
  Router.daftar('pengaturan', {
    judul: 'Pengaturan',
    muat: function () { return []; },
    render: function (ctx) {
      var me = Sesi.me || {};
      var gelap = document.body.classList.contains('gelap');
      ctx.el.innerHTML = '<div class="grid-2">' +
        '<section class="card"><h2>Profil</h2><div class="profil">' + avatar('', me.nama) +
        '<div><strong>' + esc(me.nama) + '</strong><div class="caption">' + esc(me.email) + '</div>' +
        '<div style="margin-top:6px">' + pill(me.peran === 'admin' ? 'Admin' : me.peran === 'kepsek' ? 'Kepala Sekolah' : 'Guru', 'terjadwal') + '</div></div></div></section>' +
        '<section class="card"><h2>Tampilan</h2>' +
        '<label class="switch-baris"><span>Mode gelap</span><input type="checkbox" id="tgl-gelap"' + (gelap ? ' checked' : '') + '></label>' +
        '<p class="caption">Pengaturan ini tersimpan di peramban ini saja.</p></section>' +
        '</div>' +
        '<div class="card" style="margin-top:16px"><h2>Keluar</h2><p class="muted">Keluar dari akun ini di perangkat ini.</p>' +
        '<button class="btn btn-bahaya" id="btn-keluar-halaman">' + ikon('keluar') + 'Keluar</button></div>';
      $('#tgl-gelap', ctx.el).onchange = function () {
        document.body.classList.toggle('gelap', this.checked);
        try { localStorage.setItem('kkg_tema', this.checked ? 'gelap' : 'terang'); } catch (e) { }
      };
      $('#btn-keluar-halaman', ctx.el).onclick = keluar;
    }
  });

  /* ---------- LOGIN ---------- */
  function showLogin(pesan) {
    Shell.tampil(false);
    $('#login').hidden = false;
    $('#login-msg').textContent = pesan || '';
    if (!CFG.GOOGLE_CLIENT_ID || CFG.GOOGLE_CLIENT_ID.indexOf('ISI_') === 0 ||
        !CFG.GAS_API_URL || CFG.GAS_API_URL.indexOf('ISI_') > -1) {
      $('#login-msg').textContent = 'Konfigurasi belum diisi. Isi GAS_API_URL dan GOOGLE_CLIENT_ID di frontend/js/config.js.';
      return;
    }
    // Skrip Google dimuat async: tunggu sampai siap (maks. ±6 detik) sebelum menggambar tombol
    tungguGis(0, function () {
      var el = $('#gsi-btn');
      el.innerHTML = '';
      google.accounts.id.initialize({
        client_id: CFG.GOOGLE_CLIENT_ID,
        callback: onGoogleCredential,
        auto_select: false,
        ux_mode: 'popup'
      });
      google.accounts.id.renderButton(el, { theme: 'outline', size: 'large', text: 'signin_with', shape: 'pill', width: 280, locale: 'id' });
    });
  }

  function tungguGis(n, siap) {
    if (window.google && google.accounts && google.accounts.id) return siap();
    if (n > 40) {
      $('#login-msg').textContent = 'Tombol masuk Google tidak termuat. Periksa koneksi internet atau pemblokir iklan, lalu muat ulang halaman.';
      return;
    }
    setTimeout(function () { tungguGis(n + 1, siap); }, 150);
  }

  function onGoogleCredential(resp) {
    $('#login-msg').textContent = 'Memverifikasi akun…';
    API.panggil('auth.login', { credential: resp.credential, _sesudah: [['auth.boot', {}]] })
      .then(function (res) {
        var data = API.unwrap(res);                   // lempar bila gagal (mis. NOT_REGISTERED)
        Sesi.simpan(data.token, data.me);
        var boot = res.sesudah && res.sesudah[0];
        if (boot && boot.ok) return boot.data;        // 1 panggilan: login + boot
        return API.unwrap(API.panggil('auth.boot', {}));   // cadangan
      })
      .then(function (b) { mulaiAplikasi(b); })
      .catch(function (er) {
        $('#login-msg').textContent = errMsg(er);
        if (window.google && google.accounts) google.accounts.id.disableAutoSelect();
      });
  }

  function keluar() {
    Sesi.hapus();
    if (window.google && google.accounts) google.accounts.id.disableAutoSelect();
    location.hash = '';
    showLogin('Anda telah keluar.');
  }

  function mulaiAplikasi(boot) {
    Shell.terapkanBoot(boot);
    Shell.tampil(true);
    if (!location.hash || location.hash === '#') location.hash = '#/beranda';
    Router.tampilkan();
    API.hangatkan();
  }

  /* ---------- START ---------- */
  function start() {
    try { if (localStorage.getItem('kkg_tema') === 'gelap') document.body.classList.add('gelap'); } catch (e) { }

    $('#btn-keluar').onclick = keluar;
    $('#btn-menu').onclick = function () { document.body.classList.toggle('nav-buka'); };
    $('#modal-tutup').onclick = tutupModal;
    $('#modal').addEventListener('click', function (e) { if (e.target.id === 'modal') tutupModal(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') tutupModal(); });
    window.addEventListener('hashchange', function () { if (Sesi.me) Router.tampilkan(); });
    document.getElementById('app').addEventListener('error', function () { }, true);

    window.KKGRouter = Router;
    window.KKGShell = Shell;

    if (K.Sesi.muatDariSesi()) {
      Data.pulihkanSesi();
      var bootLama = null;
      try { bootLama = JSON.parse(sessionStorage.getItem('kkg_boot') || 'null'); } catch (e) { }
      if (bootLama) {
        // Tampil seketika dari cache sesi, lalu verifikasi diam-diam
        mulaiAplikasi(bootLama);
        API.panggil('auth.boot', {}).then(function (res) {
          var b = API.unwrap(res);
          if (JSON.stringify(b) !== JSON.stringify(bootLama)) { Shell.terapkanBoot(b); Router.muatUlang(); }
        }).catch(function () { });
      } else {
        API.panggil('auth.boot', {}).then(function (res) { mulaiAplikasi(API.unwrap(res)); })
          .catch(function (er) { showLogin(errMsg(er)); });
      }
    } else {
      showLogin('');
    }
  }

  // Router perlu daftar rute sebelum start; semua daftar sudah dipanggil di atas
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
