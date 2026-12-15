import { GoogleGenAI, Type } from "@google/genai";
import { getApiKey, getModel } from "./config";

export interface CodePatch {
  file_path: string;
  search_code: string;
  replace_code: string;
}

export interface ErrorAnalysisResult {
  apa_yang_terjadi: string;
  penyebab_utama: string;
  cara_memperbaiki: string;
  perbaikan_kode?: CodePatch;
}

const analysisSchema = {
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
    perbaikan_kode: {
      type: Type.OBJECT,
      description:
        "Isi HANYA jika ada potongan kode lokal dari konteks yang bisa langsung diperbaiki. Kosongkan jika error hanya butuh perintah terminal.",
      properties: {
        file_path: {
          type: Type.STRING,
          description: "Path relatif file yang akan diperbaiki persis seperti di konteks (contoh: src/app.js).",
        },
        search_code: {
          type: Type.STRING,
          description:
            "Baris kode asli yang bermasalah (harus persis sama karakter per karakter dengan file asli, TANPA nomor baris atau tanda '>>').",
        },
        replace_code: {
          type: Type.STRING,
          description: "Kode pengganti yang sudah diperbaiki (TANPA nomor baris).",
        },
      },
      required: ["file_path", "search_code", "replace_code"],
    },
  },
  required: ["apa_yang_terjadi", "penyebab_utama", "cara_memperbaiki"],
};

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function withRetry<T>(fn: () => Promise<T>, retries = 2, delayMs = 1500): Promise<T> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = msg.includes("503") || msg.includes("UNAVAILABLE") || msg.includes("429");
      if (!isTransient || attempt === retries) {
        throw err;
      }
      await sleep(delayMs * (attempt + 1));
    }
  }
  throw new Error("Gagal setelah beberapa kali percobaan.");
}

export async function analyzeErrorWithGemini(
  sanitizedLog: string,
  sanitizedContext: string | null
): Promise<ErrorAnalysisResult> {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error("API Key belum diatur. Jalankan perintah: kerror init");
  }

  const ai = new GoogleGenAI({ apiKey });
  const model = getModel();

  const promptParts = [`=== LOG ERROR TERMINAL ===\n${sanitizedLog}`];
  if (sanitizedContext) {
    promptParts.push(`\n=== POTONGAN KODE TERKAIT ===\n${sanitizedContext}`);
  }

  const response = await withRetry(() =>
    ai.models.generateContent({
      model,
      contents: promptParts.join("\n"),
      config: {
        systemInstruction:
          "Kamu adalah asisten debugging senior yang menjelaskan error teknis kepada developer secara ringkas, akurat, dan mudah dipahami dalam bahasa Indonesia. Fokus langsung pada akar masalah dan solusi konkret tanpa basa-basi.",
        responseMimeType: "application/json",
        responseSchema: analysisSchema,
      },
    })
  );

  if (!response.text) {
    throw new Error("Gemini tidak mengembalikan jawaban.");
  }

  return JSON.parse(response.text) as ErrorAnalysisResult;
}