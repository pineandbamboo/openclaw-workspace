# OpenClaw 非阻塞任务派发解决方案报告

## 执行摘要

OpenClaw 原生支持非阻塞任务派发，主要通过 **sub-agent（子代理）机制** 实现。主代理可以派发后台任务并立即继续处理用户交互，子代理完成后自动将结果推送回主会话。

---

## 1. 当前 OpenClaw Sub-Agent 能力

### 1.1 核心架构

OpenClaw 采用 **Lane Queue（通道队列）** 系统：

- **默认串行执行**：单个会话内的任务按顺序执行，防止竞态条件
- **独立通道隔离**：sub-agent 使用独立的 `subagent` 通道
- **并行能力**：最多支持 8 个并发 sub-agent（可配置）

### 1.2 Sub-Agent 会话模型

| 层级 | 会话键格式 | 角色 | 能否派发子任务 |
|------|-----------|------|---------------|
| 0 | `agent:<id>:main` | 主代理 | 始终可以 |
| 1 | `agent:<id>:subagent:<uuid>` | 子代理 | 仅当 `maxSpawnDepth >= 2` |
| 2 | `agent:<id>:subagent:<uuid>:subagent:<uuid>` | 子子代理（叶子工作器） | 永远不能 |

### 1.3 关键特性

- **非阻塞派发**：`sessions_spawn` 立即返回，主会话不会被阻塞
- **自动结果回调**：子代理完成后自动向主会话发送完成通知
- **级联停止**：停止主会话会自动停止所有相关子代理
- **工具隔离**：子代理默认无法访问会话管理工具
- **嵌套支持**：支持最多 5 层嵌套（推荐 2 层）

---

## 2. 如何实现非阻塞派发

### 2.1 方法一：使用 `/subagents` 斜杠命令

最简单的非阻塞派发方式：

```
/subagents spawn main "分析这个代码库的架构并生成文档"
```

特点：
- 命令立即返回 run id
- 子代理在后台运行
- 完成后自动发送结果到当前聊天

### 2.2 方法二：使用 `sessions_spawn` 工具

主代理通过工具调用派发：

```json
{
  "tool": "sessions_spawn",
  "params": {
    "task": "执行长时间运行的研究任务",
    "label": "研究任务",
    "model": "anthropic/claude-sonnet-4-5",
    "thinking": "medium",
    "runTimeoutSeconds": 600
  }
}
```

返回结果：
```json
{
  "status": "accepted",
  "runId": "run-abc123",
  "childSessionKey": "agent:main:subagent:uuid-xxx"
}
```

### 2.3 方法三：Agent Teams（RFC-0001，即将推出）

OpenClaw 正在开发更强大的多代理协作系统：

- **共享任务列表**：多个代理协作处理依赖任务
- **点对点通信**：代理之间直接通信
- **并行协调**：多领域专家同时工作

---

## 3. 具体实现代码示例

### 3.1 基础配置

```json5
// ~/.openclaw/openclaw.json
{
  agents: {
    defaults: {
      subagents: {
        // 最大嵌套深度（1-5，推荐2）
        maxSpawnDepth: 2,
        
        // 每个代理会话的最大活跃子代理数（1-20）
        maxChildrenPerAgent: 5,
        
        // 全局并发上限（默认8）
        maxConcurrent: 8,
        
        // 子代理默认模型（节省成本）
        model: "anthropic/claude-sonnet-4-5",
        
        // 子代理默认思考级别
        thinking: "low",
        
        // 自动归档时间（分钟）
        archiveAfterMinutes: 60
      }
    },
    
    // 针对特定代理的覆盖配置
    list: [
      {
        id: "main",
        subagents: {
          maxChildrenPerAgent: 8,
          model: "anthropic/claude-opus-4-5"
        }
      }
    ]
  }
}
```

### 3.2 子代理工具策略配置

```json5
// 控制子代理可用的工具
{
  tools: {
    subagents: {
      tools: {
        // 拒绝列表（优先级更高）
        deny: ["gateway", "cron", "message"],
        
        // 允许列表（设置后变为白名单模式）
        // allow: ["read", "write", "edit", "exec", "web_search", "web_fetch"]
      }
    }
  }
}
```

### 3.3 在 SOUL.md 中定义派发策略

```markdown
# Sub-Agent 使用指南

## 何时派发子代理

派发子代理适用于：
- 长时间运行的研究任务
- 可并行化的独立工作
- 需要隔离执行的代码生成
- 不阻塞主会话的后台处理

## 派发模板

对于研究任务：
/subagents spawn main "研究 [主题] 并生成报告，保存到 workspace/reports/"

对于代码任务：
/subagents spawn main "实现 [功能]，创建必要的文件和测试"

## 注意事项

- 子代理完成后会自动汇报结果
- 使用 `/subagents list` 查看运行状态
- 使用 `/subagents kill <id>` 停止特定任务
- 不要派发需要频繁交互的任务
```

