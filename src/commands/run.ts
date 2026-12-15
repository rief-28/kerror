import { spawn } from "node:child_process";
import chalk from "chalk";
import { runErrorAnalysis } from "../lib/analyzer";

export interface RunOptions {
  context?: boolean;
  fix?: boolean;
  chat?: boolean;
}

export async function runWrappedCommand(args: string[], options: RunOptions = {}): Promise<void> {
  if (args.length === 0) {
    console.log(chalk.red("✖ Harap masukkan perintah. Contoh: kerror run npm run dev"));
    process.exit(1);
  }

  const fullCommand = args.join(" ");
  let outputLog = "";
  let isManualStop = false;

  const child = spawn(fullCommand, {
    shell: true,
    stdio: "pipe",
    env: {
      ...process.env,
      FORCE_COLOR: "1",
    },
  });

  const handleSigint = () => {
    isManualStop = true;
    child.kill("SIGINT");
  };
  process.on("SIGINT", handleSigint);

  child.stdout?.on("data", (chunk: Buffer) => {
    const text = chunk.toString();
    process.stdout.write(text);
    outputLog += text;
  });

  child.stderr?.on("data", (chunk: Buffer) => {
    const text = chunk.toString();
    process.stderr.write(text);
    outputLog += text;
  });

  child.on("close", async (code) => {
    process.off("SIGINT", handleSigint);
    const exitCode = code ?? 1;

    if (exitCode === 0 || isManualStop) {
      process.exit(exitCode);
    }

    await runErrorAnalysis(outputLog, {
      useContext: options.context,
      autoFix: options.fix,
      chat: options.chat,
    });
    process.exit(exitCode);
  });
}