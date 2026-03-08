# tg-digest

Fetch posts from all your Telegram channels and get an AI-powered digest. Uses your Telegram user account (via GramJS) to read channel posts, then summarizes them with an LLM (Anthropic Claude or OpenAI GPT).

## Install

```bash
npm i -g tg-digest
```

## Quick Start

1. Get Telegram API credentials at [my.telegram.org](https://my.telegram.org)
2. Authenticate:
   ```bash
   tg-digest auth
   ```
3. Set your LLM API key:
   ```bash
   export LLM_API_KEY=sk-...
   export TG_API_ID=12345
   export TG_API_HASH=your_api_hash
   ```
4. Run:
   ```bash
   tg-digest run
   ```

## Usage

```bash
# Authenticate with Telegram (interactive)
tg-digest auth

# Run digest (default: last 36 hours, Anthropic Claude, stdout)
tg-digest run

# List subscribed channels
tg-digest channels

# Custom time window
tg-digest run --hours 24

# Use OpenAI instead
tg-digest run --provider openai --model gpt-4o

# Save to file
tg-digest run --output digest.md

# Send to Telegram DM
tg-digest run --deliver telegram --target YOUR_CHAT_ID

# POST to webhook
tg-digest run --deliver webhook --target https://example.com/hook

# Dry run (raw JSON, no summarization)
tg-digest run --dry-run

# Quiet mode (for cron)
tg-digest run --quiet --output /tmp/digest.md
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
| `TG_API_ID` | Telegram API ID | — |
| `TG_API_HASH` | Telegram API Hash | — |
| `LLM_PROVIDER` | `anthropic` or `openai` | `anthropic` |
| `LLM_API_KEY` | LLM API key | — |
| `LLM_MODEL` | Model name | `claude-sonnet-4-6` |
| `HOURS_BACK` | Hours to look back | `36` |
| `DELIVER_MODE` | `stdout`, `telegram`, or `webhook` | `stdout` |
| `DELIVER_TARGET` | Chat ID or webhook URL | — |

### CLI flags

CLI flags override both config file and environment variables. See `tg-digest run --help`.

## Example Output

```
## AI / Tech
**OpenAI releases GPT-5 with native multimodal reasoning**
- Full multimodal chain-of-thought across text, images, audio (source: AI News) — shifts the baseline for what "reasoning" means in production AI
- Google responds with Gemini 2.5 price cuts across all tiers (source: Tech Updates) — race to the bottom on inference pricing accelerates

## Startups / VC
**A16z leads $200M Series C for autonomous coding startup**
- ...

## Contrarian Corner
- "LLMs are hitting a wall" — despite headlines, one researcher argues benchmark gains are plateauing...

## Action Items
- Sign up for the GPT-5 API waitlist before March 15
- Read the new EU AI Act compliance checklist (link in AI Policy channel)
```

## License

MIT