### 3.4 编排器模式示例

启用 2 层嵌套后，可以实现编排器模式：

```
主代理
  └── 编排器子代理
        ├── 工作器 A（代码审查）
        ├── 工作器 B（安全分析）
        └── 工作器 C（性能测试）
```

配置：
```json5
{
  agents: {
    defaults: {
      subagents: {
        maxSpawnDepth: 2,
        maxChildrenPerAgent: 5,
        maxConcurrent: 8
      }
    }
  }
}
```

---

## 4. 最佳实践建议

### 4.1 成本优化

1. **为子代理使用更便宜的模型**
   ```json5
   subagents: {
     model: "anthropic/claude-sonnet-4-5"  // 而非 opus
   }
   ```

2. **限制并发数**：避免同时启动过多子代理消耗 token
   ```json5
   maxConcurrent: 4  // 而非默认的 8
   ```

3. **设置超时**：防止失控任务无限运行
   ```json5
   runTimeoutSeconds: 300  // 5分钟超时
   ```

### 4.2 可靠性建议

1. **子代理任务是原子性的**
   - 每个子代理应完成一个明确的、独立的任务
   - 避免需要跨子代理协调的复杂工作流

2. **结果持久化**
   - 子代理应将重要结果写入文件
   - 不要依赖会话内存传递结果

3. **错误处理**
   - 监控子代理的完成状态
   - 设置重试逻辑处理失败任务

### 4.3 安全建议

1. **工具隔离**
   ```json5
   tools: {
     subagents: {
       tools: {
         deny: ["message", "gateway", "cron"]
       }
     }
   }
   ```

2. **认证隔离**
   - 子代理继承主代理的认证配置
   - 敏感操作应在主会话中执行

3. **沙箱执行**
   - 考虑为子代理配置独立的沙箱环境
   - 限制文件系统访问范围

### 4.4 调试技巧

```bash
# 查看当前会话的子代理
/subagents list

# 查看特定子代理的日志
/subagents log <run-id> 50

# 查看子代理详情
/subagents info <run-id>

# 向子代理发送指导消息
/subagents steer <run-id> "请专注于核心功能"

# 停止失控的子代理
/subagents kill <run-id>
```

### 4.5 使用场景示例

| 场景 | 推荐配置 | 命令示例 |
|------|---------|---------|
| 后台研究 | model: sonnet, thinking: low | `/subagents spawn main "研究 React 19 新特性"` |
| 并行代码审查 | maxConcurrent: 3 | 同时派发多个代码审查子代理 |
| 长时间数据处理 | runTimeoutSeconds: 3600 | `/subagents spawn main "处理日志文件" --model sonnet` |
| 隔离测试运行 | cleanup: delete | 自动清理完成的子代理会话 |

---

## 5. 限制与注意事项

### 5.1 当前限制

1. **通知是尽力而为的**：如果 Gateway 重启，待发送的通知可能丢失
2. **共享 Gateway 资源**：所有子代理共享同一 Gateway 进程
3. **上下文隔离**：子代理只能访问 `AGENTS.md` 和 `TOOLS.md`
4. **最大嵌套 5 层**：实际推荐不超过 2 层

### 5.2 未来改进（RFC-0001）

OpenClaw 团队正在开发 Agent Teams 功能，将提供：

- 共享任务列表与依赖管理
- 代理间点对点通信
- 更灵活的协调模式
- 与 Claude Code Agent Teams 功能对等

---

## 6. 总结

OpenClaw 的 sub-agent 机制已经完全支持非阻塞任务派发：

| 特性 | 状态 | 说明 |
|------|------|------|
| 非阻塞派发 | ✅ 支持 | `sessions_spawn` 立即返回 |
| 自动回调 | ✅ 支持 | 完成后自动通知主会话 |
| 并行执行 | ✅ 支持 | 最多 8 个并发子代理 |
| 嵌套编排 | ✅ 支持 | 最多 5 层，推荐 2 层 |
| 工具隔离 | ✅ 支持 | 可配置工具白名单/黑名单 |
| Agent Teams | 🚧 开发中 | RFC-0001，更强大的多代理协作 |

**推荐方案**：使用 `sessions_spawn` 工具或 `/subagents spawn` 命令派发后台任务，配置 `maxSpawnDepth: 2` 支持编排器模式，并为子代理指定更经济的模型以优化成本。

---

*报告生成时间：2026-02-19*
*基于 OpenClaw 官方文档及社区资源*
