# OpenClaw 完整课程大纲

> 课程版本：v1.0
> 更新日期：2026-02-19
> 基于 ClawHub 3,002 个技能 + OpenClaw 新功能

---

## 📊 课程总览

| 级别 | ��期 | 核心内容 | 适合人群 |
|------|------|---------|---------|
| **初级** | 0-2 周 | OpenClaw 基础 + 常用 Skills | 零基础用户 |
| **中级** | 2-4 周 | 自动化工作流 + Hook + Cron | 有基础的开发者 |
| **高级** | 4-8 周 | Browser + Canvas + Memory + 自定义 Skills | 进阶开发者 |

---

## 🚀 初级课程：OpenClaw 入门（0-2 周）

### 学习目标

- ✅ 理解 OpenClaw 核心概念和架构
- ✅ 完成安装和基础配置
- ✅ 掌握常用 Skills 的安装和使用
- ✅ 能使用 OpenClaw 解决日常问题

---

### 模块 1：OpenClaw 简介（Day 1-2）

#### 1.1 什么是 OpenClaw

- AI Agent 框架概述
- 与其他工具（Cursor、Copilot）的区别
- 核心能力：Skills、Hooks、Memory、Browser

#### 1.2 安装和配置

```bash
# 安装 OpenClaw CLI
npm install -g openclaw

# 初始化工作区
openclaw init

# 检查状态
openclaw status
```

#### 1.3 核心文件结构

| 文件 | 作用 |
|------|------|
| `AGENTS.md` | Agent 身份和行为规范 |
| `TOOLS.md` | 本地工具和配置备注 |
| `MEMORY.md` | 长期记忆（仅主会话） |
| `memory/YYYY-MM-DD.md` | 每日日志 |
| `openclaw.json` | 主配置文件 |

#### 1.4 第一个对话

- 启动 Gateway 服务
- 连接 Telegram/Discord/Webchat
- 发送第一条消息

**实战练习：**
- 完成 OpenClaw 安装
- 连接一个渠道
- 询问天气并记录到每日日志

---

### 模块 2：ClawHub Skills 生态系统（Day 3-4）

#### 2.1 什么是 Skills

- Skills 定义：扩展 Agent 能力的模块
- 内置 vs 第三方 vs 自定义 Skills
- Skills 目录结构：`SKILL.md`、`handler.ts`

#### 2.2 安装 Skills

```bash
# 方法 1：ClawHub CLI（推荐）
npx clawhub@latest install weather

# 方法 2：手动安装
# 复制到 ~/.openclaw/skills/ 或 <project>/skills/

# 方法 3：GitHub 链接
# 直接粘贴仓库链接，Agent 自动处理
```

#### 2.3 技能分类概览（3,002 个技能）

| 分类 | 数量 | 典型用途 |
|------|------|---------|
| Productivity & Tasks | 135 | 任务管理、待办 |
| Communication | 132 | 消息处理 |
| Search & Research | 253 | 信息检索 |
| AI & LLMs | 287 | AI 能力扩展 |
| DevOps & Cloud | 212 | 服务器管理 |
| Browser & Automation | 139 | 网页自动化 |

#### 2.4 安全注意事项

- ⚠️ 检查 VirusTotal 报告
- ⚠️ 审查源代码
- ⚠️ 优先使用官方 Skills

**实战练习：**
- 安装 5 个常用 Skills
- 尝试使用每个 Skill

---

### 模块 3：基础对话与记忆（Day 5-6）

#### 3.1 对话模式

- 主会话（Main Session）vs 共享会话
- 如何正确提问
- 上下文管理技巧

#### 3.2 Memory 系统（基础）

- **临时记忆**：`memory/YYYY-MM-DD.md` - 每日日志
- **持久记忆**：`MEMORY.md` - 长期知识
- **会话记忆**：`sessions/` - 对话历史

#### 3.3 记忆最佳实践

```markdown
# 好的每日日志
## 今天完成的工作
- 完成项目 A 的 UI 设计
- 解决了登录接口的 bug

## 重要决策
- 选择 PostgreSQL 作为数据库

## 明天计划
- 开始实现用户认证
```

**实战练习：**
- 记录今天的学习笔记
- 更新 MEMORY.md 添加长期知识

---

### 模块 4：常用 Skills 实战（Day 7-10）

#### 4.1 天气查询（weather）

```bash
npx clawhub@latest install weather
```

**使用场景：** 日常提醒、出行规划

#### 4.2 语音转文字（openai-whisper-api）

```bash
npx clawhub@latest install openai-whisper-api
```

**使用场景：** 会议记录、语音笔记

#### 4.3 图像生成（openai-image-gen）

```bash
npx clawhub@latest install openai-image-gen
```

**使用场景：** 创意设计、内容生成

#### 4.4 Notion 集成（notion）

```bash
npx clawhub@latest install notion
```

**使用场景：** 知识管理、任务追踪

#### 4.5 飞书集成（内置）

- `feishu-doc` - 文档操作
- `feishu-wiki` - 知识库管理
- `feishu-drive` - 云存储
- `feishu-bitable` - 多维表格

**实战练习：**
- 使用天气 Skill 创建日常提醒
- 用飞书 Skill 操作一份文档

---

### 模块 5：多渠道通信（Day 11-12）

