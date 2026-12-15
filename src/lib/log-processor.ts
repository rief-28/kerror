import stripAnsi from "strip-ansi";

export function processErrorLog(rawLog: string): string {
  const cleanText = stripAnsi(rawLog).trim();
  const lines = cleanText.split(/\r?\n/);

  let truncated = cleanText;

  if (lines.length > 65) {
    const head = lines.slice(0, 25).join("\n");
    const tail = lines.slice(-40).join("\n");
    truncated = `${head}\n\n... [${lines.length - 65} baris log di tengah dipotong] ...\n\n${tail}`;
  }

  if (truncated.length > 6000) {
    return truncated.slice(-6000);
  }

  return truncated;
}