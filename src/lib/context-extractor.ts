import * as fs from "node:fs";
import * as path from "node:path";

const IGNORED_PARTS = ["node_modules", ".git", "dist", ".next"];
const SENSITIVE_FILES = [".env", ".pem", ".key", "credentials"];

export function resolveSafeProjectFile(rawFilePath: string): string | null {
  const cwd = process.cwd();
  const resolvedPath = path.resolve(cwd, rawFilePath);

  if (!resolvedPath.startsWith(cwd) || !fs.existsSync(resolvedPath)) {
    return null;
  }

  const lowerPath = resolvedPath.toLowerCase();
  if (
    IGNORED_PARTS.some((part) => lowerPath.includes(`${path.sep}${part}${path.sep}`)) ||
    SENSITIVE_FILES.some((secret) => path.basename(lowerPath).includes(secret))
  ) {
    return null;
  }

  return resolvedPath;
}

export function extractCodeContext(cleanLog: string): string | null {
  const standardMatch = cleanLog.match(/([a-zA-Z0-9_./\\-]+\.[a-zA-Z0-9]{1,6}):(\d+)/);
  const pythonMatch = cleanLog.match(/File "([^"]+)", line (\d+)/);

  const rawFilePath = standardMatch?.[1] || pythonMatch?.[1];
  const lineNumberStr = standardMatch?.[2] || pythonMatch?.[2];

  if (!rawFilePath || !lineNumberStr) return null;

  const targetLine = parseInt(lineNumberStr, 10);
  if (isNaN(targetLine) || targetLine <= 0) return null;

  const resolvedPath = resolveSafeProjectFile(rawFilePath);
  if (!resolvedPath) return null;

  try {
    const fileLines = fs.readFileSync(resolvedPath, "utf-8").split(/\r?\n/);
    const startLine = Math.max(1, targetLine - 10);
    const endLine = Math.min(fileLines.length, targetLine + 10);

    const snippet = fileLines
      .slice(startLine - 1, endLine)
      .map((content, idx) => {
        const currentLine = startLine + idx;
        const marker = currentLine === targetLine ? ">>" : "  ";
        return `${marker} ${currentLine} | ${content}`;
      })
      .join("\n");

    const relativePath = path.relative(process.cwd(), resolvedPath);
    return `File: ${relativePath} (sekitar baris ${targetLine})\n${snippet}`;
  } catch {
    return null;
  }
}