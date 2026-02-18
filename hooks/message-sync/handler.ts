import type { HookHandler } from "openclaw/plugin-sdk";

const TARGET_CHANNELS = {
  telegram: {
    chatId: "6467690932"
  },
  feishu: {
    userId: "ou_334934f84d20b3acbb5521faa95338af"
  }
};

const handler: HookHandler = async (event, api) => {
  // Only process message events
  if (event.type !== "message") {
    return;
  }

  const timestamp = new Date().toISOString();
  const log = (msg: string) => {
    const logLine = `[${timestamp}] ${msg}\n`;
    const logPath = `${process.env.HOME}/.openclaw/logs/message-sync.log`;
    // Note: In production, use proper file append
    console.log(logLine.trim());
  };

  try {
    const { action, channelId, content, from, to } = event.context;

    // Skip WebChat messages (only receive, don't sync)
    if (channelId === "webchat") {
      return;
    }

    // Format message with context
    let formattedMessage: string;
    const channelEmoji = channelId === "telegram" ? "📱" : "💼";
    const senderId = from || to || "unknown";

    if (action === "received") {
      formattedMessage = `${channelEmoji} [${channelId.toUpperCase()}] User: ${content}`;
    } else if (action === "sent") {
      formattedMessage = `${channelEmoji} [${channelId.toUpperCase()}] Agent: ${content}`;
    } else {
      return; // Skip unknown actions
    }

    log(`Processing: ${formattedMessage}`);

    // Forward to other channels
    const targetChannels = Object.keys(TARGET_CHANNELS).filter(ch => ch !== channelId);

    for (const targetChannel of targetChannels) {
      try {
        const target = TARGET_CHANNELS[targetChannel as keyof typeof TARGET_CHANNELS];

        // Use message tool to send
        const result = await api.tools.invoke("message", {
          action: "send",
          channel: targetChannel,
          target: targetChannel === "telegram" ? target.chatId : target.userId,
          message: formattedMessage
        });

        log(`Forwarded to ${targetChannel}: ${result.ok ? "✅" : "❌"}`);
      } catch (error) {
        log(`Failed to forward to ${targetChannel}: ${error}`);
      }
    }

    // Add confirmation message (optional)
    event.messages.push(`🔄 Message synced to ${targetChannels.length} channel(s)`);
  } catch (error) {
    log(`Hook error: ${error}`);
  }
};

export default handler;
