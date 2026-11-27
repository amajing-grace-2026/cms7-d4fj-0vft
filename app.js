/* Amajing Vault — enkripsi file/catatan ke format .amj, 100% di browser.
 *
 * FORMAT .amj v1 (semua angka big-endian):
 *   0   4   magic "AMJV"
 *   4   1   versi = 1
 *   5   1   kdf   = 1 (PBKDF2-HMAC-SHA256)
 *   6   4   iterasi (uint32)
 *   10  16  salt
 *   26  12  IV AES-GCM
 *   38  2   panjang petunjuk (uint16, byte UTF-8)
 *   40  n   petunjuk (UTF-8, TIDAK terenkripsi)
 *   40+n …  ciphertext AES-256-GCM (tag 16 byte di akhir); seluruh header = AAD
 * Plaintext: [uint32 panjang JSON][JSON meta][isi file 1][isi file 2]…
 *   meta = { v:1, created, note, files:[{name,type,size,lastModified}] }
 */
(function () {
  'use strict';

  const MAGIC = [0x41, 0x4d, 0x4a, 0x56]; // AMJV
  const VERSION = 1;
  const KDF_PBKDF2 = 1;
  const ITER = 600000;
  const MIN_ITER = 100000, MAX_ITER = 10000000;
  const MAX_TOTAL = 500 * 1024 * 1024;
  const HEAD_FIXED = 40;
  const enc = new TextEncoder();
  const dec = new TextDecoder();

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const WORDS = Array.from(new Set(window.AMJ_WORDS || []));

  // ---------------- kripto ----------------
  async function deriveKey(password, salt, iter) {
    const base = await crypto.subtle.importKey('raw', enc.encode(password.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter },
      base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'],
    );
  }

  function buildHeader(iter, salt, iv, hintBytes) {
    const h = new Uint8Array(HEAD_FIXED + hintBytes.length);
    const dv = new DataView(h.buffer);
    h.set(MAGIC, 0);
    h[4] = VERSION; h[5] = KDF_PBKDF2;
    dv.setUint32(6, iter);
    h.set(salt, 10); h.set(iv, 26);
    dv.setUint16(38, hintBytes.length);
    h.set(hintBytes, 40);
    return h;
  }

  /** items: [{name,type,lastModified,data:Uint8Array}] → Blob .amj */
  async function encryptVault({ password, note, items, hint }) {
    const meta = {
      v: 1, created: new Date().toISOString(), note: note || null,
      files: items.map((f) => ({ name: f.name, type: f.type || 'application/octet-stream', size: f.data.length, lastModified: f.lastModified || 0 })),
    };
    const metaBytes = enc.encode(JSON.stringify(meta));
    const total = 4 + metaBytes.length + items.reduce((a, f) => a + f.data.length, 0);
    const plain = new Uint8Array(total);
    new DataView(plain.buffer).setUint32(0, metaBytes.length);
    plain.set(metaBytes, 4);
    let off = 4 + metaBytes.length;
    for (const f of items) { plain.set(f.data, off); off += f.data.length; }

    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const hintBytes = enc.encode((hint || '').slice(0, 80));
    const header = buildHeader(ITER, salt, iv, hintBytes);
    const key = await deriveKey(password, salt, ITER);
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: header }, key, plain);
    plain.fill(0);
    return new Blob([header, ct], { type: 'application/x-amajing-vault' });
  }

  /** Baca header tanpa password (untuk menampilkan petunjuk). */
  function parseHeader(buf) {
    const u = new Uint8Array(buf);
    if (u.length < HEAD_FIXED + 16 || MAGIC.some((b, i) => u[i] !== b)) throw new Error('BUKAN_AMJ');
    if (u[4] !== VERSION) throw new Error('VERSI');
    if (u[5] !== KDF_PBKDF2) throw new Error('VERSI');
    const dv = new DataView(buf);
    const iter = dv.getUint32(6);
    if (iter < MIN_ITER || iter > MAX_ITER) throw new Error('RUSAK');
    const hintLen = dv.getUint16(38);
    const headLen = HEAD_FIXED + hintLen;
    if (u.length < headLen + 16) throw new Error('RUSAK');
    return {
      iter, salt: u.slice(10, 26), iv: u.slice(26, 38),
      hint: dec.decode(u.slice(40, headLen)), header: u.slice(0, headLen), body: u.subarray(headLen),
    };
  }

  async function decryptVault(buf, password) {
    const h = parseHeader(buf);
    const key = await deriveKey(password, h.salt, h.iter);
    let plain;
    try {
      plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: h.iv, additionalData: h.header }, key, h.body));
    } catch (e) { throw new Error('PASSWORD'); }
    const metaLen = new DataView(plain.buffer).getUint32(0);
    const meta = JSON.parse(dec.decode(plain.subarray(4, 4 + metaLen)));
    let off = 4 + metaLen;
    const files = meta.files.map((f) => {
      const data = plain.subarray(off, off + f.size); off += f.size;
      return { ...f, data };
    });
    return { meta, files };
  }

  // ---------------- password ----------------
  function pwBits(pw) {
    if (!pw) return 0;
    if (genPw && pw === genPw.value) return genPw.bits;
    let pool = 0;
    if (/[a-z]/.test(pw)) pool += 26;
    if (/[A-Z]/.test(pw)) pool += 26;
    if (/[0-9]/.test(pw)) pool += 10;
    if (/[^a-zA-Z0-9]/.test(pw)) pool += 33;
    let bits = pw.length * Math.log2(pool || 1);
    // hukuman untuk pola gampang ditebak
    if (/^(.)\1+$/.test(pw)) bits = 4;
    if (/^\d+$/.test(pw)) bits = Math.min(bits, pw.length * 3.32);
    if (/(password|sandi|rahasia|qwerty|12345|asdf|admin|indonesia)/i.test(pw)) bits *= 0.5;
    if (/(19|20)\d\d/.test(pw)) bits -= 8;
    return Math.max(0, bits);
  }
  function pwLabel(bits) {
    if (bits < 40) return ['Lemah', 'var(--red)'];
    if (bits < 60) return ['Sedang', '#ffb347'];
    if (bits < 80) return ['Kuat', 'var(--green)'];
    return ['Sangat kuat', 'var(--green)'];
  }
  function randInt(n) { // tanpa bias modulo
    const lim = Math.floor(0x100000000 / n) * n;
    const a = new Uint32Array(1);
    do crypto.getRandomValues(a); while (a[0] >= lim);
    return a[0] % n;
  }
  let genPw = null;
  function generatePassword() {
    const parts = [];
    for (let i = 0; i < 7; i++) parts.push(WORDS[randInt(WORDS.length)]);
    const num = 10 + randInt(90);
    const value = parts.join('-') + '-' + num;
    genPw = { value, bits: 7 * Math.log2(WORDS.length) + Math.log2(90) };
    return value;
  }

  // ---------------- util UI ----------------
  function fmtSize(n) {
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
    if (n < 1073741824) return (n / 1048576).toFixed(1) + ' MB';
    return (n / 1073741824).toFixed(2) + ' GB';
  }
  let toastT;
  function toast(msg, ms) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms || 2600);
  }
  async function copyText(s, msg) {
    try { await navigator.clipboard.writeText(s); toast(msg || '📋 Tersalin'); } catch (e) { toast('Tidak bisa menyalin otomatis — salin manual ya'); }
  }
  function safeName(s) { return (s || '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').trim(); }
  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function busy(prog, on, text) { prog.hidden = !on; if (text) prog.querySelector('span').textContent = text; }

  async function saveBlob(blob, name, isAmj) {
    if (window.showSaveFilePicker) {
      try {
        const opts = { suggestedName: name };
        if (isAmj) opts.types = [{ description: 'Amajing Vault', accept: { 'application/x-amajing-vault': ['.amj'] } }];
        const h = await window.showSaveFilePicker(opts);
        const w = await h.createWritable(); await w.write(blob); await w.close();
        return true;
      } catch (e) {
        if (e && e.name === 'AbortError') return false;
        // jatuh ke unduhan biasa
      }
    }
    const url = URL.createObjectURL(blob);
    const a = el('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    return true;
  }

  // ---------------- tab ----------------
  function showView(v) {
    $$('.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.view === v));
    $$('.view').forEach((s) => { s.hidden = s.id !== 'view-' + v; });
    window.scrollTo(0, 0);
  }
  $$('.tabs button').forEach((b) => { b.onclick = () => showView(b.dataset.view); });
  $$('[data-toggle]').forEach((b) => {
    b.onclick = () => { const i = document.getElementById(b.dataset.toggle); i.type = i.type === 'password' ? 'text' : 'password'; };
  });

  function setupDrop(zone, input, onFiles) {
    zone.onclick = () => input.click();
    zone.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } };
    input.onchange = () => { if (input.files.length) onFiles(Array.from(input.files)); input.value = ''; };
    zone.ondragover = (e) => { e.preventDefault(); zone.classList.add('over'); };
    zone.ondragleave = () => zone.classList.remove('over');
    zone.ondrop = (e) => { e.preventDefault(); zone.classList.remove('over'); if (e.dataTransfer.files.length) onFiles(Array.from(e.dataTransfer.files)); };
  }
  // cegah browser membuka file yang dijatuhkan di luar kotak
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => e.preventDefault());

  // ---------------- KUNCI ----------------
  let lockFiles = [];
  function renderLockList() {
    const ul = $('#lockList'); ul.textContent = '';
    lockFiles.forEach((f, i) => {
      const li = el('li');
      li.append(el('span', null, '📄'), el('span', 'nm', f.name), el('span', 'sz', fmtSize(f.size)));
      const x = el('button', 'x', '✕'); x.setAttribute('aria-label', 'Hapus ' + f.name);
      x.onclick = () => { lockFiles.splice(i, 1); renderLockList(); };
      li.append(x); ul.append(li);
    });
    const tot = lockFiles.reduce((a, f) => a + f.size, 0);
    if (lockFiles.length > 1) ul.append(el('li', 'muted small', `Total ${lockFiles.length} file · ${fmtSize(tot)}`));
    updateLockBtn();
  }
  setupDrop($('#dropLock'), $('#fileLock'), (files) => {
    const amj = files.filter((f) => /\.amj$/i.test(f.name));
    if (amj.length && amj.length === files.length) { showView('buka'); loadAmj(amj[0]); toast('Ini file .amj — dibuka di tab Buka'); return; }
    for (const f of files) if (!lockFiles.some((g) => g.name === f.name && g.size === f.size)) lockFiles.push(f);
    renderLockList();
  });

  function updatePwUi() {
    const p1 = $('#pw1').value, p2 = $('#pw2').value;
    const bits = pwBits(p1);
    const [lbl, col] = pwLabel(bits);
    const bar = $('#pwBar');
    bar.style.width = p1 ? Math.min(100, Math.max(6, bits / 90 * 100)) + '%' : '0';
    bar.style.background = col;
    $('#pwInfo').textContent = p1
      ? `${lbl} (≈ ${Math.round(bits)} bit)` + (p1.length < 8 ? ' · minimal 8 karakter' : bits < 40 ? ' · mudah ditebak, sebaiknya diperpanjang' : '')
      : 'Tips: 5–6 kata acak lebih kuat dan lebih mudah diingat daripada "P@ssw0rd".';
    const m = $('#pwMatch');
    if (!p2) { m.textContent = ''; m.className = 'small'; }
    else if (p1 === p2) { m.textContent = '✓ Password sama'; m.className = 'small good'; }
    else { m.textContent = '✕ Password belum sama'; m.className = 'small badtxt'; }
    $('#btnCopyPw').hidden = !(genPw && p1 === genPw.value);
    updateLockBtn();
  }
  function updateLockBtn() {
    const p1 = $('#pw1').value;
    const hasContent = lockFiles.length > 0 || $('#note').value.trim().length > 0;
    $('#btnLock').disabled = !(hasContent && p1.length >= 8 && p1 === $('#pw2').value && $('#ackPw').checked);
  }
  ['#pw1', '#pw2', '#note'].forEach((s) => $(s).addEventListener('input', updatePwUi));
  $('#ackPw').onchange = updateLockBtn;
  $('#btnGen').onclick = () => {
    const pw = generatePassword();
    $('#pw1').value = pw; $('#pw2').value = pw;
    $('#pw1').type = 'text'; $('#pw2').type = 'text';
    updatePwUi();
    toast('🎲 Password dibuat — CATAT di kertas sebelum menyimpan!', 4000);
  };
  $('#btnCopyPw').onclick = () => copyText($('#pw1').value, '📋 Password tersalin — simpan di tempat aman');

  $('#btnLock').onclick = async () => {
    const tot = lockFiles.reduce((a, f) => a + f.size, 0);
    if (tot > MAX_TOTAL) { toast(`Total ${fmtSize(tot)} melebihi 500 MB. Pakai 7-Zip untuk file sebesar ini.`, 5000); return; }
    const btn = $('#btnLock'); btn.disabled = true;
    const prog = $('#lockProg');
    try {
      busy(prog, true, 'Membaca file…');
      const items = [];
      for (const f of lockFiles) items.push({ name: f.name, type: f.type, lastModified: f.lastModified, data: new Uint8Array(await f.arrayBuffer()) });
      busy(prog, true, 'Mengunci (AES-256)…');
      const blob = await encryptVault({ password: $('#pw1').value, note: $('#note').value.trim(), items, hint: $('#hint').value.trim() });
      items.forEach((i) => i.data.fill(0));
      busy(prog, false);
      const name = (safeName($('#outName').value) || 'rahasia').replace(/\.amj$/i, '') + '.amj';
      const saved = await saveBlob(blob, name, true);
      if (saved) {
        toast(`✅ ${name} tersimpan (${fmtSize(blob.size)}). Coba buka di tab Buka untuk memastikan.`, 5000);
        lockFiles = []; renderLockList();
        $('#note').value = ''; $('#pw1').value = ''; $('#pw2').value = ''; $('#hint').value = '';
        $('#pw1').type = 'password'; $('#pw2').type = 'password';
        $('#ackPw').checked = false; genPw = null; updatePwUi();
      }
    } catch (e) {
      console.error(e);
      toast('Gagal mengunci: ' + (e && e.message ? e.message : e), 5000);
    } finally { busy(prog, false); updateLockBtn(); }
  };

  // ---------------- BUKA ----------------
  let openBuf = null, openName = '', resultUrls = [];
  async function loadAmj(file) {
    clearResult();
    $('#openErr').hidden = true;
    const info = $('#openInfo');
    try {
      const buf = await file.arrayBuffer();
      const h = parseHeader(buf);
      openBuf = buf; openName = file.name;
      info.hidden = false; info.textContent = `🔒 ${file.name} · ${fmtSize(file.size)}`;
      $('#hintBox').hidden = !h.hint;
      $('#hintBox').textContent = h.hint ? '💡 Petunjuk: ' + h.hint : '';
      $('#openPwCard').hidden = false;
      $('#pwOpen').value = '';
      $('#pwOpen').focus();
    } catch (e) {
      openBuf = null; $('#openPwCard').hidden = true;
      info.hidden = false;
      info.textContent = e.message === 'VERSI'
        ? '⚠️ File .amj ini dibuat versi aplikasi yang lebih baru. Perbarui aplikasi (muat ulang halaman).'
        : '⚠️ Ini bukan file Amajing Vault (.amj) atau file-nya rusak.';
    }
  }
  setupDrop($('#dropOpen'), $('#fileOpen'), (files) => loadAmj(files[0]));

  $('#openForm').onsubmit = async (e) => {
    e.preventDefault();
    if (!openBuf) return;
    const pw = $('#pwOpen').value;
    if (!pw) { $('#pwOpen').focus(); return; }
    const err = $('#openErr'); err.hidden = true;
    const btn = $('#btnOpen'); btn.disabled = true;
    try {
      busy($('#openProg'), true, 'Membuka…');
      const res = await decryptVault(openBuf, pw);
      $('#pwOpen').value = '';
      showResult(res);
    } catch (ex) {
      err.hidden = false;
      err.textContent = ex.message === 'PASSWORD'
        ? '✕ Password salah, atau file sudah diubah/rusak.'
        : '✕ Gagal membuka: ' + ex.message;
      $('#pwOpen').select();
    } finally { busy($('#openProg'), false); btn.disabled = false; }
  };

  function showResult({ meta, files }) {
    clearResult();
    $('#result').hidden = false;
    const d = meta.created ? new Date(meta.created) : null;
    $('#resMeta').textContent = `${openName}` + (d ? ` · dikunci ${d.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}` : '') + ` · ${files.length} file`;
    $('#resNoteWrap').hidden = !meta.note;
    $('#resNote').textContent = meta.note || '';
    const ul = $('#resFiles');
    const blobs = files.map((f) => ({ f, blob: new Blob([f.data], { type: f.type }) }));
    blobs.forEach(({ f, blob }) => {
      const li = el('li');
      if (/^image\/(png|jpe?g|gif|webp|bmp)$/.test(f.type)) {
        const u = URL.createObjectURL(blob); resultUrls.push(u);
        const img = el('img', 'thumb'); img.src = u; img.alt = ''; li.append(img);
      } else li.append(el('span', null, '📄'));
      li.append(el('span', 'nm', f.name), el('span', 'sz', fmtSize(f.size)));
      const b = el('button', 'btn small-btn', '⬇️ Simpan');
      b.onclick = () => saveBlob(blob, safeName(f.name) || 'file', false);
      li.append(b); ul.append(li);
    });
    $('#btnAll').hidden = files.length < 2;
    $('#btnAll').onclick = async () => {
      if (window.showDirectoryPicker) {
        try {
          const dir = await window.showDirectoryPicker({ mode: 'readwrite' });
          for (const { f, blob } of blobs) {
            const h = await dir.getFileHandle(safeName(f.name) || 'file', { create: true });
            const w = await h.createWritable(); await w.write(blob); await w.close();
          }
          toast(`✅ ${blobs.length} file tersimpan`); return;
        } catch (e) { if (e && e.name === 'AbortError') return; }
      }
      for (const { f, blob } of blobs) { await saveBlob(blob, safeName(f.name) || 'file', false); await new Promise((r) => setTimeout(r, 400)); }
    };
    $('#result').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function clearResult() {
    resultUrls.forEach((u) => URL.revokeObjectURL(u)); resultUrls = [];
    $('#result').hidden = true; $('#resFiles').textContent = ''; $('#resNote').textContent = '';
  }
  $('#btnClose').onclick = () => {
    clearResult(); openBuf = null;
    $('#openPwCard').hidden = true; $('#openInfo').hidden = true;
    toast('Isi file sudah dihapus dari layar');
  };
  $('#btnCopyNote').onclick = () => copyText($('#resNote').textContent, '📋 Catatan tersalin');

  // Dibuka lewat dobel-klik file .amj (aplikasi terinstal, Chrome/Edge desktop)
  if ('launchQueue' in window) {
    window.launchQueue.setConsumer(async (params) => {
      if (!params.files || !params.files.length) return;
      showView('buka');
      loadAmj(await params.files[0].getFile());
    });
  }

  // ---------------- instal & SW ----------------
  let deferredPrompt = null;
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  function hideInstall() { $$('[data-inst]').forEach((e) => { e.hidden = true; }); }
  if (standalone) hideInstall();
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; });
  window.addEventListener('appinstalled', () => { hideInstall(); toast('✅ Amajing Vault terpasang!'); });
  $('#installLink').onclick = async (e) => {
    e.preventDefault();
    if (!deferredPrompt) { $('#installBg').hidden = false; return; }
    deferredPrompt.prompt();
    const c = await deferredPrompt.userChoice.catch(() => null);
    deferredPrompt = null;
    if (c && c.outcome === 'accepted') hideInstall();
  };
  $('#instClose').onclick = () => { $('#installBg').hidden = true; };
  $('#installBg').onclick = (e) => { if (e.target.id === 'installBg') $('#installBg').hidden = true; };

  if (!(window.crypto && crypto.subtle)) { $('#noCrypto').hidden = false; $('#btnLock').disabled = true; }
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

  // untuk pengujian otomatis & alat lain
  window.AmajingVault = { encryptVault, decryptVault, parseHeader, generatePassword, wordCount: WORDS.length, format: 'AMJV v1' };
})();
