/* ============================================================
   api.js — Lapisan komunikasi dengan backend GAS
   - POST text/plain (tanpa preflight CORS)
   - Batch otomatis: semua baca dalam satu tik digabung jadi 1 panggilan
   - Cache SWR: tampil seketika, segarkan di latar bila basi
   - Setelah tulis: data ditandai basi dan wajib diambil ulang
   - Sesi token disimpan di sessionStorage (per tab)
   ============================================================ */
(function () {
  'use strict';

  var CFG = window.CONFIG || {};
  var BACA = { 'auth.boot': 1, 'data.list': 1, 'laporan.ringkas': 1 };

  function ApiError(code, message, fields) {
    this.code = code || 'SERVER';
    this.message = message || 'Terjadi kesalahan.';
    this.fields = fields || null;
  }
  ApiError.prototype = Object.create(Error.prototype);
  ApiError.prototype.constructor = ApiError;

  function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }

  function hash(d) {
    var s = JSON.stringify(d), h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return h;
  }

  function debounce(fn, ms) {
    var t;
    return function () {
      var a = arguments, self = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(self, a); }, ms);
    };
  }

  /* ---------- Sesi ---------- */
  var Sesi = {
    token: '', me: null,
    simpan: function (token, me) {
      this.token = token; this.me = me;
      try { sessionStorage.setItem('kkg_token', token); sessionStorage.setItem('kkg_me', JSON.stringify(me)); } catch (e) { }
    },
    simpanToken: function (token) {
      this.token = token;
      try { sessionStorage.setItem('kkg_token', token); } catch (e) { }
    },
    muatDariSesi: function () {
      try {
        this.token = sessionStorage.getItem('kkg_token') || '';
        this.me = JSON.parse(sessionStorage.getItem('kkg_me') || 'null');
      } catch (e) { }
      return !!this.token && !!this.me;
    },
    hapus: function () {
      this.token = ''; this.me = null;
      try {
        sessionStorage.removeItem('kkg_token');
        sessionStorage.removeItem('kkg_me');
        sessionStorage.removeItem('kkg_boot');
      } catch (e) { }
      Data.hapusSemua();
    },
    berakhir: function (pesan) {
      this.hapus();
      if (typeof window.onSesiBerakhir === 'function') window.onSesiBerakhir(pesan);
    }
  };

  /* ---------- Transport ---------- */
  function kirimMentah(req, coba) {
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, 45000);
    var bisaUlang = (BACA[req.action] || req.action === 'batch') && coba < 2;
    return fetch(CFG.GAS_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(req),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.text();
    }).then(function (t) {
      clearTimeout(batas);
      var j;
      try { j = JSON.parse(t); } catch (e) { throw new Error('Respons server tidak valid. Periksa URL GAS_API_URL.'); }
      if (!j.ok && j.error && j.error.code === 'SERVER_BUSY' && coba < 2) {
        return jeda(700 * (coba + 1)).then(function () { return kirimMentah(req, coba + 1); });
      }
      return j;
    }, function (err) {
      clearTimeout(batas);
      if (bisaUlang) return jeda(600 * (coba + 1)).then(function () { return kirimMentah(req, coba + 1); });
      throw new ApiError('JARINGAN', err && err.name === 'AbortError'
        ? 'Server tidak merespons. Coba lagi.' : 'Tidak dapat terhubung ke server.');
    });
  }

  // Kirim dan kembalikan respons mentah (ok/data/error/sesudah)
  function panggil(action, payload) {
    var req = { action: action, token: Sesi.token, payload: payload || {} };
    return kirimMentah(req, 0).then(function (res) {
      if (res.tokenBaru) Sesi.simpanToken(res.tokenBaru);
      return res;
    }).catch(function (er) {
      throw er instanceof ApiError ? er : new ApiError('JARINGAN', er && er.message);
    });
  }

  // Ambil data dari respons; lempar ApiError bila gagal
  function unwrap(res) {
    if (res.ok) return res.data;
    var er = res.error || {};
    if (er.code === 'AUTH_REQUIRED') Sesi.berakhir(er.message);
    throw new ApiError(er.code, er.message, er.fields);
  }

  /* ---------- Batcher baca: semua baca dalam satu tik → 1 batch ---------- */
  var antre = null;

  function antreBaca(action, payload) {
    return new Promise(function (ok, gagal) {
      if (!antre) { antre = []; setTimeout(kuras, 0); }
      antre.push({ action: action, payload: payload, ok: ok, gagal: gagal });
    });
  }

  function kuras() {
    var q = antre; antre = null;
    while (q && q.length) {
      var paket = q.splice(0, 10);
      if (paket.length === 1) {
        (function (j) {
          panggil(j.action, j.payload).then(function (res) { return unwrap(res); })
            .then(j.ok, j.gagal);
        })(paket[0]);
        continue;
      }
      (function (paket) {
        panggil('batch', { calls: paket.map(function (j) { return { action: j.action, payload: j.payload }; }) })
          .then(function (res) {
            var hasil = unwrap(res);
            paket.forEach(function (j, i) {
              var r = hasil[i] || {};
              if (r.ok) j.ok(r.data);
              else {
                var er = r.error || {};
                if (er.code === 'AUTH_REQUIRED') Sesi.berakhir(er.message);
                j.gagal(new ApiError(er.code, er.message, er.fields));
              }
            });
          }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
      })(paket);
    }
  }

  /* ---------- Cache SWR ---------- */
  var Data = {
    c: {}, inflight: {}, epoch: 0, dipakai: {}, SEGAR: 30000,

    kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },

    ambil: function (a, p, o) {
      o = o || {};
      var k = this.kunci(a, p), e = this.c[k];
      this.dipakai[k] = 1;
      if (e && !e.tulis && !o.paksa) {
        if (e.basi || Date.now() - e.t > this.SEGAR) this._jaringan(a, p, k, true);
        return Promise.resolve(e.d);
      }
      return this._jaringan(a, p, k, false);
    },

    _jaringan: function (a, p, k, latar) {
      var self = this;
      if (this.inflight[k]) return this.inflight[k];
      var ep = this.epoch;
      var pr = antreBaca(a, p).then(function (d) {
        delete self.inflight[k];
        if (ep !== self.epoch && latar) return d;          // hasil latar dari sebelum tulis: buang
        var lama = self.c[k], h = hash(d);
        self.c[k] = { d: d, t: Date.now(), h: h };
        self.simpanSesi();
        if (latar && lama && lama.h !== h && self.dipakai[k] && typeof window.onDataBerubah === 'function') {
          window.onDataBerubah();                           // render ulang diam: posisi gulir tetap
        }
        return d;
      }, function (er) {
        delete self.inflight[k];
        if (latar) return null;
        throw er;
      });
      this.inflight[k] = pr;
      return pr;
    },

    // Setelah tulis: semua cache wajib diambil ulang
    setelahTulis: function () {
      this.epoch++;
      var c = this.c;
      Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
    },

    prefetch: function (daftar) {
      daftar.forEach(function (x) { Data.ambil(x[0], x[1]).catch(function () { }); });
    },

    hapusSemua: function () {
      this.c = {}; this.inflight = {}; this.epoch++;
      try { sessionStorage.removeItem('swr_' + (Sesi.me ? Sesi.me.id : 'x')); } catch (e) { }
    },

    simpanSesi: debounce(function () {
      try {
        if (!Sesi.me) return;
        var o = {}, keys = Object.keys(Data.c).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30);
        keys.forEach(function (k) { o[k] = Data.c[k]; });
        sessionStorage.setItem('swr_' + Sesi.me.id, JSON.stringify(o));
      } catch (e) { }
    }, 1200),

    pulihkanSesi: function () {
      try {
        var o = JSON.parse(sessionStorage.getItem('swr_' + (Sesi.me ? Sesi.me.id : 'x')) || '{}');
        Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; });
      } catch (e) { }
    }
  };

  // Helper ringkas untuk halaman
  function Q(ent) { return Data.ambil('data.list', { ent: ent }); }
  function QA(a, p, o) { return Data.ambil(a, p, o); }

  // Tulis data: 1 panggilan; cache ditandai basi
  function T(ent, obj) {
    return panggil('data.simpan', { ent: ent, obj: obj }).then(function (res) {
      var d = unwrap(res);
      Data.setelahTulis();
      return d;
    });
  }
  function H(ent, id) {
    return panggil('data.hapus', { ent: ent, id: id }).then(function (res) {
      var d = unwrap(res);
      Data.setelahTulis();
      return d;
    });
  }
  function Unggah(base64, mime, nama) {
    return panggil('berkas.upload', { base64: base64, mime: mime, nama: nama }).then(function (res) {
      return unwrap(res);
    });
  }

  // Hangatkan mesin GAS saat layar awal tampil (tanpa menunggu)
  function hangatkan() {
    try { fetch(CFG.GAS_API_URL + '?w=sekolah', { mode: 'no-cors' }).catch(function () { }); } catch (e) { }
  }

  window.KKG = {
    ApiError: ApiError,
    Sesi: Sesi, Data: Data, API: { panggil: panggil, unwrap: unwrap, hangatkan: hangatkan },
    Q: Q, QA: QA, T: T, H: H, Unggah: Unggah, debounce: debounce
  };
})();