#### 5.1 支持的渠道

| 渠道 | 特点 | 配置复杂�� |
|------|------|-----------|
| Telegram | 推荐入门 | ⭐ |
| Discord | 社区友好 | ⭐⭐ |
| Slack | 企业场景 | ⭐⭐ |
| Webchat | 无需配置 | ⭐ |
| 飞书 | 国内友好 | ⭐⭐ |

#### 5.2 Telegram 配置

```json
{
  "channels": {
    "telegram": {
      "enabled": true,
      "token": "YOUR_BOT_TOKEN"
    }
  }
}
```

#### 5.3 消息最佳实践

- 在群聊中何时回复（不要刷屏）
- 使用 Emoji 反应代替回复
- 避免重复发送相同消息

**实战练习：**
- 配置 Telegram 渠道
- 在群聊中正确使用 Agent

---

### 模块 6：Gateway 服务管理（Day 13-14）

#### 6.1 Gateway 是什么

- 本地 HTTP 服务，监听外部事件
- 支持多渠道消息接入
- 安全的本地运行

#### 6.2 基本命令

```bash
# 检查状态
openclaw gateway status

# 启动服务
openclaw gateway start

# 停止服务
openclaw gateway stop

# 重启服务
openclaw gateway restart
```

#### 6.3 健康检查

```bash
# 检查 Gateway 健康状态
curl http://localhost:9527/health
```

**实战练习：**
- 启动 Gateway 服务
- 验证各渠道连接状态

---

### 🎯 初级实战项目

#### 项目 1：个人助手（天气 + 提醒）

**目标：** 创建一个能查天气、设置提醒的个人助手

**步骤：**
1. 安装 weather Skill
2. 配置 Telegram 渠道
3. 测试天气查询
4. 记录使用体验到每日日志

**验收标准：**
- 能通过 Telegram 查询天气
- Agent 记住了你的位置偏好

---

#### 项目 2：会议记录助手

**目标：** 自动记录会议并整理到飞书文档

**步骤：**
1. 安装 openai-whisper-api Skill
2. 配置飞书 Skill
3. 录制一段音频并转文字
4. 创建飞书文档保存记录

**验收标准：**
- 能将音频转为文字
- 文字保存到飞书文档

---

### 📦 初级推荐 Skills（Top 20）

| 优先级 | Skill | 用途 |
|--------|-------|------|
| ⭐⭐⭐ | weather | 天气查询 |
| ⭐⭐⭐ | notion | 知识管理 |
| ⭐⭐⭐ | feishu-doc | 文档操作（内置） |
| ⭐⭐ | openai-whisper-api | 语音转文字 |
| ⭐⭐ | openai-image-gen | 图像生成 |
| ⭐⭐ | healthcheck | 系统安全检查 |
| ⭐ | aisa-twitter-api | Twitter 搜索 |
| ⭐ | skill-creator | 创建自定义 Skill |

---

## 🔧 中级课程：自动化工作流（2-4 周）

### 学习目标

- ✅ 掌握 Cron 定时任务
- ✅ 理解 Hook 事件监听机制
- ✅ 能创建自动化工作流
- ✅ 理解子代理（Subagent）使用场景

---

### 模块 1：Cron 定时任务（Day 15-17）

#### 1.1 Cron 基础

**Cron 表达式格式：**
```
┌───────────── 分钟 (0 - 59)
│ ┌───────────── 小时 (0 - 23)
│ │ ┌───────────── 日 (1 - 31)
│ │ │ ┌───────────── 月 (1 - 12)
│ │ │ │ ┌───────────── 星期 (0 - 6)
│ │ │ │ │
* * * * *
```

**常用模式：**
- `*/5 * * * *` - 每 5 分钟
- `0 9 * * 1-5` - 工作日 9 点
- `0 18 * * 5` - 每周五 18 点
- `0 0 1 * *` - 每月 1 号

#### 1.2 创建定时任务

```bash
# 每天 9 点推送天气
openclaw cron add \
  --name "daily-weather" \
  --schedule "0 9 * * *" \
  --message "今天天气怎么样？" \
  --channel telegram

# 列出所有任务
openclaw cron list

# 删除任务
openclaw cron remove <job-id>
```

#### 1.3 Heartbeat vs Cron

| 场景 | 推荐 | 原因 |
|------|------|------|
| 精确时间触发 | Cron | 准点执行 |
| 批量检查（邮件+日历） | Heartbeat | 减少调用 |
| 一次性提醒 | Cron | 简单直接 |
| 需要上下文 | Heartbeat | 有对话历史 |

**实战练习：**
- 创建每日早安提醒
- 创建每周工作总结提醒

---

### 模块 2：Hook 事件监听（Day 18-21）

#### 2.1 什么是 Hook

- 事件驱动的响应机制
- 监听特定事件并执行代码
- 支持的事件类型：`message:received`、`message:sent`

#### 2.2 Hook 目录结构

```
~/.openclaw/workspace/hooks/
└── message-logger/
    ├── HOOK.md       # Hook 元数据
    └── handler.ts    # 处理代码
```

#### 2.3 创建消息记录 Hook

**HOOK.md:**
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

**handler.ts:**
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

#### 2.4 Hook 最佳实践

- 保持 Handler 简洁高效
- 异步处理耗时操作
- 记录错误日志便于调试

