# Project Plan: kerror (KenapaError CLI — AI Error Debugger Ramah Pemula)

Dokumen ini adalah panduan implementasi mandiri untuk membangun **kerror**, alat bantu berbasis terminal yang menangkap pesan *error* panjang (*stack trace*), lalu menjelaskannya dalam bahasa Indonesia yang sederhana beserta solusi perbaikannya menggunakan **Gemini 4 Hydrogen API**.

---

## 1. Ringkasan Proyek
* **Nama Proyek:** kerror (`KenapaError CLI`)
* **Tujuan:** Menghemat waktu *debugging* dengan menerjemahkan pesan *error* terminal yang rumit menjadi penjelasan ringkas, lokasi file penyebab *error*, dan langkah/kode perbaikan pasti.
* **Target Pengguna:** *Developer* pemula hingga menengah yang sering menemui *error* asing saat menjalankan perintah terminal (Node.js, Python, Go, Docker, Git, dll.).
* **Model AI Utama:** `gemini-4-hydrogen` (cepat agar tidak memperlambat alur kerja di terminal dan hemat token), dengan dukungan *override* melalui konfigurasi atau *environment variable* `KERROR_MODEL`.

---

## 2. Fitur Utama

### A. Minimum Viable Product (MVP - Fase 1)
1. **Command Wrapper (`kerror run <perintah>`):**
   * Menjalankan perintah terminal seperti biasa (misal: `kerror run npm run build` atau `kerror run python main.py`), termasuk meneruskan semua *flag* perintah target tanpa bentrok (misal: `kerror run npm test --watch`).
   * Menampilkan output terminal secara *real-time* lengkap dengan warna aslinya (`FORCE_COLOR=1`).
   * **Hemat Token & Cerdas:** Jika perintah selesai sukses (`exit code 0`) atau dihentikan manual oleh pengguna lewat `Ctrl+C` (`SIGINT` / `exit code 130`), alat ini diam saja dan tidak memanggil AI.
   * Jika perintah gagal (`exit code != 0`), alat ini membersihkan kode warna ANSI, memotong log secara cerdas, lalu mengirimkannya ke Gemini API.
   * Selalu mengembalikan *exit code* asli dari perintah yang dijalankan agar tidak merusak *command chaining* (`&&`, `||`, atau skrip CI).
2. **Pipe Mode (`<perintah> 2>&1 | kerror`):**
   * Memungkinkan pengguna menyalurkan (*pipe*) teks *error* atau *log* apa pun langsung ke dalam `kerror` untuk dianalisis.
   * Menampilkan bantuan (*help*) jika dijalankan tanpa argumen dan *stdin* kosong.
   * Mendukung opsi `--passthrough` agar log asli tetap tercetak ke terminal sebelum ringkasan AI ditampilkan.
3. **Konfigurasi Global (`kerror init` / `kerror config set-key`):**
   * Menyimpan API key dan preferensi model secara aman di direktori *home* pengguna (`~/.kerrorrc` melalui pustaka `conf`) agar CLI bisa dipakai dari folder proyek mana saja tanpa perlu file `.env` berulang.
   * Tetap mendukung *fallback* dari *environment variable* `GEMINI_API_KEY` dan `KERROR_MODEL`.
4. **Safe Context Reader (Membaca Potongan Kode Asli):**
   * Jika pesan *error* menyebutkan nama file dan nomor baris (misal: `src/app/page.tsx:42`), CLI otomatis membaca ±10 baris kode di sekitar baris tersebut agar solusi jauh lebih akurat.
   * **Pagar Keamanan:** Hanya boleh membaca file di dalam direktori kerja saat ini (`process.cwd()`). Otomatis mengabaikan `node_modules/`, `.git/`, direktori sistem, serta file sensitif (`.env`, `*.pem`, `*.key`, `credentials*`).
   * Menyediakan flag `--no-context` bagi pengguna yang tidak ingin potongan kode lokalnya dikirim ke *cloud*.
5. **Privacy Sanitizer (Sensor Data Sensitif):**
   * Otomatis menyensor (*masking*) teks sensitif seperti `API_KEY`, `PASSWORD`, `TOKEN`, *Bearer token*, *connection string* database, dan *private key* sebelum log maupun potongan kode dikirim ke Gemini API.
6. **Output Terstruktur & Penanganan Error *Graceful*:**
   * Memanfaatkan **Structured Outputs (`responseSchema` JSON)** dari `@google/genai` agar hasil selalu konsisten dalam 3 bagian berwarna di terminal:
     1. **Apa yang terjadi:** Penjelasan singkat dalam bahasa manusia.
     2. **Penyebab Utama:** File, nomor baris, atau konfigurasi yang bermasalah.
     3. **Cara Memperbaiki:** Perintah terminal atau potongan kode perbaikan yang siap salin.
   * Menangani kondisi *offline*, API key tidak valid, atau *rate limit* secara rapi tanpa membuat `kerror` ikut *crash* dengan *stack trace* internal.

