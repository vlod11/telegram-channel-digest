#!/usr/bin/env node

import { Command } from "commander";
import chalk from "chalk";
import { loadConfig } from "./config";
import { runAuth } from "./auth";
import { createClient, fetchChannels, fetchMessages } from "./telegram";
import { summarize } from "./summarize";
import { deliver } from "./deliver";

const program = new Command();

program
  .name("telegram-channel-digest")
  .description("Fetch posts from your Telegram channels and get an AI-powered digest")
  .version("1.0.0");

program
  .command("auth")
  .description("Authenticate with Telegram (interactive)")
  .action(async () => {
    try {
      await runAuth();
    } catch (err: any) {
      console.error(chalk.red("Authentication failed:"), err.message);
      process.exit(1);
    }
  });

program
  .command("channels")
  .description("List subscribed channels")
  .action(async () => {
    try {
      const config = loadConfig({});
      const client = await createClient(config.telegram);
      const channels = await fetchChannels(client);

      console.log(chalk.bold(`\nSubscribed channels (${channels.length}):\n`));
      for (const ch of channels) {
        const handle = ch.username ? chalk.gray(` @${ch.username}`) : "";
        console.log(`  ${ch.title}${handle}  ${chalk.dim(`[${ch.id}]`)}`);
      }
      console.log();

      await client.disconnect();
    } catch (err: any) {
      console.error(chalk.red("Error:"), err.message);
      process.exit(1);
    }
  });

program
  .command("run", { isDefault: true })
  .description("Fetch channels, summarize, and deliver digest")
  .option("--hours <number>", "Hours to look back", undefined)
  .option("--provider <name>", "LLM provider (anthropic or openai)")
  .option("--model <name>", "LLM model name")
  .option("--deliver <mode>", "Delivery mode (stdout, telegram, webhook)")
  .option("--target <value>", "Delivery target (chat ID or webhook URL)")
  .option("--output <file>", "Save digest to file")
  .option("--quiet", "Suppress non-essential output", false)
  .option("--dry-run", "Fetch messages but skip summarization (output raw JSON)", false)
  .action(async (opts) => {
    try {
      const config = loadConfig({
        provider: opts.provider,
        model: opts.model,
        hours: opts.hours ? parseInt(opts.hours, 10) : undefined,
        deliver: opts.deliver,
        target: opts.target,
      });

      const quiet = opts.quiet as boolean;
      const dryRun = opts.dryRun as boolean;

      if (!quiet) {
        console.error(chalk.bold("telegram-channel-digest") + chalk.gray(` - fetching last ${config.digest.hoursBack}h\n`));
      }

      // Connect and fetch
      const client = await createClient(config.telegram);
      const channels = await fetchChannels(client);

      if (!quiet) {
        console.error(chalk.gray(`Found ${channels.length} channels`));
      }

      const messages = await fetchMessages(client, channels, config.digest.hoursBack, quiet);
      await client.disconnect();

      if (!quiet) {
        console.error(chalk.gray(`Fetched ${messages.length} messages\n`));
      }

      // Dry run: output raw JSON
      if (dryRun) {
        console.log(JSON.stringify(messages, null, 2));
        return;
      }

      // Summarize
      const digest = await summarize(messages, config.llm, quiet);

      // Deliver
      await deliver(digest, config.deliver, config.telegram, opts.output, quiet);
    } catch (err: any) {
      console.error(chalk.red("Error:"), err.message);
      process.exit(1);
    }
  });

program.parse();
