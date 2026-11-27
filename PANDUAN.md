# Panduan Lengkap: Membuat File yang Hanya Bisa Kamu Baca

Ada tiga cara. Pilih sesuai kebutuhan:

| | **Amajing Vault (.amj)** | **7-Zip (AES-256)** | **Windows EFS** |
|---|---|---|---|
| Cocok untuk | Catatan rahasia, dokumen, foto | Folder besar, banyak file | File yang selalu ada di laptopmu |
| Perlu password saat membuka? | Ya | Ya | Tidak (otomatis untuk akun Windows-mu) |
| Bisa dibuka di HP? | Ya (Android, iPhone) | Perlu aplikasi tambahan | Tidak |
| Aman jika dikirim/diunggah ke Drive/WA? | ✅ Ya | ✅ Ya | ❌ Tidak (enkripsi lepas saat disalin keluar) |
| Batas ukuran | 500 MB | Praktis tak terbatas | Tak terbatas |
| Perlu instal | Tidak (cukup browser) | Ya | Tidak (bawaan Windows Pro) |

> ⚠️ **Aturan emas untuk semua cara:** kalau password (atau kunci EFS) hilang, data **tidak bisa dipulihkan**, oleh siapa pun. Selalu catat password di tempat terpisah dan simpan cadangan file aslinya sampai kamu yakin semuanya berhasil.

---

## Bagian 1 — Amajing Vault (format .amj)

### 1.1 Mencoba di laptop (sebelum dipublikasikan)
1. Di Claude Code, minta: "jalankan preview vault", atau buka panel Browser di `http://localhost:8784`.
2. Aplikasi terbuka dengan tiga tab: **Kunci**, **Buka**, **Panduan**.

> Membuka `index.html` langsung dari folder (dobel-klik) **tidak akan berfungsi**. Browser hanya mengizinkan enkripsi di alamat `https://` atau `localhost`.

### 1.2 Mengunci file / catatan
1. Tab **🔐 Kunci**.
2. **Pilih isi:** tarik file ke kotak bergaris (boleh beberapa), dan/atau ketik di **Catatan rahasia**.
3. **Password:**
   - Ketik sendiri (minimal 8 karakter; indikator harus minimal *Kuat*), **atau**
   - Tekan **🎲 Buatkan password acak**. Hasilnya 7 kata + angka, mis. `pasir-tas-layang-naga-teras-bawang-97` (≈ 63 bit, sangat sulit ditebak). **Tulis di kertas** atau tekan **📋 Salin password** lalu simpan di password manager.
4. Ketik ulang password sampai muncul **✓ Password sama**.
5. *(Opsional)* **Petunjuk password**: sesuatu yang hanya kamu pahami, mis. "kertas di laci kantor". Petunjuk ini **tidak dienkripsi** dan bisa dibaca siapa pun, jadi jangan tulis password-nya.
6. Beri nama file, centang pernyataan, tekan **🔐 Kunci & simpan .amj**.
7. Pilih lokasi simpan (Chrome/Edge akan bertanya; browser lain langsung mengunduh ke folder Downloads).

### 1.3 Membuka file .amj
1. Tab **🔓 Buka**, lalu tarik/pilih file `.amj`.
2. Petunjuk (kalau ada) muncul di atas kolom password.
3. Masukkan password, tekan **🔓 Buka**.
4. Catatan tampil di layar (**📋 Salin catatan**). File bisa disimpan satu per satu atau **⬇️ Simpan semua file** ke satu folder.
5. Selesai? Tekan **✕ Tutup & hapus dari layar**.

Pesan **"Password salah, atau file sudah diubah/rusak"** berarti password keliru **atau** ada yang mengubah isi file. Amajing Vault mendeteksi perubahan sekecil 1 bit, jadi file palsu/rusak tidak akan pernah terbuka diam-diam.

### 1.4 Uji coba wajib (5 menit)
Lakukan sekali sebelum memakai untuk data penting:
1. Buat file `tes.txt` berisi "halo".
2. Kunci menjadi `tes.amj` dengan password acak, catat password-nya.
3. **Muat ulang halaman**, lalu buka `tes.amj` dengan password tadi. Isinya harus "halo".
4. Coba buka dengan password yang salah satu huruf. Harus ditolak.
5. Buka `tes.amj` dengan Notepad. Yang terlihat hanya karakter acak, tidak ada kata "halo".

### 1.5 Instal sebagai aplikasi + dobel-klik file .amj
Setelah aplikasi online (lihat Bagian 4):
- **Laptop (Chrome/Edge):** klik ikon instal ⊕ di kolom alamat, atau link **⬇️ Instal** di bawah halaman. Setelah terinstal, **dobel-klik file .amj** dan Windows akan menawarkan membukanya dengan *Amajing Vault* (centang "Always"). File langsung masuk ke tab Buka.
- **Android:** Chrome → ⋮ → *Instal aplikasi*.
- **iPhone:** Safari → Bagikan → *Tambah ke Layar Utama*.

