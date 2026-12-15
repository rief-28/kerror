import Conf from "conf";

interface KerrorConfig {
  apiKey?: string;
  model?: string;
}

const store = new Conf<KerrorConfig>({
  projectName: "kerror",
});

export function setApiKey(key: string): void {
  store.set("apiKey", key.trim());
}

export function getApiKey(): string | undefined {
  return process.env.GEMINI_API_KEY || store.get("apiKey");
}

export function getModel(): string {
  return process.env.KERROR_MODEL || store.get("model") || "gemini-4-hydrogen";
}