### B. Pengembangan Lanjutan (Fase 2 - Opsional)
1. **Interactive Follow-Up (`--chat`):** Memungkinkan pengguna bertanya balik di terminal jika solusi pertama belum berhasil.
2. **Auto-Fix Patch (`--fix`):** Menampilkan *diff* dan menawarkan konfirmasi `(y/n)` untuk langsung menerapkan perubahan kode yang disarankan ke file terkait.

---

## 3. Tech Stack & Tooling Development Manual

* **Runtime & Bahasa:** Node.js (v20+) + TypeScript.
* **CLI Framework:** `commander` (dengan `.passThroughOptions()` dan `.allowUnknownOption()` agar *flag* perintah target tidak dibajak).
* **Process Execution:** Modul bawaan Node.js `child_process` (`spawn` dengan `stdio: 'pipe'` + `FORCE_COLOR=1`) & `strip-ansi` untuk membersihkan karakter warna sebelum parsing/kirim ke AI.
* **Konfigurasi Global:** `conf` (menyimpan API key & pengaturan model di direktori *home* lintas OS).
* **Terminal Styling:** `chalk` (pewarnaan teks) & `ora` (animasi *loading spinner* saat menunggu analisis AI).
* **AI SDK:** `@google/genai` (Model default: `gemini-4-hydrogen` dengan fitur *Structured Outputs*).
* **Dev & Build Tooling (untuk iterasi manual cepat):**
  * `tsx`: Menjalankan file `.ts` secara langsung saat ngoding (`npm run dev -- run "node app.js"`) tanpa perlu proses *build*.
  * `tsup`: Mem-bundle seluruh kode TypeScript menjadi file executable `dist/index.js` lengkap dengan *shebang* `#!/usr/bin/env node`.
  * `vitest`: Untuk *unit test* fungsi murni (`sanitizer.ts` & `context-extractor.ts`).

---

## 4. Arsitektur & Alur Kerja Sistem

```text
[User Terminal] ──► Mengetik: `kerror run npm run dev`
       │
       ▼
[Child Process Spawn] ──► Jalankan perintah (`stdio: 'pipe'`, `FORCE_COLOR=1`)
       │                  & teruskan stdout/stderr secara live ke terminal
       │
       ├──► Jika Exit Code == 0 ATAU dihentikan manual (SIGINT / Ctrl+C)
       │    └──► Selesai (Tidak memanggil AI, hemat token)
       │
       ▼ (Jika Exit Code != 0)
[Log Processor] ──► Strip ANSI + Smart Truncation (25 baris awal + 40 baris akhir,
       │            maks ~6.000 karakter)
       ▼
[Safe Context Reader] ──► Deteksi path file & baca ±10 baris kode di `process.cwd()`
       │                  (Abaikan node_modules/.env/dll; lewati jika `--no-context`)
       ▼
[Privacy Sanitizer] ──► Sensor string sensitif (API Key, Token, Password, Secret)
       ▼
[Gemini 4 Hydrogen API] ──► Analisis akar masalah (Structured Output JSON)
       │                    (Tangani error jaringan/API key secara graceful)
       ▼
[Terminal Formatter] ──► Tampilkan ringkasan berwarna (Masalah, Lokasi, Solusi)
       │                 & akhiri proses dengan exit code asli perintah target
```

---

## 5. Struktur Folder Proyek

```text
kerror/
├── src/
│   ├── commands/
│   │   ├── run.ts               # Eksekusi perintah, tangkap stderr, & handle SIGINT
│   │   └── config.ts            # Perintah `kerror init` / `kerror config set-key`
│   ├── lib/
│   │   ├── config.ts            # Pembaca/penyimpan konfigurasi global (`conf` + env)
│   │   ├── gemini.ts            # Klien @google/genai + Structured Output schema
│   │   ├── log-processor.ts     # Strip ANSI & smart truncation log
│   │   ├── context-extractor.ts # Regex path file lintas OS & pembaca kode aman
│   │   ├── sanitizer.ts         # Penyensor API key, token, & kredensial rahasia
│   │   └── formatter.ts         # Tampilan output berwarna & pesan error CLI
│   └── index.ts                 # Entry point utama CLI (shebang, Commander, & pipe mode)
├── tests/
│   ├── context-extractor.test.ts # Unit test stack trace (Node, Python, Go, Windows/Unix)
│   └── sanitizer.test.ts         # Unit test masking secret/API key
├── dist/                        # Hasil build tsup (diabaikan di .gitignore)
├── package.json                 # Konfigurasi `bin: { "kerror": "./dist/index.js" }`
├── tsconfig.json
├── .gitignore
├── .env.example                 # Opsional untuk testing lokal
├── README.md                    # Dokumentasi instalasi & cara penggunaan
└── PLANNING.md                  # Dokumen perencanaan ini
```

