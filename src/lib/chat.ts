import * as readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { GoogleGenAI } from "@google/genai";
import chalk from "chalk";
import ora from "ora";
import { getApiKey, getModel } from "./config";
import { sanitizeText } from "./sanitizer";
import type { ErrorAnalysisResult } from "./gemini";

export async function startInteractiveErrorChat(
  sanitizedLog: string,
  sanitizedContext: string | null,
  initialAnalysis: ErrorAnalysisResult
): Promise<void> {
  if (!process.stdin.isTTY) {
    return;
  }

  const apiKey = getApiKey();
  if (!apiKey) {
    console.log(chalk.red("✖ API Key belum diatur. Jalankan: kerror init\n"));
    return;
  }

  const ai = new GoogleGenAI({ apiKey });
  const model = getModel();

  const initialPromptParts = [`=== LOG ERROR TERMINAL ===\n${sanitizedLog}`];
  if (sanitizedContext) {
    initialPromptParts.push(`\n=== POTONGAN KODE TERKAIT ===\n${sanitizedContext}`);
  }

  const initialAssistantReply = [
    `1. Apa yang terjadi: ${initialAnalysis.apa_yang_terjadi}`,
    `2. Penyebab utama: ${initialAnalysis.penyebab_utama}`,
    `3. Cara memperbaiki: ${initialAnalysis.cara_memperbaiki}`,
  ].join("\n\n");

  const chat = ai.chats.create({
    model,
    config: {
      systemInstruction:
        "Kamu adalah asisten debugging senior yang membantu developer memahami dan memperbaiki error terminal dalam bahasa Indonesia. Jawab pertanyaan lanjutan secara ringkas, praktis, dan langsung ke inti masalah berdasarkan log error dan potongan kode yang sudah diberikan.",
    },
    history: [
      {
        role: "user",
        parts: [{ text: initialPromptParts.join("\n") }],
      },
      {
        role: "model",
        parts: [{ text: initialAssistantReply }],
      },
    ],
  });

  console.log(
    chalk.bgBlue.white.bold(" 💬 MODE CHAT INTERAKTIF ") +
      chalk.gray(" (ketik 'exit' atau tekan Enter kosong untuk keluar)")
  );

  const rl = readline.createInterface({ input, output });

  try {
    while (true) {
      let question: string;
      try {
        question = await rl.question(chalk.cyan.bold("\nKamu > "));
      } catch {
        break;
      }

      const trimmed = question.trim();
      if (!trimmed || ["exit", "quit", "keluar", "q"].includes(trimmed.toLowerCase())) {
        break;
      }

      const spinner = ora({
        text: chalk.cyan("Gemini sedang menjawab..."),
        stream: process.stderr,
      }).start();

      try {
        const safeQuestion = sanitizeText(trimmed);
        const response = await chat.sendMessage({ message: safeQuestion });
        spinner.stop();

        const answer = response.text?.trim() || "(Tidak ada balasan dari Gemini)";
        console.log(chalk.green.bold("\nGemini >"));
        console.log(
          answer
            .split("\n")
            .map((line) => `  ${line}`)
            .join("\n")
        );
      } catch (err) {
        spinner.fail(chalk.red("Gagal mendapatkan balasan."));
        const message = err instanceof Error ? err.message : String(err);
        console.log(chalk.yellow(`  Detail: ${message}`));
      }
    }
  } finally {
    rl.close();
    console.log(chalk.gray("\nSesi chat selesai.\n"));
  }
}