import { TelegramClient } from "telegram";
import { StringSession } from "telegram/sessions";
import * as readline from "readline";
import chalk from "chalk";
import { ensureConfigDir, saveSessionString, CONFIG_DIR } from "./config";

function ask(rl: readline.Interface, question: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer.trim());
    });
  });
}

export async function runAuth(): Promise<void> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  console.log(chalk.bold("\n--- telegram-channel-digest: Telegram Authentication ---\n"));
  console.log(chalk.gray("Get your API credentials at https://my.telegram.org\n"));

  const apiIdStr = await ask(rl, "Enter your API ID: ");
  const apiId = parseInt(apiIdStr, 10);
  if (isNaN(apiId) || apiId <= 0) {
    console.error(chalk.red("Invalid API ID"));
    rl.close();
    process.exit(1);
  }

  const apiHash = await ask(rl, "Enter your API Hash: ");
  if (!apiHash) {
    console.error(chalk.red("API Hash is required"));
    rl.close();
    process.exit(1);
  }

  const stringSession = new StringSession("");
  const client = new TelegramClient(stringSession, apiId, apiHash, {
    connectionRetries: 5,
  });

  await client.start({
    phoneNumber: async () => {
      return await ask(rl, "Enter your phone number (with country code): ");
    },
    password: async () => {
      return await ask(rl, "Enter your 2FA password (if set): ");
    },
    phoneCode: async () => {
      return await ask(rl, "Enter the verification code: ");
    },
    onError: (err) => {
      console.error(chalk.red("Auth error:"), err.message);
    },
  });

  const sessionString = client.session.save() as unknown as string;

  ensureConfigDir();
  saveSessionString(sessionString);

  console.log(chalk.green("\nAuthentication successful!"));
  console.log(chalk.gray(`Session saved to ${CONFIG_DIR}/session`));
  console.log(chalk.gray("Authentication is complete. You can now run the digest command.\n"));

  await client.disconnect();
  rl.close();
}
