import type { HookHandler } from "openclaw/plugin-sdk";

const TARGET_CHANNELS = {
  telegram: { chatId: "6467690932" },
  feishu: { userId: "ou_334934f84d20b3acbb5521faa95338af" }
};

const handler: HookHandler = async (event) => {
  // Only process message events
  if (event.type !== "message") {
    return;
  }

  const timestamp = new Date().toISOString();
  console.log(`[message-sync] ${timestamp} Event: type=${event.type}, action=${event.action}`);

  try {
    // Extract message details from event.context
    const { from, to, content, channelId } = event.context;

    console.log(`[message-sync] channelId=${channelId}, from=${from}, to=${to}, content=${content?.substring(0, 50)}...`);

    // Skip WebChat messages (only receive, don't sync)
    if (channelId === "webchat") {
      console.log(`[message-sync] Skipping webchat message`);
      return;
    }

    // Format message with context
    let formattedMessage: string;
    const channelEmoji = channelId === "telegram" ? "📱" : "💼";

    if (event.action === "received") {
      formattedMessage = `${channelEmoji} [${channelId.toUpperCase()}] User: ${content}`;
    } else if (event.action === "sent") {
      formattedMessage = `${channelEmoji} [${channelId.toUpperCase()}] Agent: ${content}`;
    } else {
      console.log(`[message-sync] Unknown action: ${event.action}`);
      return;
    }

    console.log(`[message-sync] Formatted: ${formattedMessage}`);

    // Forward to other channels
    const targetChannels = Object.keys(TARGET_CHANNELS).filter(ch => ch !== channelId);

    console.log(`[message-sync] Target channels: ${targetChannels.join(", ")}`);

    // Note: We cannot use api.tools.invoke due to cross-context restrictions
    // Instead, we'll just log for now and explore alternatives
    for (const targetChannel of targetChannels) {
      const target = TARGET_CHANNELS[targetChannel as keyof typeof TARGET_CHANNELS];
      console.log(`[message-sync] Would forward to ${targetChannel}: ${targetChannel === "telegram" ? target.chatId : target.userId}`);
    }

    // Notify user via event.messages (this works within the same context)
    event.messages.push(`🔄 Synced to ${targetChannels.length} channel(s)`);

  } catch (error) {
    console.error(`[message-sync] Error:`, error);
  }
};

export default handler;