**实战练习：**
- 创建消息统计 Hook
- 创建关键词提醒 Hook

---

### 模块 3：自动化工作流设计（Day 22-25）

#### 3.1 工作流设计原则

1. **单一职责**：每个工作流只做一件事
2. **幂等性**：重复执行不会产生副作用
3. **可观测**：有日志和状态记录
4. **容错**：处理异常情况

#### 3.2 跨渠道消息同步

**场景：** 将 Telegram 消息同步到飞书

**设计：**
```
Telegram → Hook 写入队列 → Cron 每分钟读取 → 飞书推送
```

**Hook handler:**
```typescript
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
```

**Cron 任务：**
```bash
openclaw cron add \
  --name "message-broadcaster" \
  --schedule "*/1 * * * *" \
  --session-target "isolated" \
  --message "读取消息队列并推送到飞书"
```

#### 3.3 监控与告警

- 文件变化监控
- 服务健康检查
- 自动恢复机制

**实战练习：**
- 设计一个内容同步工作流
- 实现跨平台通知

---

### 模块 4：子代理（Subagent）（Day 26-28）

#### 4.1 什么是 Subagent

- 独立的 Agent 实例
- 处理复杂或耗时任务
- 与主 Agent 并行运行

#### 4.2 创建子 Agent

```bash
# 创建子 Agent
openclaw agents add research-agent

# 配置绑定（在 openclaw.json 中）
{
  "agents": {
    "research-agent": {
      "bindings": {
        "telegram": {
          "chatIds": ["YOUR_CHAT_ID"]
        }
      }
    }
  }
}
```

#### 4.3 子 Agent 管理命令

```bash
# 列出子代理
openclaw subagents list

# 发送指令
openclaw subagents steer <id> --message "继续处理下一个文件"

# 终止子代理
openclaw subagents kill <id>
```

#### 4.4 使用场景

| 场景 | 主 Agent | 子 Agent |
|------|----------|----------|
| 快速响应 | ✅ | - |
| 长时间研究 | - | ✅ |
| 并行任务 | - | ✅ |
| 隔离环境 | - | ✅ |

**实战练习：**
- 创建一个研究型子 Agent
- 分配一个信息收集任务

---

### 模块 5：配置文件深入（Day 29-30）

#### 5.1 openclaw.json 详解

```json
{
  "agents": {
    "defaults": {
      "model": "claude-sonnet-4-20250514",
      "compaction": {
        "memoryFlush": {
          "enabled": true,
          "softThresholdTokens": 4000
        }
      }
    }
  },
  "channels": {
    "telegram": {
      "enabled": true,
      "token": "${TELEGRAM_BOT_TOKEN}"
    },
    "discord": {
      "enabled": false
    }
  },
  "cron": {
    "enabled": true,
    "timezone": "Asia/Shanghai"
  }
}
```

#### 5.2 环境变量管理

```bash
# .env 文件
TELEGRAM_BOT_TOKEN=your_token
OPENAI_API_KEY=your_key
FEISHU_APP_ID=your_id
FEISHU_APP_SECRET=your_secret
```

**最佳实践：**
- 敏感信息用环境变量
- 不要提交 .env 到 Git
- 使用 `${VAR_NAME}` 引用

**实战练习：**
- 优化你的 openclaw.json 配置
- 添加环境变量支持

---

### 🎯 中级实战项目

#### 项目 1：智能消息路由器

**目标：** 根据消息内容自动路由到不同处理渠道

**功能：**
- 关键词识别
- 多渠道分发
- 消息日志记录

**步骤：**
1. 创建关键词检测 Hook
2. 配置多渠道推送
3. 实现消息日志
4. 添加错误处理

**验收标准：**
- 包含"紧急"的消息立即推送到飞书
- 普通消息记录到日志
- 错误不会导致系统崩溃

---

#### 项目 2：自动化日报系统

**目标：** 每天自动收集信息生成日报

**功能：**
- 定时触发（每天 18:00）
- 信息收集（天气、日程、待办）
- 格式化报告
- 推送到指定渠道

**步骤：**
1. 创建 Cron 任务触发
2. 配置数据收集流程
3. 设计报告模板
4. 实现渠道推送

**验收标准：**
- 每天准时生成日报
- 包含天气、日程摘要
- 自动推送到 Telegram

---

#### 项目 3：健康检查监控

**目标：** 定期检查系统健康状态并报告

**功能：**
- 磁盘空间监控
- 服务状态检查
- 异常自动告警

**步骤：**
1. 安装 healthcheck Skill
2. 配置检查项目
3. 设置告警阈值
4. 创建告警 Hook

**验收标准：**
- 每小时检查一次
- 磁盘低于 10% 时告警
- 服务停止时通知

---

### 📦 中级推荐 Skills（Top 15）

| 优先级 | Skill | 用途 |
|--------|-------|------|
| ⭐⭐⭐ | agent-council | AI 代理管理 |
| ⭐⭐⭐ | code-mentor | 编程导师 |
| ⭐⭐ | healthcheck | 系统安全检查 |
| ⭐⭐ | backend-patterns | 后端架构模式 |
| ⭐⭐ | agentskills-io | Skill 发布工具 |
| ⭐ | aisa-twitter-api | Twitter 搜索 |
| ⭐ | bidclub | 投资社区发布 |

