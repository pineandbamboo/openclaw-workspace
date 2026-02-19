# OpenClaw 实用示例代码

## 示例 1：基础 Cron 任务

### 创建定时提醒

```bash
# 每天 9 点推送天气
openclaw cron add \
  --name "daily-weather" \
  --schedule "0 9 * * *" \
  --message "今天天气怎么样？" \
  --channel telegram
```

### Cron 表达式说明

```
┌───────────── 分钟 (0 - 59)
│ ┌───────────── 小时 (0 - 23)
│ │ ┌───────────── 日 (1 - 31)
│ │ │ ┌───────────── 月 (1 - 12)
│ │ │ │ ┌───────────── 星期 (0 - 6, 0=周日)
│ │ │ │ │
* * * * *
```

**常用示例：**
- `*/5 * * * *` - 每 5 分钟
- `0 9 * * 1-5` - 工作日 9 点
- `0 18 * * 5` - 每周五 18 点

---

## 示例 2：Hook 监听消息

### 创建消息监听 Hook

**文件：** `~/.openclaw/workspace/hooks/message-logger/HOOK.md`

```yaml
---
name: message-logger
description: "记录所有消息到日志文件"
metadata:
  openclaw:
    emoji: "📝"
    events: ["message:received", "message:sent"]
---
```

### Handler 代码

**文件：** `handler.ts`

```typescript
import type { HookHandler } from "openclaw/plugin-sdk";
import { appendFileSync } from "fs";

const LOG_FILE = `${process.env.HOME}/.openclaw/logs/messages.log`;

const handler: HookHandler = async (event) => {
  if (event.type !== "message") return;

  const { from, to, content, channelId } = event.context;
  const timestamp = new Date().toISOString();

  const logEntry = {
    timestamp,
    channelId,
    action: event.action,
    from: from || to,
    content: content || ""
  };

  appendFileSync(LOG_FILE, JSON.stringify(logEntry) + "\n", "utf8");
};

export default handler;
```

---

## 示例 3：跨渠道消息同步

### Hook 写入队列

**文件：** `handler.ts`

```typescript
import type { HookHandler } from "openclaw/plugin-sdk";
import { appendFileSync } from "fs";

const QUEUE_FILE = `${process.env.HOME}/.openclaw/logs/message-queue.log`;

const handler: HookHandler = async (event) => {
  if (event.type !== "message") return;

  const { from, to, content, channelId } = event.context;
  if (channelId === "webchat") return;

  const messageRecord = {
    timestamp: Date.now(),
    channelId,
    action: event.action,
    from: from || to,
    content: content || "",
    synced: false
  };

  appendFileSync(QUEUE_FILE, JSON.stringify(messageRecord) + "\n", "utf8");
};

export default handler;
```

### Cron 推送到其他渠道

**命令：**

```bash
openclaw cron add \
  --name "message-broadcaster" \
  --schedule "*/1 * * * *" \
  --session-target "isolated" \
  --message "读取消息队列并推送到其他渠道"
```

---

## 示例 4：自动化工作流

### 监控文件变化

```typescript
import type { HookHandler } from "openclaw/plugin-sdk";
import { watch } from "fs";

const handler: HookHandler = async (event, api) => {
  // 监听特定文件变化
  watch("/path/to/file", (eventType, filename) => {
    if (eventType === "change") {
      api.tools.invoke("message", {
        action: "send",
        channel: "telegram",
        target: "6467690932",
        message: `文件 ${filename} 已更新`
      });
    }
  });
};

export default handler;
```

---

## 示例 5：Sub-agent 任务拆解

### 创建子 Agent 处理复杂任务

```bash
# 创建子 Agent
openclaw agents add research-agent

# 配置绑定
# 在 openclaw.json 中添加：
{
  "agents": {
    "research-agent": {
      "bindings": {
        "telegram": {
          "chatIds": ["6467690932"]
        }
      }
    }
  }
}
```

### 在主 Agent 中调用子 Agent

```typescript
// 发送任务给子 Agent
await api.tools.invoke("sessions_send", {
  agentId: "research-agent",
  message: "研究 OpenClaw 最新功能"
});
```

---

## 📚 更多资源

- **官方文档：** https://docs.openclaw.ai
- **ClawHub Skills：** https://clawhub.com
- **社区：** https://discord.com/invite/clawd
