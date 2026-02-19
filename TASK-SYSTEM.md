# 任务分片 + 检查机制

## 概述

这套机制允许长任务被拆分成小步骤，并在每个步骤前检查是否有取消信号，实现可中断的任务执行。

---

## 文件结构

```
~/.openclaw/workspace/
├── task-utils.js      # 核心工具函数
├── task-example.js    # 使用示例
└── task-progress.json # 任务进���跟踪
```

---

## 核心功能

### 1. 任务执行（带检查点）

```javascript
const { executeTaskWithCheckpoints } = require('./task-utils.js');

// 定义任务步骤
const steps = [
  async () => { /* 步骤 1 */ },
  async () => { /* 步骤 2 */ },
  async () => { /* 步骤 3 */ }
];

// 执行
const result = await executeTaskWithCheckpoints(steps);
```

### 2. 取消任务

```javascript
const { cancelTask } = require('./task-utils.js');

// 用户发"取消"时
cancelTask();
```

### 3. 检查取消状态

```javascript
const { isTaskCancelled } = require('./task-utils.js');

if (isTaskCancelled()) {
  // 停止任务
}
```

---

## 使用流程

### Step 1: 定义任务步骤

```javascript
const steps = [
  async () => {
    // 步骤 1: 搜索资料
    return await searchTopic('topic 1');
  },
  async () => {
    // 步骤 2: 整理数据
    return await organizeData();
  },
  async () => {
    // 步骤 3: 生成报告
    return await generateReport();
  }
];
```

### Step 2: 执行任务

```javascript
const result = await executeTaskWithCheckpoints(
  steps,
  // 进度回调
  async (current, total) => {
    updateTaskProgress({
      subtask: `${current}/${total}`,
      lastUpdate: new Date().toISOString()
    });
  },
  // 步骤完成回调
  async (step, result) => {
    console.log(`Step ${step} completed`);
  }
);
```

### Step 3: 处理取消

**用户端：**
```javascript
// 用户发"取消"消息
cancelTask();
```

**任务端：**
```javascript
// 每个步骤前自动检查
if (isTaskCancelled()) {
  // 停止并返回结果
  return { cancelled: true };
}
```

---

## task-progress.json 结构

```json
{
  "currentTask": "任务名称",
  "subtask": "2/5",
  "status": "executing",
  "lastUpdate": "2026-02-19T17:30:00+08:00",
  "cancelled": false,
  "progress": "40%",
  "completedSteps": [
    { "step": 1, "result": "...", "timestamp": "..." }
  ]
}
```

---

## 集成到 OpenClaw

### 在 Agent 中使用

```javascript
// 接收到任务
if (task === "长任务") {
  const { executeTaskWithCheckpoints } = require('./task-utils.js');
  
  const steps = [
    () => searchStep1(),
    () => searchStep2(),
    () => searchStep3()
  ];
  
  const result = await executeTaskWithCheckpoints(steps);
  
  if (result.cancelled) {
    return "任务已取消";
  } else {
    return "任务完成: " + result.completed.length + " 步骤";
  }
}

// 接收到取消
if (message === "取消") {
  const { cancelTask } = require('./task-utils.js');
  cancelTask();
  return "已发送取消信号";
}
```

---

## 最佳实践

1. **步骤粒度**
   - 每个步骤 ≤ 2 分钟
   - 可中断点明确

2. **进度更新**
   - 每步完成后更新 task-progress.json
   - 提供清晰的进度反馈

3. **错误处理**
   - 单步失败不中断整个任务
   - 记录失败步骤，可恢复

4. **取消响应**
   - 最多延迟 = 一个步骤的时间
   - 取消后清理资源

---

## 测试

```bash
cd ~/.openclaw/workspace
node task-example.js
```

**在另一个终端：**
```bash
# 取消任务
echo '{"cancelled": true}' > task-progress.json
```

---

## 下一步

1. ✅ 核心工具已创建（task-utils.js）
2. ✅ 示例代码已创建（task-example.js）
3. ⏳ 集成到实际任务（需要你批准）

**你希望：**
1. 测试这个机制
2. 集成到实际任务
3. 其他