---

## 🚀 高级课程：Browser + Canvas + Memory + 自定义 Skills（4-8 周）

### 学习目标

- ✅ 掌握 Browser Control 网页自动化
- ✅ 理解 Canvas 和 A2UI 系统
- ✅ 深入理解 Memory 混合搜索
- ✅ 能开发和发布自定义 Skills

---

### 模块 1：Browser Control 深入（Day 31-38）

#### 1.1 Browser Control 核心概念

- 基于 **Chrome DevTools Protocol (CDP)**
- AI Snapshot 系统：自动识别交互元素
- 与 Playwright/Puppeteer 的区别

#### 1.2 三种配置模式

| 模式 | 描述 | 使用场景 |
|------|------|---------|
| **openclaw** | 独立 Chromium 实例 | 推荐，最安全 |
| **chrome** | 扩展控制现有 Chrome | 需要已登录状态 |
| **remote** | 连接远程 CDP 端点 | 云部署 |

#### 1.3 基础操作命令

```bash
# 启动浏览器
openclaw browser --browser-profile openclaw start

# 打开网页
openclaw browser open https://example.com

# 获取页面快照（AI 自动识别元素）
openclaw browser snapshot

# 点击元素（引用编号，如 [1]）
openclaw browser click 1

# 输入文本
openclaw browser type 1 "搜索内容"

# 截图
openclaw browser screenshot --output result.png

# 导出 PDF
openclaw browser pdf --output page.pdf
```

#### 1.4 智能等待机制

```bash
# 推荐：使用精确条件
openclaw browser wait "#main" --load networkidle
openclaw browser wait --url "**/dashboard" --timeout-ms 15000

# 不推荐：固定延迟
sleep 5  # ❌ 不可靠
```

#### 1.5 Snapshot 两种模式

| 模式 | 特点 | 适用场景 |
|------|------|---------|
| **AI Snapshot** | LLM 理解页面语义 | 复杂页面、动态内容 |
| **Role Snapshot** | Playwright aria-ref | 稳定元素、表单操作 |

#### 1.6 自动化脚本编写

**示例：自动登录脚本**

```bash
#!/bin/bash
# auto-login.sh

PROFILE="openclaw"
TARGET_URL="https://example.com/login"

# 启动浏览器
openclaw browser --browser-profile $PROFILE start
sleep 2

# 打开登录页
openclaw browser open $TARGET_URL

# 等待表单加载
openclaw browser wait "#login-form" --timeout-ms 10000

# 获取快照
openclaw browser snapshot

# 填写表单（假设元素编号为 1,2,3）
openclaw browser type 1 "user@example.com"  # 用户名
openclaw browser type 2 "password123"       # 密码
openclaw browser click 3                     # 登录按钮

# 等待跳转
openclaw browser wait --url "**/dashboard" --timeout-ms 15000

# 截图保存
openclaw browser screenshot --output dashboard.png

echo "登录成功！"
```

#### 1.7 Python 集成

```python
import subprocess
import json

def openclaw_browser(command: str) -> str:
    """执行 OpenClaw 浏览器命令"""
    result = subprocess.run(
        f"openclaw browser {command}",
        shell=True,
        capture_output=True,
        text=True
    )
    return result.stdout

# 工作流
openclaw_browser("open https://example.com")
snapshot = openclaw_browser("snapshot --json")
elements = json.loads(snapshot)
openclaw_browser("click 1")
openclaw_browser("screenshot --output page.png")
```

#### 1.8 使用场景

| 场景 | 实现方式 |
|------|---------|
| UI 自动化测试 | Snapshot + click + assert |
| 价格监控 | 定时访问 + 数据提取 |
| 表单批量填写 | type + submit 循环 |
| 网页归档 | PDF 导出 + 截图 |
| 内容监控 | 定期截图对比 |

#### 1.9 安全最佳实践

- ✅ 使用 openclaw profile 隔离数据
- ✅ 不要在公网暴露 Gateway
- ✅ 敏感操作使用环境变量
- ❌ 不要用于恶意爬虫

**实战练习：**
- 编写自动登录脚本
- 实现价格监控工具
- 创建网页归档系统

---

### 模块 2：Canvas 与 A2UI（Day 39-44）

#### 2.1 Canvas 核心概念

- **Agent 驱动的可视化工作区**
- 基于 HTML/CSS/JS 的动态界面
- 支持本地 Canvas 文件和远程 URL

#### 2.2 A2UI 协议（Agent-to-UI）

**核心操作：**
- `beginRendering` - 开始渲染界面
- `surfaceUpdate` - 更新组件
- `dataModelUpdate` - 更新数据
- `deleteSurface` - 删除界面

#### 2.3 Canvas 存储位置

```
~/Library/Application Support/OpenClaw/canvas/<session>/...
```

#### 2.4 CLI 命令操作

```bash
# 显示 Canvas 面板
openclaw nodes canvas present --node <id>

# 导航到路径
openclaw nodes canvas navigate --node <id> --url "/"

# 执行 JavaScript
openclaw nodes canvas eval --node <id> --js "document.title"

# 捕获快照
openclaw nodes canvas snapshot --node <id>
```

#### 2.5 A2UI 消息格式

**v0.8 格式示例：**

