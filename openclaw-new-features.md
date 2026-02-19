# OpenClaw 新功能研究报告

> 研究日期：2026-02-19
> 数据来源：官方文档、技术博客、GitHub、社区讨论

---

## 目录

1. [Browser Control 浏览器控制](#1-browser-control-浏览器控制)
2. [Canvas 画布与 A2UI](#2-canvas-画布与-a2ui)
3. [Memory 记忆系统](#3-memory-记忆系统)
4. [其他核心功能](#4-其他核心功能)
5. [最佳实践](#5-最佳实践)
6. [参考资源](#6-参考资源)

---

## 1. Browser Control 浏览器控制

### 功能概述

OpenClaw 的浏览器控制是基于 **Chrome DevTools Protocol (CDP)** 的完整浏览器自动化能力，允许 AI Agent 直接操作网页，而非仅仅"讨论"网页。

### 核心特性

| 特性 | 描述 | 价值 |
|------|------|------|
| CDP 协议控制 | 通过 Chrome DevTools Protocol 直接控制浏览器 | 绕过 GUI 限制，机器速度执行 |
| 智能元素引用 | Snapshot 系统自动识别并编号交互元素 | 无需手动选择器，AI 直接引用元素 |
| 隔离浏览器环境 | 独立的 OpenClaw 浏览器配置文件 | 与个人浏览数据完全分离，安全可控 |
| 多快照模式 | AI Snapshot 和 Role Snapshot 模式 | 适应不同场景的元素识别需求 |
| 全操作支持 | 点击、输入、拖拽、截图、PDF 导出 | 覆盖所有常见网页自动化操作 |

### 三种配置模式

```json
{
  "profiles": {
    "openclaw": {
      "description": "独立 Chromium 实例，专用用户数据目录",
      "useCase": "推荐默认模式，最安全"
    },
    "chrome": {
      "description": "通过扩展控制现有 Chrome 标签页",
      "useCase": "需要利用已登录状态时使用"
    },
    "remote": {
      "description": "连接远程 CDP 端点（如 Browserless）",
      "cdpUrl": "wss://chrome.browserless.io?token=YOUR_TOKEN",
      "useCase": "云部署或无头服务"
    }
  }
}
```

### 使用场景

- **自动化测试**：UI 回归测试、E2E 测试
- **数据采集**：价格监控、竞品分析
- **表单自动化**：批量填写重复表单
- **网页监控**：定期截图对比、内容变更检测
- **内容归档**：PDF 导出、截图保存

### 代码示例

#### 基础自动化流程

```bash
# 1. 启动浏览器
openclaw browser --browser-profile openclaw start

# 2. 打开网页
openclaw browser open https://example.com

# 3. 获取页面快照
openclaw browser snapshot

# 4. 点击元素（假设搜索框是 [1]）
openclaw browser click 1

# 5. 输入搜索内容
openclaw browser type 1 "OpenClaw 教程"

# 6. 保存截图
openclaw browser screenshot --output result.png
```

#### 自动登录脚本

```bash
#!/bin/bash
# OpenClaw 浏览器自动化示例：自动登录

PROFILE="openclaw"
TARGET_URL="https://example.com/login"

# 启动浏览器
openclaw browser --browser-profile $PROFILE start
sleep 2

# 导航到登录页
openclaw browser open $TARGET_URL
openclaw browser wait "#login-form" --timeout-ms 10000

# 获取页面快照
openclaw browser snapshot

# 填写登录表单
openclaw browser type 1 "user@example.com"  # 用户名
openclaw browser type 2 "password123"       # 密码
openclaw browser click 3                     # 登录按钮

# 等待登录完成
openclaw browser wait --url "**/dashboard" --timeout-ms 15000

# 保存结果截图
openclaw browser screenshot --output dashboard.png
```

#### Python 集成

```python
import subprocess
import json

def openclaw_browser(command: str) -> str:
    """执行 OpenClaw 浏览器命令并返回结果"""
    result = subprocess.run(
        f"openclaw browser {command}",
        shell=True,
        capture_output=True,
        text=True
    )
    return result.stdout

# 打开页面
openclaw_browser("open https://example.com")

# 获取快照
snapshot = openclaw_browser("snapshot --json")
elements = json.loads(snapshot)

# 点击第一个按钮
openclaw_browser("click 1")

# 截图
openclaw_browser("screenshot --output page.png")
```

---

## 2. Canvas 画布与 A2UI

### 功能概述

Canvas 是一个 **Agent 驱动的可视化工作区**，用于 HTML/CSS/JS、A2UI 和小型交互式 UI 界面。它是 OpenClaw 最具创新性的功能之一。

### A2UI（Agent-to-UI）

A2UI 是一种让 AI Agent 能够动态生成和更新用户界面的协议：

- **beginRendering**：开始渲染一个界面
- **surfaceUpdate**：更新界面组件
- **dataModelUpdate**：更新数据模型
- **deleteSurface**：删除界面

### 核心能力

| 能力 | 描述 |
|------|------|
| 可视化面板 | 无边框、可调整大小的面板，锚定在菜单栏附近 |
| 自定义 URL Scheme | `openclaw-canvas://<session>/<path>` |
| 自动重载 | 本地 Canvas 文件更改时自动重新加载 |
| JavaScript 执行 | Agent 可以在 Canvas 中执行任意 JS |
| 快照捕获 | 捕获 Canvas 当前状态的图像 |

### 存储位置

```
~/Library/Application Support/OpenClaw/canvas/<session>/...
```

### 使用场景

- **数据可视化**：动态图表、仪表板
- **交互式工具**：待办事项、笔记应用
- **AI-Native CRM**：客户关系管理界面
- **实时监控面板**：系统状态、日志查看

### 代码示例

#### CLI 操作

```bash
# 显示 Canvas 面板
openclaw nodes canvas present --node <id>

# 导航到路径或 URL
openclaw nodes canvas navigate --node <id> --url "/"

# 执行 JavaScript
openclaw nodes canvas eval --node <id> --js "document.title"

# 捕获快照
openclaw nodes canvas snapshot --node <id>
```

#### A2UI 推送示例

```bash
# 创建 A2UI v0.8 消息文件
cat > /tmp/a2ui-v0.8.jsonl <<'EOF'
{"surfaceUpdate":{"surfaceId":"main","components":[
  {"id":"root","component":{"Column":{"children":{"explicitList":["title","content"]}}}},
  {"id":"title","component":{"Text":{"text":{"literalString":"Canvas (A2UI v0.8)"},"usageHint":"h1"}}},
  {"id":"content","component":{"Text":{"text":{"literalString":"如果能看到这个，A2UI 推送正常工作。"},"usageHint":"body"}}}
]}}
{"beginRendering":{"surfaceId":"main","root":"root"}}
EOF

# 推送到 Canvas
openclaw nodes canvas a2ui push --jsonl /tmp/a2ui-v0.8.jsonl --node <id>
```

#### 快速测试

```bash
openclaw nodes canvas a2ui push --node <id> --text "Hello from A2UI"
```

#### 从 Canvas 触发 Agent

```javascript
// 在 Canvas 的 JS 中触发新的 Agent 运行
window.location.href = "openclaw://agent?message=Review%20this%20design";
```

---

## 3. Memory 记忆系统

### 功能概述

OpenClaw 的 Memory 系统是一个 **基于文件的 RAG（检索增强生成）系统**，采用 Markdown 文件作为数据源，而非传统向量数据库。

### 架构设计

```
┌─────────────────────────────────────────────────────────────┐
│                      Memory System                          │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │  Markdown   │  │   SQLite    │  │  Embedding Provider │  │
│  │   Storage   │→ │   Index     │← │  (Local/OpenAI/     │  │
│  │             │  │             │  │   Gemini)           │  │
│  └─────────────┘  └─────────────┘  └─────────────────────┘  │
│         ↓                ↓                     ↓             │
│  ┌───────────────────────────────────────────────────────┐  │
│  │              Hybrid Search (BM25 + Vector)            │  │
│  └───────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### 三层记忆类型

| 类型 | 位置 | 用途 |
|------|------|------|
| **临时记忆** | `memory/YYYY-MM-DD.md` | 每日日志，会话启动时加载今天和昨天的 |
| **持久记忆** | `MEMORY.md` | 精选的长期知识，仅在私密会话中加载 |
| **会话记忆** | `sessions/YYYY-MM-DD-<slug>.md` | 过去对话的转录，可搜索 |

### 核心特性

#### 1. 文件优先哲学

- **Markdown 是数据源**：不是向量数据库
- **人类可读**：可以用任何文本编辑器查看和编辑
- **版本控制友好**：可以提交到 Git
- **无供应商锁定**：标准文件格式

#### 2. 混合搜索（Hybrid Search）

```typescript
// 默认权重：70% 向量 + 30% BM25
const score = 0.7 * vectorScore + 0.3 * textScore;
```

- **向量搜索**：语义匹配（"网关主机" ≈ "运行网关的机器"）
- **BM25 搜索**：精确匹配（错误代码、函数名、ID）

#### 3. Embedding 提供商自动选择

优先级：Local → OpenAI → Gemini

```typescript
// 自动选择链
if (canAutoSelectLocal(options)) {
  return createProvider("local");  // ~600MB 模型，离线
}
return createProvider("openai");   // text-embedding-3-small
return createProvider("gemini");   // gemini-embedding-001
```

#### 4. 自动记忆刷新

在上下文压缩前自动保存重要信息：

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

### 代码示例

#### 记忆文件结构

```markdown
# MEMORY.md - 长期记忆

## 项目约定
- 使用 TypeScript 编写所有新代码
- API 响应格式统一使用 { success, data, error }

## 重要决策
- 2026-01-15: 决定使用 SQLite 而非 PostgreSQL
- 2026-02-01: 认证系统采用 JWT + Refresh Token

## 待办事项
- [ ] 完成用户设置页面
- [ ] 添加导出功能
```

```markdown
# memory/2026-02-19.md - 每日日志

## 今天完成的工作
- 研究了 OpenClaw 的 Browser Control 功能
- 实现了自动登录脚本
- 配置了 Canvas 面板

## 遇到的问题
- Playwright 未安装导致某些功能受限
- 解决：npm install -g playwright && npx playwright install chromium
```

#### 搜索记忆

```bash
# 使用 memory_search 工具
# 查询："我们什么时候决定使用 TypeScript？"
# 返回：相关片段 + 文件路径 + 行号
```

### 性能指标

| 指标 | 数值 |
|------|------|
| 本地嵌入速度 | ~50 tokens/sec (M1 Mac) |
| OpenAI 嵌入速度 | ~1000 tokens/sec (批处理) |
| 搜索延迟 | <100ms (10K 片段) |
| 索引大小 | ~5KB per 1K tokens |

---

## 4. 其他核心功能

### Nodes 节点管理

控制配对的设备（手机、平板等）：

```bash
# 列出配对节点
openclaw nodes status

# 发送通知
openclaw nodes notify --node <id> --title "提醒" --body "会议即将开始"

# 拍照
openclaw nodes camera-snap --node <id> --facing back

# 录屏
openclaw nodes screen-record --node <id> --duration 30

# 获取位置
openclaw nodes location-get --node <id>
```

### Cron 定时任务

```bash
# 创建定时任务
openclaw cron add "0 9 * * *" --command "openclaw nodes notify --title '早安'"

# 列出任务
openclaw cron list

# 删除任务
openclaw cron remove <job-id>
```

### Sessions 会话管理

```bash
# 列出会话
openclaw sessions list

# 查看会话详情
openclaw sessions show <session-id>

# 恢复会话
openclaw sessions resume <session-id>
```

### Discord/Slack 集成

```json
{
  "channels": {
    "discord": {
      "enabled": true,
      "guildId": "your-guild-id",
      "token": "your-bot-token"
    },
    "slack": {
      "enabled": true,
      "token": "xoxb-your-token"
    }
  }
}
```

### Subagents 子代理

用于复杂任务的并行处理：

```bash
# 列出子代理
openclaw subagents list

# 向子代理发送指令
openclaw subagents steer <id> --message "继续处理下一个文件"

# 终止子代理
openclaw subagents kill <id>
```

---

## 5. 最佳实践

### Browser Control

1. **选择正确的配置模式**：
   - 自动化任务 → OpenClaw 模式
   - 使用现有登录状态 → Chrome Extension 模式
   - 云部署 → Remote CDP 模式

2. **使用精确的等待条件**：避免固定延迟

```bash
# 推荐
openclaw browser wait "#main" --load networkidle

# 不推荐
sleep 5
```

3. **复用浏览器会话**：避免频繁启动/停止

### Canvas

1. **渐进增强**：A2UI 是增强，不是必需品
2. **使用本地 Canvas 路径**：比外部 URL 更安全
3. **利用快照调试**：`canvas snapshot` 捕获当前状态

### Memory

1. **每日日志写重要的事**：不是所有对话都需要记录
2. **定期更新 MEMORY.md**：从每日日志提炼长期知识
3. **使用本地 Embedding 节省成本**：离线且免费
4. **利用批处理 API**：50% 成本节省

### 安全

1. **不要在公网暴露 Gateway**：默认绑定 0.0.0.0 不安全
2. **使用环境变量存储敏感信息**：不要硬编码
3. **定期更新 OpenClaw**：安全修复经常发布

---

## 6. 参考资源

### 官方文档
- [OpenClaw 官网](https://openclaw.ai/)
- [官方文档](https://docs.openclaw.ai/)
- [GitHub 仓库](https://github.com/openclaw/openclaw) - 68K+ Stars

### 详细指南
- [Browser 自动化指南](https://help.apiyi.com/en/openclaw-browser-automation-guide-en.html)
- [Memory 系统深度解析](https://snowan.gitbook.io/study-notes/ai-blogs/openclaw-memory-system-deep-dive)
- [Canvas 文档](https://docs.openclaw.ai/platforms/mac/canvas)

### 社区
- [Reddit r/LocalLLaMA](https://www.reddit.com/r/LocalLLaMA/)
- [Reddit r/MachineLearningAndAI](https://www.reddit.com/r/MachineLearningAndAI/)

### 相关工具
- [Browserless](https://browserless.io/) - 云端无头浏览器服务
- [sqlite-vec](https://github.com/asg017/sqlite-vec) - SQLite 向量扩展
- [node-llama-cpp](https://github.com/withcatai/node-llama-cpp) - 本地 LLM 推理

---

## 附录：功能对比表

| 功能 | OpenClaw | 传统 RAG | Playwright/Puppeteer |
|------|----------|----------|---------------------|
| 数据源 | Markdown 文件 | 向量数据库 | N/A |
| 搜索方式 | 混合 (BM25+Vector) | 仅向量 | N/A |
| 浏览器控制 | CDP + AI Snapshot | N/A | CDP |
| 离线能力 | ✅ 支持 | ❌ 通常需要云 API | ✅ |
| 人类可读 | ✅ Markdown | ❌ 二进制 | N/A |
| 成本优化 | ✅ 批处理 + 缓存 | ❌ 有限 | N/A |
| 动态 UI | ✅ A2UI | ❌ | ❌ |

---

*报告生成时间：2026-02-19 17:53*
