export function sanitizeText(text: string): string {
  return (
    text
      .replace(
        /\b(API_KEY|SECRET|TOKEN|PASSWORD|PASSWD|PRIVATE_KEY|ACCESS_KEY)\s*[:=]\s*["']?([^\s"']+)["']?/gi,
        "$1=[REDACTED]"
      )
      .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, "Bearer [REDACTED]")
      .replace(/\b(AIza[0-9A-Za-z\-_]{35}|sk-[a-zA-Z0-9]{20,})\b/g, "[REDACTED_KEY]")
      .replace(/([a-zA-Z]+:\/\/[^:\s]+):([^@\s]+)@/g, "$1:[REDACTED]@")
  );
}