```json
// 开始渲染
{
  "beginRendering": {
    "surfaceId": "main",
    "root": "root"
  }
}

// 更新组件
{
  "surfaceUpdate": {
    "surfaceId": "main",
    "components": [
      {
        "id": "root",
        "component": {
          "Column": {
            "children": {"explicitList": ["title", "content"]}
          }
        }
      },
      {
        "id": "title",
        "component": {
          "Text": {
            "text": {"literalString": "Canvas Dashboard"},
            "usageHint": "h1"
          }
        }
      },
      {
        "id": "content",
        "component": {
          "Text": {
            "text": {"literalString": "Hello from A2UI!"},
            "usageHint": "body"
          }
        }
      }
    ]
  }
}
```

#### 2.6 快速推送示例

```bash
# 文本推送
openclaw nodes canvas a2ui push --node <id> --text "Hello World"

# JSONL 文件推送
cat > /tmp/a2ui.jsonl <<'EOF'
{"surfaceUpdate":{"surfaceId":"main","components":[...]}}
{"beginRendering":{"surfaceId":"main","root":"root"}}
EOF

openclaw nodes canvas a2ui push --jsonl /tmp/a2ui.jsonl --node <id>
```

#### 2.7 从 Canvas 触发 Agent

```javascript
// 在 Canvas 的 JavaScript 中
window.location.href = "openclaw://agent?message=Analyze%20this%20data";
```

#### 2.8 使用场景

| 场景 | 实现方式 |
|------|---------|
| 数据可视化 | 动态图表 + 实时更新 |
| 待办管理 | 交互式列表 + 状态同步 |
| 监控面板 | 实时数据 + 告警提示 |
| AI-Native CRM | 客户卡片 + 操作按钮 |

#### 2.9 Canvas vs 传统 UI

| 特性 | Canvas (A2UI) | 传统 Web UI |
|------|--------------|------------|
| Agent 生成 | ✅ 原生支持 | ❌ 需要手动编码 |
| 实时更新 | ✅ 协议级支持 | ⚠️ 需要 WebSocket |
| 响应式 | ✅ 自动适配 | ⚠️ 手动适配 |
| 状态管理 | ✅ 内置 | ⚠️ 需要框架 |

**实战练习：**
- 创建一个待办事项面板
- 实现实时监控仪表板
- 开发 AI-Native CRM 界面

---

### 模块 3：Memory 系统深度解析（Day 45-50）

#### 3.1 Memory 架构

```
┌────────────────────────────────────────┐
│           Memory System                │
├────────────────────────────────────────┤
│  ┌─────────┐  ┌─────────┐  ┌────────┐ │
│  │ Markdown│→ │ SQLite  │← │Embedding│ │
│  │ Storage │  │  Index  │  │Provider │ │
│  └─────────┘  └─────────┘  └────────┘ │
│       ↓            ↓            ↓      │
│  ┌─────────────────────────────────┐  │
│  │  Hybrid Search (BM25 + Vector)  │  │
│  └─────────────────────────────────┘  │
└────────────────────────────────────────┘
```

#### 3.2 三层记忆类型

| 类型 | 位置 | 加载时机 | 用途 |
|------|------|---------|------|
| **临时记忆** | `memory/YYYY-MM-DD.md` | 会话启动时加载今天和昨天的 | 每日日志 |
| **持久记忆** | `MEMORY.md` | 仅主会话加载 | 长期知识 |
| **会话记忆** | `sessions/` | 按需搜索 | 历史对话 |

#### 3.3 文件优先哲学

**核心理念：**
- ✅ Markdown 是数据源（不是向量数据库）
- ✅ 人类可读（任何文本编辑器）
- ✅ 版本控制友好（Git）
- ✅ 无供应商锁定

#### 3.4 混合搜索（Hybrid Search）

```typescript
// 默认权重：70% 向量 + 30% BM25
const score = 0.7 * vectorScore + 0.3 * textScore;
```

| 搜索类型 | 优势 | 示例 |
|---------|------|------|
| **向量搜索** | 语义匹配 | "网关主机" ≈ "运行网关的机器" |
| **BM25 搜索** | 精确匹配 | 错误代码、函数名、ID |

#### 3.5 Embedding 提供商选择

**优先级：Local → OpenAI → Gemini**

```typescript
// 自动选择逻辑
if (canAutoSelectLocal(options)) {
  return createProvider("local");  // ~600MB，离线
}
return createProvider("openai");   // text-embedding-3-small
return createProvider("gemini");   // gemini-embedding-001
```

#### 3.6 性能优化技巧

| 技巧 | 效果 |
|------|------|
| 使用本地 Embedding | 离线 + 免费 |
| 批处理 API 调用 | 50% 成本节省 |
| 合理切片大小 | 平衡精度和速度 |
| 缓存常用查询 | 减少重复计算 |

#### 3.7 自动记忆刷新

```json
{
  "agents": {
    "defaults": {
      "compaction": {
        "memoryFlush": {
          "enabled": true,
          "softThresholdTokens": 4000
        }
      }
    }
  }
}
```

**触发时机：** 上下文压缩前自动保存重要信息

#### 3.8 记忆文件最佳实践

**好的 MEMORY.md 结构：**

