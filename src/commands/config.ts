import * as readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import chalk from "chalk";
import { setApiKey } from "../lib/config";

export async function runInitCommand(): Promise<void> {
  const rl = readline.createInterface({ input, output });

  console.log(chalk.cyan.bold("\nSelamat datang di kerror (KenapaError CLI)!"));
  console.log("Dapatkan Gemini API Key gratis di Google AI Studio.\n");

  const key = await rl.question(chalk.yellow("Masukkan Gemini API Key kamu: "));
  rl.close();

  if (!key.trim()) {
    console.log(chalk.red("✖ API Key tidak boleh kosong."));
    process.exit(1);
  }

  setApiKey(key);
  console.log(chalk.green("✔ API Key berhasil disimpan! Sekarang kamu siap pakai kerror.\n"));
}

export function runSetKeyCommand(key: string): void {
  if (!key.trim()) {
    console.log(chalk.red("✖ API Key tidak boleh kosong."));
    process.exit(1);
  }

  setApiKey(key);
  console.log(chalk.green("✔ API Key berhasil diperbarui!"));
}