import chalk from "chalk";
import type { ErrorAnalysisResult } from "./gemini";

export function printAnalysisResult(result: ErrorAnalysisResult): void {
  console.log("\n" + chalk.bgCyan.black.bold(" 🔍 ANALISIS KERROR ") + "\n");

  console.log(chalk.yellow.bold("1. Apa yang terjadi:"));
  console.log(`   ${result.apa_yang_terjadi}\n`);

  console.log(chalk.red.bold("2. Penyebab utama:"));
  console.log(`   ${result.penyebab_utama}\n`);

  console.log(chalk.green.bold("3. Cara memperbaiki:"));
  console.log(
    result.cara_memperbaiki
      .split("\n")
      .map((line) => `   ${line}`)
      .join("\n")
  );
  console.log("");
}