```markdown
# MEMORY.md - 长期记忆

## 项目约定
- 使用 TypeScript 编写所有新代码
- API 响应格式统一使用 { success, data, error }

## 重要决策
- 2026-01-15: 决定使用 SQLite 而非 PostgreSQL
- 2026-02-01: 认证系统采用 JWT + Refresh Token

## 常用命令
- 部署：`npm run deploy -- --env production`
- 测试：`npm test -- --coverage`

## 待办事项
- [ ] 完成用户设置页面
- [ ] 添加导出功能
```

**好的每日日志：**

```markdown
# memory/2026-02-19.md

## 今天完成的工作
- 研究了 OpenClaw 的 Browser Control 功能
- 实���了自动登录脚本
- 配置了 Canvas 面板

## 重要发现
- Playwright 需要单独安装 Chromium
- A2UI 协议支持动态组件更新

## 遇到的问题
- Chrome Extension 模式需要手动点击工具栏
- 解决：使用 openclaw profile 替代

## 明天计划
- 研究 Memory 混合搜索
- 实现自定义 Skill
```

#### 3.9 搜索记忆

```bash
# 使用 memory_search 工具
# 查询："我们什么时候决定使用 TypeScript？"
# 返回：相关片段 + 文件路径 + 行号 + 相关性评分
```

**实战练习：**
- 优化你的 MEMORY.md 结构
- 实现每日记忆自动刷新
- 测试混合搜索效果

---

### 模块 4：自定义 Skill 开发（Day 51-58）

#### 4.1 Skill 目录结构

```
my-skill/
├── SKILL.md           # Skill 元数据和文档
├── handler.ts         # 核心逻辑（可选）
├── package.json       # 依赖管理
├── tsconfig.json      # TypeScript 配置
├── README.md          # 使用说明
└── assets/            # 静态资源（可选）
```

#### 4.2 SKILL.md 格式

```yaml
---
name: my-skill
display_name: "My Custom Skill"
description: "A brief description of what this skill does"
version: "1.0.0"
author: "Your Name <email@example.com>"
license: MIT
tags: [productivity, automation]
metadata:
  openclaw:
    icon: "🚀"
    category: "Productivity"
    requires_api_key: false
    platforms: [macos, linux, windows]
---

# My Custom Skill

## 功能描述

详细说明这个 Skill 的功能和用途。

## 安装

\`\`\`bash
npx clawhub@latest install my-skill
\`\`\`

## 使用方法

提供使用示例和代码片段。

## 配置

说明需要的配置项。

## API 参考

详细的 API 文档。
```

#### 4.3 Handler 开发

**TypeScript Handler:**

```typescript
import type { HookHandler } from "openclaw/plugin-sdk";

interface SkillConfig {
  apiKey?: string;
  endpoint: string;
}

const handler: HookHandler = async (event, api) => {
  // 读取配置
  const config = api.config.get<SkillConfig>();

  // 处理事件
  if (event.type === "message") {
    const { content } = event.context;

    // 调用工具
    const result = await api.tools.invoke("web_search", {
      query: content
    });

    // 返回结果
    return {
      text: `搜索结果：${result}`
    };
  }
};

export default handler;
```

#### 4.4 使用工具 API

```typescript
// 调用其他工具
await api.tools.invoke("message", {
  action: "send",
  channel: "telegram",
  target: "CHAT_ID",
  message: "Hello!"
});

// 读取配置
const token = api.config.get("apiToken");

// 写入日志
api.logger.info("Processing completed");
```

#### 4.5 打包和发布

**创建发布包：**

```bash
# 使用 skill-creator
npx clawhub@latest install skill-creator

# 打包 Skill
openclaw skill package ./my-skill

# 发布到 ClawHub
openclaw skill publish ./my-skill
```

**package.json 配置：**

```json
{
  "name": "openclaw-skill-my-skill",
  "version": "1.0.0",
  "description": "My custom OpenClaw skill",
  "main": "dist/handler.js",
  "scripts": {
    "build": "tsc",
    "prepublishOnly": "npm run build"
  },
  "keywords": ["openclaw", "skill", "automation"],
  "dependencies": {
    "openclaw-plugin-sdk": "^1.0.0"
  },
  "devDependencies": {
    "@types/node": "^20.0.0",
    "typescript": "^5.0.0"
  }
}
```

#### 4.6 Skill 开发最佳实践

| 原则 | 说明 |
|------|------|
| **单一职责** | 一个 Skill 只做一件事 |
| **幂等性** | 重复执行不产生副作用 |
| **错误处理** | 优雅处理异常情况 |
| **文档完整** | SKILL.md 详细说明 |
| **类型安全** | 使用 TypeScript |
| **测试覆盖** | 编写单元测试 |

#### 4.7 调试技巧

```typescript
// 使用日志
api.logger.debug("Debug info", { data });
api.logger.info("Processing started");
api.logger.error("Error occurred", { error });

// 本地测试
// 1. 复制到 ~/.openclaw/skills/my-skill/
// 2. 重启 Gateway
// 3. 在对话中测试
```

#### 4.8 常见模式

**模式 1：Webhook 处理**

```typescript
const handler: HookHandler = async (event, api) => {
  if (event.type === "webhook") {
    const { payload } = event.context;

    // 处理 webhook
    await processWebhook(payload);

    return { success: true };
  }
};
```

**模式 2：定时任务**

