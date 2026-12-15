import chalk from "chalk";
import ora from "ora";
import { processErrorLog } from "./log-processor";
import { extractCodeContext } from "./context-extractor";
import { sanitizeText } from "./sanitizer";
import { analyzeErrorWithGemini } from "./gemini";
import { printAnalysisResult } from "./formatter";
import { applyCodePatchWithConfirmation } from "./patcher";
import { startInteractiveErrorChat } from "./chat";

export interface AnalyzeOptions {
  useContext?: boolean;
  autoFix?: boolean;
  chat?: boolean;
}

export async function runErrorAnalysis(
  rawLog: string,
  options: AnalyzeOptions = {}
): Promise<void> {
  const spinner = ora({
    text: chalk.cyan("Menganalisis penyebab error dengan Gemini..."),
    stream: process.stderr,
  }).start();

  try {
    const cleanLog = processErrorLog(rawLog);
    const rawContext = options.useContext !== false ? extractCodeContext(cleanLog) : null;

    const safeLog = sanitizeText(cleanLog);
    const safeContext = rawContext ? sanitizeText(rawContext) : null;

    const analysis = await analyzeErrorWithGemini(safeLog, safeContext);
    spinner.stop();
    printAnalysisResult(analysis);

    if (options.autoFix) {
      if (analysis.perbaikan_kode) {
        await applyCodePatchWithConfirmation(analysis.perbaikan_kode);
      } else {
        console.log(chalk.gray("ℹ Tidak ada patch file otomatis untuk error jenis ini.\n"));
      }
    }

    if (options.chat) {
      await startInteractiveErrorChat(safeLog, safeContext, analysis);
    }
  } catch (err) {
    spinner.fail(chalk.red("Gagal menganalisis error."));
    const message = err instanceof Error ? err.message : String(err);
    console.log(chalk.yellow(`Detail: ${message}\n`));
  }
}