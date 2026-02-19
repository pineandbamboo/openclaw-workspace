import type { HookHandler } from "openclaw/plugin-sdk";
import { appendFileSync } from "fs";

const QUEUE_FILE = `${process.env.HOME}/.openclaw/logs/message-queue.log`;

const handler: HookHandler = async (event) => {
  // Only process message events
  if (event.type !== "message") {
    return;
  }

  try {
    const { from, to, content, channelId } = event.context;

    // Skip WebChat messages
    if (channelId === "webchat") {
      return;
    }

    // Create message record
    const messageRecord = {
      timestamp: Date.now(),
      channelId,
      action: event.action,
      from: from || to,
      content: content || "",
      synced: false
    };

    // Append to queue file (JSONL format)
    const line = JSON.stringify(messageRecord) + "\n";
    appendFileSync(QUEUE_FILE, line, "utf8");

    console.log(`[message-sync] Queued message from ${channelId}`);

  } catch (error) {
    console.error(`[message-sync] Error:`, error);
  }
};

export default handler;