```typescript
const handler: HookHandler = async (event, api) => {
  if (event.type === "cron") {
    // 执行定时任务
    const data = await fetchData();
    await api.tools.invoke("message", {
      action: "send",
      message: formatData(data)
    });
  }
};
```

**模式 3：命令响应**

```typescript
const handler: HookHandler = async (event, api) => {
  if (event.type === "message" && event.content?.startsWith("/")) {
    const command = event.content.slice(1);
    const args = command.split(" ");

    switch (args[0]) {
      case "stats":
        return await getStats();
      case "help":
        return await getHelp();
    }
  }
};
```

**实战练习：**
- 开发一个简单的天气查询 Skill
- 实现一个待办事项管理 Skill
- 发布你的第一个 Skill 到 ClawHub

---

### 模块 5：高级配置与优化（Day 59-62）

#### 5.1 性能优化配置

```json
{
  "agents": {
    "defaults": {
      "model": "claude-sonnet-4-20250514",
      "thinking": "medium",
      "compaction": {
        "memoryFlush": {
          "enabled": true,
          "softThresholdTokens": 4000
        }
      }
    }
  },
  "memory": {
    "embedding": {
      "provider": "local",
      "model": "nomic-embed-text"
    },
    "search": {
      "hybridWeight": 0.7,
      "topK": 10
    }
  }
}
```

#### 5.2 安全配置

```json
{
  "security": {
    "allowedOrigins": ["https://example.com"],
    "rateLimit": {
      "enabled": true,
      "maxRequests": 100,
      "windowMs": 60000
    },
    "apiKeys": {
      "encryptAtRest": true
    }
  }
}
```

#### 5.3 多 Agent 协作

```json
{
  "agents": {
    "main": {
      "model": "claude-sonnet-4",
      "subagents": ["researcher", "writer"]
    },
    "researcher": {
      "model": "claude-haiku-4",
      "skills": ["web-search", "note-taking"]
    },
    "writer": {
      "model": "claude-sonnet-4",
      "skills": ["notion", "feishu-doc"]
    }
  }
}
```

#### 5.4 监控和日志

```json
{
  "logging": {
    "level": "info",
    "file": "~/.openclaw/logs/agent.log",
    "rotation": {
      "enabled": true,
      "maxSize": "100M",
      "maxFiles": 10
    }
  },
  "metrics": {
    "enabled": true,
    "endpoint": "/metrics"
  }
}
```

**实战练习：**
- 优化你的 Agent 配置
- 设置日志轮转
- 配置多 Agent 系统

---

### 🎯 高级实战项目

#### 项目 1：智能价格监控系统

**目标：** 自动监控电商价格变化并通知

**功能：**
- 使用 Browser Control 访问网页
- 提取价格信息
- 检测价格变化
- 自动发送通知

**步骤：**
1. 编写浏览器自动化脚本
2. 实现价格提取逻辑
3. 设置 Cron 定时检查
4. 配置告警通知

**验收标准：**
- 每小时自动检查一次
- 价格下降超过 10% 时通知
- 历史价格记录到飞书表格

---

#### 项目 2：AI-Native CRM 系统

**目标：** 使用 Canvas 构建智能客户管理系统

**功能：**
- A2UI 动态生成客户卡片
- 实时数据更新
- AI 智能推荐
- 交互式操作界面

**步骤：**
1. 设计 Canvas 界面布局
2. 实现 A2UI 组件系统
3. 集成飞书 Bitable 存储数据
4. 添加 AI 分析功能

**验收标准：**
- Canvas 显示客户列表
- 点击客户显示详细信息
- AI 推荐下一步行动
- 数据持久化到飞书

---

#### 项目 3：智能知识库助手

**目标：** 基于 Memory 系统构建知识问答助手

**功能：**
- 混合搜索（语义 + 精确）
- 自动学习新知识
- 智能问答
- 知识图谱可视化

**步骤：**
1. 设计知识库结构
2. 实现混合搜索
3. 配置自动学习
4. 创建 Canvas 可视化界面

**验收标准：**
- 能准确回答历史问题
- 自动从文档中提取知识
- Canvas 显示知识图谱
- 支持多语言搜索

---

#### 项目 4：自定义 Skill 发布

**目标：** 开发并发布一个完整的 Skill

**功能：**
- 完整的 SKILL.md 文档
- TypeScript Handler 实现
- 单元测试覆盖
- 发布到 ClawHub

**步骤：**
1. 选择需求场景
2. 设计 Skill API
3. 实现核心逻辑
4. 编写测试和文档
5. 打包发布

**验收标准：**
- 通过 `npx clawhub@latest install` 安装
- 功能完整可用
- 文档清晰详细
- 无安全漏洞

---

### 📦 高级推荐 Skills（Top 10）

| 优先级 | Skill | 用途 |
|--------|-------|------|
| ⭐⭐⭐ | skill-creator | 创建和打包 Skills |
| ⭐⭐⭐ | agentskills-io | 发布和管理 Skills |
| ⭐⭐⭐ | agent-council | 多代理系统 |
| ⭐⭐ | browse | 浏览器自动化指南 |
| ⭐⭐ | cc-godmode | 多代理开发工作流 |
| ⭐⭐ | backend-patterns | 后端架构模式 |
| ⭐⭐ | claude-team | 多 Claude 协调 |
| ⭐ | code-mentor | 编程导师 |
| ⭐ | agentlens | 代码库理解 |