Setelah terinstal, aplikasi bisa dipakai **tanpa internet**.

### 1.6 Kebiasaan yang aman
- Setelah memastikan `.amj` bisa dibuka, hapus file asli **dan kosongkan Recycle Bin**.
- File hasil **Simpan** dari tab Buka sudah **tidak terkunci**. Hapus lagi setelah dipakai.
- Simpan file `.amj` di 2 tempat (mis. laptop + Google Drive). Karena terenkripsi, aman diunggah ke mana pun.
- Jangan mengunci file yang sedang sering diedit; pakai EFS untuk itu (Bagian 3).

---

## Bagian 2 — 7-Zip (arsip ber-password AES-256)

Cocok untuk folder besar (> 500 MB) atau saat penerima tidak memakai Amajing Vault.

### 2.1 Instal
1. Buka **https://www.7-zip.org** (situs resmi; hati-hati situs tiruan).
2. Unduh versi **64-bit Windows x64**, jalankan, klik **Install**.

   Atau lewat PowerShell:
   ```powershell
   winget install 7zip.7zip
   ```

### 2.2 Mengunci
1. Klik kanan file/folder → **Show more options** (Windows 11) → **7-Zip** → **Add to archive…**
2. Isi pengaturan berikut:
   - **Archive format:** `7z` *(jangan zip; zip lama memakai enkripsi lemah)*
   - **Encryption method:** `AES-256`
   - **Enter password / Reenter password:** password kuat (bisa ambil dari tombol 🎲 Amajing Vault)
   - ✅ **Encrypt file names**: wajib dicentang. Tanpa ini, orang tetap bisa melihat **nama-nama file** di dalam arsip.
3. Klik **OK**. Jadilah `namafile.7z`.
4. Uji: dobel-klik `.7z`. Daftar file **tidak boleh terlihat** sebelum password dimasukkan.
5. Hapus file/folder asli + kosongkan Recycle Bin.

### 2.3 Membuka
Dobel-klik `.7z` → masukkan password → **Extract**.
- Android: aplikasi **ZArchiver**. iPhone: aplikasi **Files** (bawaan iOS tidak mendukung 7z ber-password) atau **iZip**.

### 2.4 Tips
- Ingin terlihat seperti "file khusus"? Ganti nama `arsip.7z` menjadi `arsip.amj7` atau apa saja. 7-Zip tetap bisa membukanya lewat klik kanan → 7-Zip → Open archive. Tapi ingat: **yang melindungi adalah password-nya, bukan nama extension.**
- **Split to volumes** (mis. `100M`) memecah arsip besar menjadi beberapa bagian untuk diunggah.

---

## Bagian 3 — Windows EFS (enkripsi otomatis per akun)

File hanya bisa dibuka saat kamu login ke **akun Windows-mu sendiri**, tanpa mengetik password tiap kali. Akun Windows lain di laptop yang sama, atau orang yang mencabut SSD dan memasangnya di komputer lain, tidak bisa membacanya. Tersedia di Windows **Pro** (laptopmu Windows 11 Pro ✅).

### 3.1 Mengenkripsi
1. Sebaiknya buat folder khusus, mis. `D:\Rahasia`.
2. Klik kanan folder → **Properties** → tab **General** → **Advanced…**
3. Centang **Encrypt contents to secure data** → **OK** → **Apply**.
4. Pilih **Apply changes to this folder, subfolders and files** → **OK**.
5. Ikon file mendapat **gembok kecil** 🔒. Semua file baru yang dimasukkan ke folder itu otomatis terenkripsi.

### 3.2 ⚠️ WAJIB: cadangkan kunci EFS
Kalau Windows di-reset/instal ulang atau akunmu terhapus **tanpa cadangan ini, file EFS hilang selamanya.**
1. Tekan `Win`, ketik **Manage file encryption certificates**, buka.
2. **Next** → pilih sertifikat yang ada → **Next**.
3. **Back up the certificate and key now** → pilih lokasi (mis. flashdisk) → buat password untuk file cadangan → **Next**.
4. Hasilnya file `.pfx`. Simpan di **flashdisk + tempat lain yang aman** (boleh dikunci dulu dengan Amajing Vault!), **jangan** di folder EFS itu sendiri.
5. Untuk memulihkan di Windows baru: dobel-klik file `.pfx` → ikuti wizard → masukkan password-nya.

Atau lewat PowerShell (ganti lokasinya):
```powershell
cipher /x "E:\cadangan-efs"
```

### 3.3 Batasan EFS (penting dipahami)
- **Tidak melindungi saat file dikirim.** Disalin ke flashdisk FAT32/exFAT, dilampirkan ke email/WA, atau diunggah ke Drive, file menjadi **tidak terenkripsi**. Untuk dikirim, pakai Amajing Vault atau 7-Zip.
- Siapa pun yang **bisa login ke akunmu** (tahu PIN/password Windows-mu) bisa membuka file. Pastikan akun Windows ber-PIN dan layar terkunci otomatis (`Win + L` saat meninggalkan laptop).
- Ingin melindungi **seluruh drive** saat laptop hilang/dicuri? Aktifkan **BitLocker**: klik kanan drive D: → **Turn on BitLocker**. Simpan *recovery key* di akun Microsoft atau dicetak.

