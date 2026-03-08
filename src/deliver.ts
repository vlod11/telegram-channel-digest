import * as fs from "fs";
import * as https from "https";
import * as http from "http";
import { URL } from "url";
import { TelegramClient } from "telegram";
import { DeliverConfig, TelegramConfig } from "./config";
import { createClient } from "./telegram";
import chalk from "chalk";

export async function deliver(
  digest: string,
  config: DeliverConfig,
  telegramConfig: TelegramConfig,
  outputFile: string | undefined,
  quiet: boolean
): Promise<void> {
  // Save to file if --output specified
  if (outputFile) {
    fs.writeFileSync(outputFile, digest, "utf-8");
    if (!quiet) {
      console.error(chalk.green(`Digest saved to ${outputFile}`));
    }
  }

  switch (config.mode) {
    case "stdout":
      console.log(digest);
      break;

    case "telegram":
      await deliverTelegram(digest, config.target, telegramConfig, quiet);
      break;

    case "webhook":
      await deliverWebhook(digest, config.target, quiet);
      break;

    default:
      console.error(chalk.red(`Unknown delivery mode: ${config.mode}`));
      process.exit(1);
  }
}

async function deliverTelegram(
  digest: string,
  chatId: string,
  telegramConfig: TelegramConfig,
  quiet: boolean
): Promise<void> {
  if (!chatId) {
    console.error(chalk.red("Telegram delivery requires --target <chat_id>"));
    process.exit(1);
  }

  let client: TelegramClient | null = null;
  try {
    client = await createClient(telegramConfig);

    // Split long messages (Telegram limit ~4096 chars)
    const chunks = splitMessage(digest, 4000);
    for (const chunk of chunks) {
      await client.sendMessage(chatId, { message: chunk });
    }

    if (!quiet) {
      console.error(chalk.green(`Digest sent to Telegram chat ${chatId}`));
    }
  } finally {
    if (client) {
      await client.disconnect();
    }
  }
}

async function deliverWebhook(
  digest: string,
  url: string,
  quiet: boolean
): Promise<void> {
  if (!url) {
    console.error(chalk.red("Webhook delivery requires --target <url>"));
    process.exit(1);
  }

  const payload = JSON.stringify({
    digest,
    timestamp: new Date().toISOString(),
  });

  const parsed = new URL(url);
  const transport = parsed.protocol === "https:" ? https : http;

  return new Promise((resolve, reject) => {
    const req = transport.request(
      {
        hostname: parsed.hostname,
        port: parsed.port,
        path: parsed.pathname + parsed.search,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(payload),
        },
      },
      (res) => {
        if (!quiet) {
          console.error(chalk.green(`Webhook response: ${res.statusCode}`));
        }
        res.resume();
        res.on("end", resolve);
      }
    );

    req.on("error", (err) => {
      console.error(chalk.red(`Webhook error: ${err.message}`));
      reject(err);
    });

    req.write(payload);
    req.end();
  });
}

function splitMessage(text: string, maxLen: number): string[] {
  if (text.length <= maxLen) return [text];
  const chunks: string[] = [];
  let remaining = text;
  while (remaining.length > 0) {
    if (remaining.length <= maxLen) {
      chunks.push(remaining);
      break;
    }
    // Try to split at a newline
    let splitAt = remaining.lastIndexOf("\n", maxLen);
    if (splitAt < maxLen / 2) splitAt = maxLen;
    chunks.push(remaining.slice(0, splitAt));
    remaining = remaining.slice(splitAt);
  }
  return chunks;
}
