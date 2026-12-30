import { TelegramClient, Api } from "telegram";
import { StringSession } from "telegram/sessions";
import { TelegramConfig, getSessionString } from "./config";
import chalk from "chalk";

export interface ChannelInfo {
  id: string;
  title: string;
  username: string | null;
}

export interface ChannelMessage {
  channelId: string;
  channelTitle: string;
  messageId: number;
  date: Date;
  text: string;
  views: number;
}

export async function createClient(config: TelegramConfig): Promise<TelegramClient> {
  const sessionString = getSessionString();
  if (!sessionString) {
    console.error(chalk.red("No session found. Run the auth command first."));
    process.exit(1);
  }

  if (!config.apiId || !config.apiHash) {
    console.error(chalk.red("API ID and API Hash are required. Set TG_API_ID and TG_API_HASH or configure in config.json."));
    process.exit(1);
  }

  const session = new StringSession(sessionString);
  const client = new TelegramClient(session, config.apiId, config.apiHash, {
    connectionRetries: 5,
  });

  await client.connect();
  return client;
}

export async function fetchChannels(client: TelegramClient): Promise<ChannelInfo[]> {
  const dialogs = await client.getDialogs({ limit: 500 });
  const channels: ChannelInfo[] = [];

  for (const dialog of dialogs) {
    if (dialog.isChannel && !dialog.isGroup) {
      const entity = dialog.entity;
      if (entity && "title" in entity) {
        const chan = entity as Api.Channel;
        channels.push({
          id: dialog.id!.toString(),
          title: chan.title || "Unknown",
          username: chan.username || null,
        });
      }
    }
  }

  return channels;
}

export async function fetchMessages(
  client: TelegramClient,
  channels: ChannelInfo[],
  hoursBack: number,
  quiet: boolean
): Promise<ChannelMessage[]> {
  const cutoff = new Date(Date.now() - hoursBack * 60 * 60 * 1000);
  const allMessages: ChannelMessage[] = [];

  for (const channel of channels) {
    try {
      if (!quiet) {
        process.stderr.write(chalk.gray(`  Fetching: ${channel.title}...\r`));
      }

      const messages = await client.getMessages(channel.id, {
        limit: 100,
        offsetDate: Math.floor(Date.now() / 1000),
      });

      for (const msg of messages) {
        if (!msg.date || !msg.message) continue;
        const msgDate = new Date(msg.date * 1000);
        if (msgDate < cutoff) break;

        allMessages.push({
          channelId: channel.id,
          channelTitle: channel.title,
          messageId: msg.id,
          date: msgDate,
          text: msg.message,
          views: (msg as any).views || 0,
        });
      }
    } catch (err: any) {
      if (!quiet) {
        console.error(chalk.yellow(`  Warning: Could not fetch from ${channel.title}: ${err.message}`));
      }
    }
  }

  if (!quiet) {
    process.stderr.write("\r" + " ".repeat(60) + "\r");
  }

  // Sort by date, newest first
  allMessages.sort((a, b) => b.date.getTime() - a.date.getTime());

  return allMessages;
}