---

## 6. Roadmap Pengerjaan Manual (Target 3 Hari)

### Hari 1: Setup Proyek, Konfigurasi Global & Process Wrapper
- [ ] Inisialisasi proyek dan install dependensi:
  ```bash
  mkdir kerror && cd kerror
  npm init -y
  npm install commander chalk ora conf strip-ansi @google/genai
  npm install -D typescript @types/node tsx tsup vitest
  npx tsc --init
  ```
- [ ] Atur `package.json`: tambahkan `"type": "module"`, `"bin": { "kerror": "./dist/index.js" }`, serta script `"dev": "tsx src/index.ts"` dan `"build": "tsup src/index.ts --format esm --banner.js \"#!/usr/bin/env node\""`.
- [ ] Buat `src/lib/config.ts` dan `src/commands/config.ts` (`kerror init` & `kerror config set-key`) dengan *fallback* ke `GEMINI_API_KEY` dan `KERROR_MODEL`.
- [ ] Buat `src/commands/run.ts` menggunakan `child_process.spawn` (`stdio: 'pipe'`, `FORCE_COLOR=1`), penanganan `SIGINT` (`Ctrl+C`), dan penerusan *exit code* asli.
- [ ] Tes langsung selama ngoding pakai `npm run dev -- run "node -e 'process.exit(1)'"`.

### Hari 2: Log Processing, Safe Context Reader, Sanitizer & Integrasi Gemini
- [ ] Buat `src/lib/log-processor.ts` untuk menghapus kode warna ANSI dan memotong log secara cerdas (25 baris awal + 40 baris akhir, batas ~6.000 karakter).
- [ ] Buat `src/lib/context-extractor.ts` dengan validasi path di dalam `process.cwd()`, daftar pengecualian file/folder sensitif, dan dukungan flag `--no-context`.
- [ ] Buat `src/lib/sanitizer.ts` untuk menyensor API key, token, password, dan *connection string*.
- [ ] Buat `src/lib/gemini.ts` menggunakan **Structured Outputs (`responseSchema`)** dan `src/lib/formatter.ts` untuk merender output terminal, lengkap dengan penanganan *error* jaringan/API key secara *graceful*.

### Hari 3: Pipe Mode, Unit Testing, Build Global & Dokumentasi
- [ ] Tambahkan dukungan *stdin pipe* (`cat error.log | kerror`) di `src/index.ts`, penanganan *stdin* kosong, dan opsi `--passthrough`.
- [ ] Tulis *unit test* ringan di `tests/` lalu jalankan `npx vitest run` untuk memastikan regex *stack trace* dan *sanitizer* akurat.
- [ ] *Build* versi produksi dan daftarkan secara global di mesinmu:
  ```bash
  npm run build
  npm link
  ```
- [ ] Uji coba perintah `kerror` langsung dari folder proyek lain pada berbagai kasus nyata (sintaks error JS/TS/Python, port sudah terpakai, paket belum ter-install, dan menekan `Ctrl+C` saat menjalankan dev server), lalu tulis `README.md`.

---

## 7. Referensi Implementasi Inti (`gemini.ts`)

### System Instruction
```text
Kamu adalah asisten debugging senior yang menjelaskan error teknis kepada developer secara ringkas, akurat, dan mudah dipahami dalam bahasa Indonesia.
Analisis log error dan potongan kode (jika ada) yang diberikan. Fokus langsung pada akar masalah dan solusi paling konkret tanpa basa-basi.
```

### Structured Output Schema (`@google/genai`)
```ts
import { Type } from "@google/genai";

export const errorAnalysisSchema = {
  type: Type.OBJECT,
  properties: {
    apa_yang_terjadi: {
      type: Type.STRING,
      description: "Maksimal 2 kalimat sederhana dalam bahasa Indonesia menjelaskan inti masalah.",
    },
    penyebab_utama: {
      type: Type.STRING,
      description: "File, nomor baris, perintah, atau konfigurasi spesifik yang memicu error.",
    },
    cara_memperbaiki: {
      type: Type.STRING,
      description: "Langkah konkret atau potongan kode/perintah terminal perbaikan yang siap diterapkan.",
    },
  },
  required: ["apa_yang_terjadi", "penyebab_utama", "cara_memperbaiki"],
};
```