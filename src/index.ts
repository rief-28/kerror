#!/usr/bin/env node
import { Command } from "commander";
import { runInitCommand, runSetKeyCommand } from "./commands/config";
import { runWrappedCommand, type RunOptions } from "./commands/run";
import { runErrorAnalysis } from "./lib/analyzer";

async function readPipedStdin(): Promise<string> {
  if (process.stdin.isTTY) {
    return "";
  }
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString("utf-8");
}

const program = new Command();

program
  .name("kerror")
  .description("KenapaError CLI — Penjelas error terminal ramah pemula")
  .version("1.0.0")
  .enablePositionalOptions()
  .option("--no-context", "Jangan kirim potongan kode lokal ke Gemini")
  .option("--passthrough", "Tampilkan kembali log asli saat menggunakan mode pipe");

program
  .command("init")
  .description("Setup awal untuk menyimpan Gemini API Key")
  .action(async () => {
    await runInitCommand();
  });

const configCmd = program.command("config").description("Kelola konfigurasi kerror");
configCmd
  .command("set-key <key>")
  .description("Simpan Gemini API Key secara langsung")
  .action((key: string) => {
    runSetKeyCommand(key);
  });

program
  .command("run <command...>")
  .description("Jalankan perintah terminal dan analisis jika terjadi error")
  .option("--no-context", "Jangan kirim potongan kode lokal ke Gemini")
  .option("--fix", "Tawarkan perbaikan kode otomatis jika ditemukan")
  .option("--chat", "Masuk ke mode tanya jawab interaktif setelah analisis selesai")
  .passThroughOptions()
  .allowUnknownOption()
  .action(async (commandArgs: string[], options: RunOptions) => {
    await runWrappedCommand(commandArgs, options);
  });

program.action(async (options: { context?: boolean; passthrough?: boolean }) => {
  const pipedLog = await readPipedStdin();

  if (!pipedLog.trim()) {
    program.help();
    return;
  }

  if (options.passthrough) {
    process.stdout.write(pipedLog + "\n");
  }

  await runErrorAnalysis(pipedLog, { useContext: options.context });
});

program.parse();