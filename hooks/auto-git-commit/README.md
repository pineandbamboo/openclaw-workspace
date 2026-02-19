# 自动 Git 提交 Hook 使用指南

## 概述

这个 Hook 会自动监控 workspace 目录的文件变化，并在适当的时候自动提交到 Git。

---

## 功能特性

### ✅ 自动监控

- 监听文件变化事件
- 只处理 `.md`、`.js`、`.json` 文件
- 忽略 `node_modules`、`.git`、`task-progress.json`

### ✅ 防抖机制

- 10 秒内的多次更改只提交一次
- 避免频繁提交

### ✅ 智能提交

- 自动生成提交信息（包含文件名和时间戳）
- 不会提交空更改
- 不会提交超过 100 个文件的批量更改

---

## 安装

Hook 已经创建在：
```
~/.openclaw/workspace/hooks/auto-git-commit/
├── HOOK.md       # Hook 元数据
└── handler.ts    # 处理代码
```

**无需额外安装**，OpenClaw 会自动加载。

---

## 配置

### 修改防抖时间

编辑 `handler.ts`���

```typescript
const DEBOUNCE_MS = 10000; // 改为 5000 (5秒) 或 30000 (30秒)
```

### 添加更多监听文件类型

```typescript
const WATCH_EXTENSIONS = [".md", ".js", ".json", ".ts", ".py"];
```

### 忽略更多文件

```typescript
const IGNORE_PATTERNS = ["node_modules", ".git", "task-progress.json", "*.log"];
```

### 启用自动推送

取消注释以下代码：

```typescript
// 可选：推送到远程
try {
  execSync("git push", { cwd: workspaceDir });
  console.log("[auto-git-commit] ✅ Pushed to remote");
} catch (pushError) {
  console.log("[auto-git-commit] ⚠️ Push failed");
}
```

---

## 使用场景

### 适合

- ✅ 自动保存工作进度
- ✅ 记录每日日志
- ✅ 版本控制自动化

### 不适合

- ❌ 需要精细控制提交信息的场景
- ❌ 频繁更改大量文件
- ❌ 需要 Code Review 的工作流

---

## 示例输出

**成功提交：**
```
[auto-git-commit] ✅ Committed: auto: 更新 memory/2026-02-19.md (2026-02-19T19:30:00+08:00)
```

**无更改：**
```
[auto-git-commit] No changes to commit
```

**更改过多：**
```
[auto-git-commit] Too many changes (150), skipping auto-commit
```

---

## 测试

**手动测试：**

```bash
# 修改一个 .md 文件
echo "# Test" >> test.md

# 等待 10 秒
sleep 10

# 检查 Git 日志
git log -1 --oneline
```

**预期输出：**
```
abc1234 auto: 更新 test.md (2026-02-19T19:30:00+08:00)
```

---

## 注意事项

1. **不会推送到远程**
   - 默认只提交到本地仓库
   - 需要手动推送或启用自动推送

2. **不会处理冲突**
   - 如果有冲突，需要手动解决

3. **不会提交敏感信息**
   - 已忽略 `task-progress.json`（包含临时数据）
   - 建议添加 `.env` 到 `.gitignore`

4. **提交频率**
   - 10 秒防抖，避免频繁提交
   - 可根据需要调整

---

## 与其他 Hook 的协作

可以与其他 Hook 同时使用：

- **message-sync** - 消息同步
- **auto-git-commit** - 自动提交
- **task-logger** - 任务日志

---

## 故障排查

### Hook 没有触发

**检查：**
1. OpenClaw Gateway 是否运行
2. 文件是否在 workspace 目录
3. 文件扩展名是否正确

### 提交失败

**可能原因：**
1. Git 未初始化
2. 没有权限
3. 合并冲突

**解决：**
```bash
# 检查 Git 状态
git status

# 手动提交测试
git add .
git commit -m "test"
```

---

## 进阶用法

### 条件提交

只在特定条件下提交：

```typescript
function shouldCommit(filename: string): boolean {
  // 只在工作时间提交
  const hour = new Date().getHours();
  if (hour < 9 || hour > 18) return false;

  // 只提交重要文件
  const importantFiles = ["MEMORY.md", "task-dispatcher.js"];
  return importantFiles.some(f => filename.includes(f));
}
```

### 批量提交

每天定时批量提交：

```typescript
// 在 Cron 任务中调用
if (hour === 18 && minute === 0) {
  execSync("git add . && git commit -m 'daily: 每日总结'");
}
```

---

## 更新日志

- **2026-02-19** - v1.0 初始版本
  - 基础自动提交功能
  - 防抖机制
  - 智能过滤

---

*创建时间：2026-02-19 19:30*
