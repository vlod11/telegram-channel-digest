import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";
import { LLMConfig } from "./config";
import { ChannelMessage } from "./telegram";
import { buildPrompt, truncateMessages } from "./prompt";
import chalk from "chalk";

// Max input tokens to send to the LLM (leave room for output)
const MAX_INPUT_TOKENS = 100_000;

export async function summarize(
  messages: ChannelMessage[],
  config: LLMConfig,
  quiet: boolean
): Promise<string> {
  if (messages.length === 0) {
    return "No messages found in the given time window.";
  }

  if (!config.apiKey) {
    console.error(chalk.red(`LLM API key is required. Set LLM_API_KEY or configure in config.json.`));
    process.exit(1);
  }

  // Truncate if needed
  const truncated = truncateMessages(messages, MAX_INPUT_TOKENS);
  if (!quiet && truncated.length < messages.length) {
    console.error(
      chalk.yellow(`Truncated from ${messages.length} to ${truncated.length} messages to fit token limit.`)
    );
  }

  const { system, user } = buildPrompt(truncated);

  if (!quiet) {
    console.error(chalk.gray(`Summarizing ${truncated.length} messages with ${config.provider}/${config.model}...`));
  }

  if (config.provider === "anthropic") {
    return summarizeAnthropic(system, user, config);
  } else if (config.provider === "openai") {
    return summarizeOpenAI(system, user, config);
  } else {
    throw new Error(`Unknown LLM provider: ${config.provider}`);
  }
}

async function summarizeAnthropic(
  system: string,
  user: string,
  config: LLMConfig
): Promise<string> {
  const client = new Anthropic({ apiKey: config.apiKey });

  const response = await client.messages.create({
    model: config.model,
    max_tokens: 8192,
    system,
    messages: [{ role: "user", content: user }],
  });

  const textBlock = response.content.find((b) => b.type === "text");
  return textBlock ? textBlock.text : "No summary generated.";
}

async function summarizeOpenAI(
  system: string,
  user: string,
  config: LLMConfig
): Promise<string> {
  const client = new OpenAI({ apiKey: config.apiKey });

  const response = await client.chat.completions.create({
    model: config.model,
    max_tokens: 8192,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  });

  return response.choices[0]?.message?.content || "No summary generated.";
}
