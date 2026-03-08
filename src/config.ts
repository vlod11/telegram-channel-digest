import * as fs from "fs";
import * as path from "path";
import * as os from "os";

export interface TelegramConfig {
  apiId: number;
  apiHash: string;
}

export interface LLMConfig {
  provider: "anthropic" | "openai";
  model: string;
  apiKey: string;
}

export interface DigestConfig {
  hoursBack: number;
}

export interface DeliverConfig {
  mode: "stdout" | "telegram" | "webhook";
  target: string;
}

export interface AppConfig {
  telegram: TelegramConfig;
  llm: LLMConfig;
  digest: DigestConfig;
  deliver: DeliverConfig;
}

export const CONFIG_DIR = path.join(os.homedir(), ".config", "tg-digest");
export const CONFIG_FILE = path.join(CONFIG_DIR, "config.json");
export const SESSION_FILE = path.join(CONFIG_DIR, "session");

export function ensureConfigDir(): void {
  if (!fs.existsSync(CONFIG_DIR)) {
    fs.mkdirSync(CONFIG_DIR, { recursive: true });
  }
}

function loadConfigFile(): Partial<AppConfig> {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const raw = fs.readFileSync(CONFIG_FILE, "utf-8");
      return JSON.parse(raw);
    }
  } catch {
    // ignore malformed config
  }
  return {};
}

export function loadConfig(cliOverrides: Partial<{
  provider: string;
  model: string;
  hours: number;
  deliver: string;
  target: string;
}>): AppConfig {
  const file = loadConfigFile();
  const env = process.env;

  const telegram: TelegramConfig = {
    apiId: parseInt(env.TG_API_ID || "", 10) || file.telegram?.apiId || 0,
    apiHash: env.TG_API_HASH || file.telegram?.apiHash || "",
  };

  const llm: LLMConfig = {
    provider: (cliOverrides.provider || env.LLM_PROVIDER || file.llm?.provider || "anthropic") as "anthropic" | "openai",
    model: cliOverrides.model || env.LLM_MODEL || file.llm?.model || "claude-sonnet-4-6",
    apiKey: env.LLM_API_KEY || file.llm?.apiKey || "",
  };

  const digest: DigestConfig = {
    hoursBack: cliOverrides.hours || parseInt(env.HOURS_BACK || "", 10) || file.digest?.hoursBack || 36,
  };

  const deliver: DeliverConfig = {
    mode: (cliOverrides.deliver || env.DELIVER_MODE || file.deliver?.mode || "stdout") as "stdout" | "telegram" | "webhook",
    target: cliOverrides.target || env.DELIVER_TARGET || file.deliver?.target || "",
  };

  return { telegram, llm, digest, deliver };
}

export function getSessionString(): string | null {
  try {
    if (fs.existsSync(SESSION_FILE)) {
      return fs.readFileSync(SESSION_FILE, "utf-8").trim();
    }
  } catch {
    // ignore
  }
  return null;
}

export function saveSessionString(session: string): void {
  ensureConfigDir();
  fs.writeFileSync(SESSION_FILE, session, { mode: 0o600 });
}
