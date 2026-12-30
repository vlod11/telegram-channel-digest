# Telegram Channel Digest

Fetch posts from your Telegram channels and get an AI-powered digest. Uses your Telegram user account (via GramJS) to read channel posts, then summarizes them with an LLM (Anthropic Claude or OpenAI GPT).

## Install from source

This repository contains a TypeScript command-line tool. Install its dependencies and build it locally:

```bash
git clone https://github.com/vlod11/telegram-channel-digest.git
cd telegram-channel-digest
npm install
npm run build
```

Run the examples below from the repository directory. This project was previously named `tg-digest`. The npm package with that old name belongs to a different project. This renamed project has not been published to npm.

## Quick start

1. Get Telegram API credentials at [my.telegram.org](https://my.telegram.org).
2. Authenticate interactively with `node dist/index.js auth`. This writes a Telegram session file in `~/.config/tg-digest/session`.
3. Set `TG_API_ID`, `TG_API_HASH` and the selected provider's `LLM_API_KEY` in your environment, or add them to the configuration file shown below. The interactive authentication step does not save the API ID and hash to that file.
4. Run `node dist/index.js run` for a digest, or `node dist/index.js run --dry-run` to fetch raw JSON without calling an LLM.

## Privacy and limits

The tool reads channel messages using your Telegram account. A normal digest sends their text to the configured model provider; provider usage may incur charges. The session file grants access to the account, so keep it and your API keys private. A dry run still connects to Telegram and prints the fetched messages. The configuration directory keeps its original `tg-digest` name so existing sessions and settings remain usable.

The current implementation examines up to 500 dialogs and fetches up to 100 messages per channel before applying the time window. It can therefore miss channels or older messages in busy channels, and a channel fetch may fail independently.

## Usage

```bash
# Authenticate with Telegram (interactive)
node dist/index.js auth

# Run digest (default: last 36 hours, Anthropic Claude, stdout)
node dist/index.js run

# List subscribed channels
node dist/index.js channels

# Custom time window
node dist/index.js run --hours 24

# Use OpenAI instead
node dist/index.js run --provider openai --model gpt-4o

# Save to file
node dist/index.js run --output digest.md

# Send to Telegram DM
node dist/index.js run --deliver telegram --target YOUR_CHAT_ID

# POST to webhook
node dist/index.js run --deliver webhook --target https://example.com/hook

# Dry run (raw JSON, no summarization)
node dist/index.js run --dry-run

# Quiet mode (for cron)
node dist/index.js run --quiet --output /tmp/digest.md
```

## Configuration

### Config file

`~/.config/tg-digest/config.json`:

```json
{
  "telegram": { "apiId": 12345, "apiHash": "your_api_hash" },
  "llm": { "provider": "anthropic", "model": "claude-sonnet-4-6", "apiKey": "sk-..." },
  "digest": { "hoursBack": 36 },
  "deliver": { "mode": "stdout", "target": "" }
}
```

### Environment variables

Environment variables override config file values:

| Variable | Description | Default |
|---|---|---|
| `TG_API_ID` | Telegram API ID | - |
| `TG_API_HASH` | Telegram API Hash | - |
| `LLM_PROVIDER` | `anthropic` or `openai` | `anthropic` |
| `LLM_API_KEY` | LLM API key | - |
| `LLM_MODEL` | Model name | `claude-sonnet-4-6` |
| `HOURS_BACK` | Hours to look back | `36` |
| `DELIVER_MODE` | `stdout`, `telegram`, or `webhook` | `stdout` |
| `DELIVER_TARGET` | Chat ID or webhook URL | - |

### CLI flags

CLI flags override both config file and environment variables. See `node dist/index.js run --help`.

## Example output

This illustrative sample uses fictional headlines.

```
## AI / Tech
**OpenAI releases GPT-5 with native multimodal reasoning**
- Full multimodal chain-of-thought across text, images, audio (source: AI News) - shifts the baseline for what "reasoning" means in production AI
- Google responds with Gemini 2.5 price cuts across all tiers (source: Tech Updates) - race to the bottom on inference pricing accelerates

## Startups / VC
**A16z leads $200M Series C for autonomous coding startup**
- ...

## Contrarian Corner
- "LLMs are hitting a wall" - despite headlines, one researcher argues benchmark gains are plateauing...

## Action Items
- Sign up for the GPT-5 API waitlist before March 15
- Read the new EU AI Act compliance checklist (link in AI Policy channel)
```

## License

MIT