### 3.4 Melepas enkripsi
Klik kanan → Properties → Advanced → hilangkan centang **Encrypt contents** → OK.

---

## Bagian 4 — Publikasi Amajing Vault ke GitHub Pages (nama acak)

Supaya bisa dipakai di HP dan diinstal, aplikasi perlu alamat `https://`. Repo memakai **nama acak** (mis. `x7k2-vq9m-p4tw`) supaya tidak mudah ditemukan:
- Repo tanpa deskripsi, halaman ber-`noindex, nofollow` (tidak masuk Google).
- Alamat: `https://amajing-grace-2026.github.io/<nama-acak>/`

Catatan keamanan:
- **Repo dan alamatnya publik.** Siapa pun yang tahu link bisa membuka aplikasinya, tapi itu tidak masalah: aplikasi tidak menyimpan data apa pun, dan file `.amj` tetap butuh password.
- **Jangan pernah** mengunggah file `.amj`, file asli, atau password ke repo.

---

## Bagian 5 — Password yang benar-benar kuat

| Password | Perkiraan waktu dibobol* |
|---|---|
| `budi1990` | detik |
| `P@ssw0rd!` | menit (ada di semua daftar bocoran) |
| `Kucing-Hitam` | jam–hari |
| `kopi gajah lampu sungai pensil` (5 kata acak) | ratusan tahun |
| 7 kata acak dari tombol 🎲 | jauh melebihi umur alam semesta |

\*Dengan perlindungan 600.000 iterasi PBKDF2 di Amajing Vault. Angka kasar, hanya untuk perbandingan.

Aturan:
1. **Acak sungguhan.** Kata pilihan sendiri ("aku-sayang-ibu") jauh lebih mudah ditebak daripada kata yang diacak mesin.
2. **Satu password satu keperluan.** Jangan pakai password email/bank.
3. **Cadangan di luar perangkat:** kertas di dompet/laci, atau password manager (Bitwarden, Google Password Manager).

---

## Lampiran — Spesifikasi format .amj v1 (untuk jaga-jaga)

Supaya file tetap bisa dibuka **walau aplikasi ini hilang**, berikut formatnya (semua angka big-endian). Programmer mana pun bisa menulis ulang pembukanya dari spesifikasi ini.

| Offset | Panjang | Isi |
|---|---|---|
| 0 | 4 | Magic `AMJV` (`41 4D 4A 56`) |
| 4 | 1 | Versi = `1` |
| 5 | 1 | KDF = `1` (PBKDF2-HMAC-SHA256) |
| 6 | 4 | Iterasi (uint32), default 600000 |
| 10 | 16 | Salt acak |
| 26 | 12 | IV / nonce AES-GCM acak |
| 38 | 2 | Panjang petunjuk *n* (uint16) |
| 40 | *n* | Petunjuk, UTF-8, **tidak terenkripsi** |
| 40+*n* | sisa | Ciphertext AES-256-GCM + tag 16 byte |

- **Kunci** = PBKDF2-HMAC-SHA256(password dinormalisasi Unicode NFC → UTF-8, salt, iterasi, 32 byte).
- **AAD** = seluruh header (byte 0 … 40+*n*), sehingga mengubah petunjuk/iterasi juga membuat file ditolak.
- **Plaintext** = `[uint32 panjang JSON][JSON meta][isi file 1][isi file 2]…`
  `meta = { "v":1, "created":"ISO-8601", "note":"…"|null, "files":[{"name","type","size","lastModified"}] }`. Isi file berurutan sesuai `files`, masing-masing sepanjang `size`.

Contoh pembuka dengan Python (`pip install cryptography`):
```python
import json, struct, unicodedata, sys
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes

data = open(sys.argv[1], 'rb').read()
assert data[:4] == b'AMJV' and data[4] == 1 and data[5] == 1
it = struct.unpack('>I', data[6:10])[0]
salt, iv = data[10:26], data[26:38]
n = struct.unpack('>H', data[38:40])[0]
header, body = data[:40 + n], data[40 + n:]
pw = unicodedata.normalize('NFC', sys.argv[2]).encode()
key = PBKDF2HMAC(hashes.SHA256(), 32, salt, it).derive(pw)
plain = AESGCM(key).decrypt(iv, body, header)
m = struct.unpack('>I', plain[:4])[0]
meta = json.loads(plain[4:4 + m]); off = 4 + m
print('Catatan:', meta['note'])
for f in meta['files']:
    open(f['name'], 'wb').write(plain[off:off + f['size']]); off += f['size']
    print('Disimpan:', f['name'])
```