---

## 🎓 附录

### A. 常见问题（FAQ）

#### Q1: OpenClaw 与 Cursor 的区别？

| 特性 | OpenClaw | Cursor |
|------|----------|--------|
| 定位 | AI Agent 框架 | AI 代码编辑器 |
| 核心 | Skills + Hooks + Memory | 代码补全 |
| 交互 | 多渠道对话 | 编辑器内 |
| 扩展 | 3,002+ Skills | 插件系统 |

**总结：** OpenClaw 更像"AI 操作系统"，Cursor 更像"AI 编辑器"。

#### Q2: 如何选择 Embedding 提供商？

| 场景 | 推荐 |
|------|------|
| 隐私敏感 | Local（离线） |
| 高并发 | OpenAI（快速） |
| 成本敏感 | Local（免费） |
| 多语言 | Gemini（支持广） |

#### Q3: Browser vs 传统爬虫？

| 特性 | Browser Control | 传统爬虫 |
|------|----------------|---------|
| 动态内容 | ✅ 原生支持 | ⚠️ 需要渲染引擎 |
| AI 理解 | ✅ Snapshot 语义 | ❌ 纯文本 |
| 维护成本 | 低（AI 适应） | 高（选择器易变） |
| 性能 | 中等 | 高 |

---

### B. 学习资源

#### 官方资源
- **OpenClaw 官网：** https://openclaw.ai/
- **官方文档：** https://docs.openclaw.ai/
- **GitHub 仓库：** https://github.com/openclaw/openclaw
- **ClawHub：** https://www.clawhub.ai/

#### 社区资源
- **Reddit r/LocalLLaMA：** 讨论本地 AI
- **Reddit r/MachineLearningAndAI：** AI 研究
- **Discord 社区：** https://discord.com/invite/clawd

#### 推荐阅读
- [Browser 自动化指南](https://help.apiyi.com/en/openclaw-browser-automation-guide-en.html)
- [Memory 系统深度解析](https://snowan.gitbook.io/study-notes/ai-blogs/openclaw-memory-system-deep-dive)
- [A2UI 协议规范](https://docs.openclaw.ai/platforms/mac/canvas)

---

### C. 技能树

```mermaid
graph TD
    A[OpenClaw 入门] --> B[基础配置]
    A --> C[常用 Skills]
    A --> D[Memory 基础]
    
    B --> E[自动化工作流]
    C --> E
    D --> E
    
    E --> F[Cron 任务]
    E --> G[Hook 监听]
    E --> H[Subagent]
    
    F --> I[高级开发]
    G --> I
    H --> I
    
    I --> J[Browser Control]
    I --> K[Canvas + A2UI]
    I --> L[Memory 深度]
    I --> M[自定义 Skills]
    
    J --> N[企业应用]
    K --> N
    L --> N
    M --> N
```

---

### D. 课程时间表（8 周完整版）

| 周次 | 内容 | 关键交付 |
|------|------|---------|
| **Week 1** | OpenClaw 入门 + 基础配置 | 完成安装，连接渠道 |
| **Week 2** | 常用 Skills + Memory 基础 | 个人助手项目 |
| **Week 3** | Cron 定时任务 | 定时提醒系统 |
| **Week 4** | Hook 事件监听 | 消息路由器项目 |
| **Week 5** | Browser Control 基础 | 自动登录脚本 |
| **Week 6** | Canvas + A2UI | 可视化面板 |
| **Week 7** | Memory 深度 + 自定义 Skills | 知识库助手 |
| **Week 8** | 综合项目 | 完整 AI 应用 |

---

### E. 术语表

| 术语 | 定义 |
|------|------|
| **Agent** | AI 代理，具有自主决策能力的软件实体 |
| **Skill** | 技能，扩展 Agent 能力的模块 |
| **Hook** | 钩子，事件驱动的响应机制 |
| **Memory** | 记忆，基于文件的 RAG 系统 |
| **Snapshot** | 快照，捕获页面或界面的当前状态 |
| **A2UI** | Agent-to-UI，AI 生成动态界面的协议 |
| **CDP** | Chrome DevTools Protocol，浏览器控制协议 |
| **RAG** | Retrieval-Augmented Generation，检索增强生成 |
| **Embedding** | 嵌入，文本向量化表示 |
| **BM25** | 文本检索算法，用于精确匹配 |

---

## 🎉 结语

恭喜你完成了 OpenClaw 完整课程大纲的学习！

### 下一步建议

1. **实践项目：** 从初级项目开始，逐步完成高级项目
2. **社区参与：** 加入 Discord 社区，分享你的作品
3. **贡献代码：** 为开源 Skills 贡献代码
4. **持续学习：** 关注 OpenClaw 最新功能和最佳实践

### 记住

- 🚀 **从简单开始：** 不要一开始就追求完美
- 🧪 **多实验：** 实践是最好的学习方式
- 📝 **记录笔记：** 好记性不如烂笔头
- 🤝 **寻求帮助：** 社区有很多热心的开发者

**祝你学习愉快！**

---

*课程大纲版本：v1.0*  
*最后更新：2026-02-19*  
*维护者：OpenClaw 社区*