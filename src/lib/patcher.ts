import * as fs from "node:fs";
import * as readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import chalk from "chalk";
import { resolveSafeProjectFile } from "./context-extractor";
import type { CodePatch } from "./gemini";

export async function applyCodePatchWithConfirmation(patch: CodePatch): Promise<void> {
  if (!process.stdin.isTTY) {
    return;
  }

  const resolvedPath = resolveSafeProjectFile(patch.file_path);
  if (!resolvedPath) {
    console.log(chalk.yellow(`⚠ File "${patch.file_path}" tidak ditemukan atau tidak diizinkan untuk diubah.\n`));
    return;
  }

  const rawContent = fs.readFileSync(resolvedPath, "utf-8");
  const originalEol = rawContent.includes("\r\n") ? "\r\n" : "\n";

  const normalizedContent = rawContent.replace(/\r\n/g, "\n");
  const normalizedSearch = patch.search_code.replace(/\r\n/g, "\n");
  const normalizedReplace = patch.replace_code.replace(/\r\n/g, "\n");

  if (!normalizedSearch.trim() || !normalizedContent.includes(normalizedSearch)) {
    console.log(
      chalk.yellow(`⚠ Potongan kode di "${patch.file_path}" tidak cocok persis sehingga auto-fix dilewati.\n`)
    );
    return;
  }

  console.log(chalk.bgYellow.black.bold(` 🛠 USULAN PERBAIKAN: ${patch.file_path} `) + "\n");

  for (const line of normalizedSearch.split("\n")) {
    console.log(chalk.red(`  - ${line}`));
  }
  for (const line of normalizedReplace.split("\n")) {
    console.log(chalk.green(`  + ${line}`));
  }
  console.log("");

  const rl = readline.createInterface({ input, output });
  const answer = await rl.question(chalk.cyan.bold("Terapkan perubahan ini ke file? (y/N): "));
  rl.close();

  const agreed = ["y", "yes"].includes(answer.trim().toLowerCase());
  if (!agreed) {
    console.log(chalk.gray("Perubahan dibatalkan.\n"));
    return;
  }

  const updatedContent = normalizedContent
    .replace(normalizedSearch, normalizedReplace)
    .replace(/\n/g, originalEol);

  fs.writeFileSync(resolvedPath, updatedContent, "utf-8");
  console.log(chalk.green.bold(`✔ File ${patch.file_path} berhasil diperbarui!\n`));
}