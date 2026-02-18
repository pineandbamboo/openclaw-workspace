---
name: message-sync
description: "Sync messages across all configured channels (Telegram, Feishu, WebChat)"
homepage: https://docs.openclaw.ai/automation/hooks
metadata:
  {
    "openclaw":
      {
        "emoji": "🔄",
        "events": ["message:received", "message:sent"],
        "install": [{ "id": "workspace", "kind": "workspace", "label": "Workspace Hook" }],
      },
  }
---

# Message Sync Hook

Automatically syncs messages across all configured channels to ensure multi-platform visibility.

## What It Does

When a message is received or sent on any channel:

1. **Intercepts the message** - Captures message:received and message:sent events
2. **Formats the message** - Adds sender/receiver context with emoji indicators
3. **Forwards to other channels** - Pushes to all other enabled channels
4. **Logs for debugging** - Records sync activity to `~/.openclaw/logs/message-sync.log`

## Message Format

Messages are formatted with context indicators:

```
[渠道] 发送者: 消息内容
```

Example:
```
[Telegram] Administrator: 你好，测试消息
[Feishu] Perlica: 收到！
```

## Supported Channels

- ✅ Telegram
- ✅ Feishu (飞书)
- ✅ WebChat (excluded from sync, only receives)

## Configuration

Configure target channels in `~/.openclaw/openclaw.json`:

```json
{
  "hooks": {
    "internal": {
      "entries": {
        "message-sync": {
          "enabled": true,
          "channels": {
            "telegram": { "enabled": true, "chatId": "6467690932" },
            "feishu": { "enabled": true, "userId": "ou_334934f84d20b3acbb5521faa95338af" }
          }
        }
      }
    }
  }
}
```

## Requirements

- OpenClaw Gateway must be running
- At least 2 channels must be configured and enabled
- Node.js runtime (bundled with OpenClaw)

## Disabling

To disable this hook:

```bash
openclaw hooks disable message-sync
```

Or via config:

```json
{
  "hooks": {
    "internal": {
      "entries": {
        "message-sync": { "enabled": false }
      }
    }
  }
}
```

## Log File

Activity is logged to: `~/.openclaw/logs/message-sync.log`

View logs:

```bash
tail -f ~/.openclaw/logs/message-sync.log
```

## Known Limitations

1. **Cross-context restrictions**: Some channels may block cross-context messaging
2. **Rate limits**: High-frequency messages may hit rate limits
3. **Media support**: Currently text-only (media files not synced)
4. **Edit/Delete**: Message edits and deletions are not synced

## Troubleshooting

**Messages not syncing:**
1. Check if the hook is enabled: `openclaw hooks list`
2. Check logs: `tail ~/.openclaw/logs/message-sync.log`
3. Verify channel configuration in openclaw.json
4. Restart Gateway: `openclaw gateway restart`

**Duplicate messages:**
- This indicates the hook is working correctly but may be triggering twice
- Check if multiple instances are running
- Review logs for duplicate event entries
