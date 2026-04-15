# Claudeception 🤖🪆

**Claude inside Claude.** Get full effort control (low / medium / high / max) without leaving claude.ai.

Anthropic doesn't expose an effort toggle in their chat interface — you're stuck at whatever default they've set (currently medium). Claudeception is a tiny React app that runs inside a Claude artifact and gives you the controls the main UI is missing.

No API key needed. No downloads. No setup. Just paste and go.

## Why?

- **Claude's effort level matters.** Max effort produces dramatically deeper reasoning on hard problems. Medium is fine for casual stuff, but if you're doing research, debugging, or anything requiring real thought, you want max.
- **Anthropic hasn't added an effort toggle to claude.ai yet.** Claude Code has `/effort`, the API has `output_config`, but the chat UI? Nothing.
- **This fixes that.** It runs as an artifact inside your existing claude.ai session, using your existing subscription. No API credits needed.

## What you get

- 🎚️ **Effort control** — low, medium, high, max
- 🤖 **Model picker** — auto-fetches all available models from the API (future-proof for 4.7, 5.0, etc.)
- 🌐 **Web search toggle** — enable/disable search per conversation
- 📎 **File uploads** — images and PDFs via button, paste, or drag & drop
- 💭 **Thinking blocks** — expandable view of Claude's reasoning
- 📊 **Token usage** — see input/output token counts per message

## How to use

1. Go to [claude.ai](https://claude.ai)
2. Start a new conversation
3. Copy the contents of `claudeception.jsx`
4. Paste it into the chat and say: **"Render this as a React artifact"**
5. Claude will render it in the artifact panel on the right
6. Start chatting in the artifact — you now have effort control! ⚡

## How it works

The artifact sandbox in claude.ai has built-in access to the Anthropic API — no API key required. Claudeception makes a standard API call with the effort parameter set to whatever you choose. Your claude.ai subscription covers the cost.
<img width="740" height="811" alt="image" src="https://github.com/user-attachments/assets/9ff48700-3d8f-451b-877f-40599900367d" />

## Important notes

- **This only works inside claude.ai's artifact panel.** It won't work standalone or on other platforms without an API key.
- **The artifact Claude is a separate session.** It doesn't share memory, conversation history, or context with the main chat.
- **Max effort burns more tokens** and takes longer to respond. That's the point — deeper thinking costs more compute. Use it when it matters.
- **Effort = "max" is Opus only.** Other models cap at "high."

## License

MIT — do whatever you want with it.

## Credits

Built by asking Claude to build itself a better interface. The irony is not lost on anyone.
