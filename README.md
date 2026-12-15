# kerror (KenapaError CLI)

[![CI](https://github.com/rief-28/kerror/actions/workflows/ci.yml/badge.svg)](https://github.com/rief-28/kerror/actions/workflows/ci.yml)
![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)
![Gemini API](https://img.shields.io/badge/Powered%20by-Google%20Gemini-4285F4?logo=google&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-yellow.svg)

**kerror** (*KenapaError CLI*) adalah asisten *debugging* terminal berbasis **Google Gemini AI** yang menerjemahkan *stack trace* dan pesan *error* yang rumit menjadi penjelasan bahasa Indonesia yang ringkas, terstruktur, dan ramah pemula—lengkap dengan pratinjau perbaikan kode otomatis (`--fix`) serta sesi tanya jawab interaktif (`--chat`).

---

## ✨ Fitur Utama

- **🔍 Analisis Terstruktur & Mudah Dipahami** — Menguraikan log *error* menjadi 3 bagian jelas: **Apa yang terjadi**, **Penyebab utama**, dan **Cara memperbaiki**.
- **🚀 Command Wrapper (`kerror run`)** — Membungkus perintah terminal apa pun dan otomatis menganalisis penyebabnya ketika perintah berhenti dengan *exit code* gagal.
- **🔗 Pipe Mode (`| kerror`)** — Menerima output *error* langsung dari *pipeline* terminal (`2>&1 | kerror`), dilengkapi opsi `--passthrough` agar log asli tetap tampil.
- **🛠️ Auto-Fix dengan Konfirmasi (`--fix`)** — Mengusulkan perubahan baris kode secara presisi, menampilkan pratinjau *diff* merah-hijau, dan hanya menulis ke file setelah kamu menyetujui `(y/N)`.
- **💬 Mode Chat Interaktif (`--chat`)** — Membuka sesi diskusi langsung di terminal setelah analisis selesai tanpa perlu menyalin ulang log *error* maupun potongan kode.
- **🔒 Keamanan & Penyensoran Otomatis** — Otomatis menyensor API key, *password*, *Bearer token*, dan kredensial URL database sebelum dikirim ke API, serta memblokir pembacaan file sensitif (`.env`, `.pem`, `.key`, `node_modules`).

---

## 🖥️ Contoh Tampilan

```text
$ kerror run --fix "node app.js"

ReferenceError: hargaa is not defined
    at file:///project/app.js:2:23

 🔍 ANALISIS KERROR 

1. Apa yang terjadi:
   Program gagal dijalankan dengan error ReferenceError karena memanggil variabel bernama 'hargaa' yang belum dideklarasikan.

2. Penyebab utama:
   Pada file app.js baris 2 terdapat salah ketik (typo) pada pemanggilan variabel 'hargaa', sedangkan variabel yang tersedia adalah 'harga'.

3. Cara memperbaiki:
   Ubah 'hargaa' menjadi 'harga' pada baris 2 file app.js.

 🛠 USULAN PERBAIKAN: app.js 

  - console.log('Total:', hargaa);
  + console.log('Total:', harga);

Terapkan perubahan ini ke file? (y/N): y
✔ File app.js berhasil diperbarui!
```

---

## 📋 Prasyarat

- **Node.js** versi `20.0.0` atau lebih baru
- **Gemini API Key** gratis dari [Google AI Studio](https://aistudio.google.com/)

---

## 📦 Instalasi

1. **Clone repositori ini:**
   ```bash
   git clone https://github.com/rief-28/kerror.git
   cd kerror
   ```

2. **Install dependensi:**
   ```bash
   npm install
   ```

3. **Build proyek & daftarkan perintah secara global:**
   ```bash
   npm run build
   npm link
   ```

4. **Pastikan `kerror` sudah dikenali di terminal:**
   ```bash
   kerror --help
   ```

---

## ⚙️ Konfigurasi Awal

Simpan Gemini API Key kamu cukup sekali (tersimpan aman di konfigurasi lokal sistem):

```bash
# Mode interaktif
kerror init

# Atau langsung lewat argumen perintah
kerror config set-key GEMINI_API_KEY_KAMU
```

---

## 🚀 Cara Penggunaan

### 1. Menjalankan & Menganalisis Perintah (`run`)
Gunakan `kerror run` di depan perintah yang ingin dijalankan. Jika perintah sukses (*exit code* `0`), `kerror` tidak akan mengganggu output. Jika gagal, analisis otomatis muncul:

```bash
kerror run "node index.js"
kerror run "npm run build"
```

### 2. Perbaikan Kode Otomatis (`--fix`)
Tambahkan flag `--fix` agar `kerror` menyiapkan *patch* kode dan meminta konfirmasi sebelum mengubah file proyekmu:

```bash
kerror run --fix "node index.js"
```

### 3. Tanya Jawab Lanjutan (`--chat`)
Tambahkan flag `--chat` untuk berdiskusi langsung dengan Gemini mengenai *error* yang baru terjadi (bisa digabung dengan `--fix`):

```bash
kerror run --chat "node index.js"
kerror run --fix --chat "npm test"
```
*(Ketik `exit`, `keluar`, atau tekan Enter kosong untuk mengakhiri sesi chat).*

### 4. Mode Pipe (`| kerror`)
Salurkan output *stderr* dan *stdout* dari perintah apa pun langsung ke `kerror`:

```bash
# PowerShell / Bash
node index.js 2>&1 | kerror

# Tetap tampilkan log asli sebelum hasil analisis
node index.js 2>&1 | kerror --passthrough
```

### 5. Mode Tanpa Konteks Kode Lokal (`--no-context`)
Jika kamu hanya ingin mengirim pesan *error* terminal tanpa menyertakan cuplikan baris file dari folder proyek:

```bash
kerror run --no-context "node index.js"
```

---

## 🛡️ Keamanan & Privasi

`kerror` dirancang dengan prinsip *privacy-first* sebelum mengirim data ke Gemini API:

- **Redaksi Kredensial Otomatis**: Pola seperti `API_KEY=...`, `SECRET=...`, `PASSWORD=...`, `Authorization: Bearer ...`, serta kredensial pada URL database (`postgres://user:pass@host`) otomatis diganti menjadi `[REDACTED]`.
- **Pembatasan Akses File**: Ekstraksi konteks kode dan fitur `--fix` hanya diizinkan mengakses file di dalam direktori kerja aktif (`process.cwd()`) serta otomatis mengabaikan `.env`, `.pem`, `.key`, `credentials`, `node_modules`, `.git`, dan `dist`.

---

## 🗂️ Struktur Proyek

```text
kerror/
├── src/
│   ├── index.ts                 # Entry point CLI (Commander) & handler pipe mode
│   ├── commands/
│   │   ├── config.ts            # Perintah `init` dan `config set-key`
│   │   └── run.ts               # Wrapper eksekusi child_process (`kerror run`)
│   └── lib/
│       ├── analyzer.ts          # Orkestrator pipeline analisis, auto-fix, dan chat
│       ├── chat.ts              # Sesi tanya jawab multi-turn interaktif (`--chat`)
│       ├── config.ts            # Manajemen penyimpanan konfigurasi lokal (`conf`)
│       ├── context-extractor.ts # Ekstraksi cuplikan kode & validasi keamanan path
│       ├── formatter.ts         # Tampilan output terminal berwarna (`chalk`)
│       ├── gemini.ts            # Integrasi @google/genai, Structured Outputs & retry
│       ├── log-processor.ts     # Pembersihan kode warna ANSI & pemangkasan log
│       ├── patcher.ts           # Pratinjau diff & penerapan patch kode (`--fix`)
│       └── sanitizer.ts         # Penyensor data sensitif sebelum dikirim ke AI
├── tests/
│   ├── context-extractor.test.ts
│   └── sanitizer.test.ts
├── package.json
├── tsconfig.json
└── README.md
```

---

## 🧪 Pengembangan & Pengujian

```bash
# Jalankan mode pengembangan tanpa build ulang
npm run dev -- run "node file-test.js"

# Jalankan unit test (Vitest)
npm test

# Build bundle ESM ke folder dist/
npm run build
```

---

## 📄 Lisensi

Proyek ini dirilis di bawah lisensi [MIT](LICENSE).