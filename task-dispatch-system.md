# 任务派发机制设计

> 设计日期: 2026-02-19
> 基于现有 task-utils.js 和 OpenClaw subagent 机制扩展

## 1. 架构概述

### 1.1 设计目标

设计一个完整的任务派发系统，支持：
- **队列管理**：FIFO 队列 + 优先级插队
- **并发控制**：最大并发数限制，可配置串行/并行模式
- **状态管理**：pending / running / completed / failed / cancelled
- **中断机制**：优雅取消正在运行的任务
- **任务依赖**：Task B 依赖 Task A 的结果

### 1.2 系统架构图

```
┌─────────────────────────────────────────────────────────────────────┐
│                        Task Dispatch System                          │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌─────────────┐    ┌─────────────────────────────────────────────┐ │
│  │   Client    │───▶│              Task Dispatcher                │ │
│  │  (enqueue)  │    │  ┌───────────────────────────────────────┐  │ │
│  └─────────────┘    │  │          Priority Queue               │  │ │
│                     │  │  ┌─────┬─────┬─────┬─────┬─────┐      │  │ │
│  ┌─────────────┐    │  │  │ P0  │ P1  │ P2  │ P3  │ P4  │      │  │ │
│  │   Cancel    │───▶│  │  │high │norm │low  │idle │dep  │      │  │ │
│  │  (signal)   │    │  │  └─────┴─────┴─────┴─────┴─────┘      │  │ │
│  └─────────────┘    │  └───────────────────────────────────────┘  │ │
│                     │                      │                       │ │
│                     │                      ▼ dequeue               │ │
│                     │  ┌───────────────────────────────────────┐  │ │
│                     │  │         Concurrency Controller        │  │ │
│                     │  │   maxConcurrent: 4 (configurable)     │  │ │
│                     │  │   ┌───┐ ┌───┐ ┌───┐ ┌───┐            │  │ │
│                     │  │   │ W │ │ W │ │ W │ │ W │  Workers   │  │ │
│                     │  │   └───┘ └───┘ └───┘ └───┘            │  │ │
│                     │  └───────────────────────────────────────┘  │ │
│                     └─────────────────────────────────────────────┘ │
│                                      │                               │
│                                      ▼                               │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │                    Task Executor                             │   │
│  │  ┌─────────────────────────────────────────────────────┐    │   │
│  │  │  executeTaskWithCheckpoints (from task-utils.js)    │    │   │
│  │  │  + isTaskCancelled() checks at each step            │    │   │
│  │  └─────────────────────────────────────────────────────┘    │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                                      │                               │
│                                      ▼                               │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │                    State Manager                             │   │
│  │  File: task-queue-state.json                                │   │
│  │  - taskRegistry: Map<taskId, TaskState>                     │   │
│  │  - dependencyGraph: Map<taskId, Set<depId>>                 │   │
│  │  - completedResults: Map<taskId, any>                       │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

### 1.3 核心组件

| 组件 | 职责 | 对应文件 |
|------|------|----------|
| TaskDispatcher | 接收任务、管理队列、派发给执行器 | task-dispatcher.js |
| PriorityQueue | 按优先级排序的任务队列 | task-dispatcher.js |
| ConcurrencyController | 控制并发执行数 | task-dispatcher.js |
| TaskExecutor | 执行任务（复用 task-utils.js） | task-utils.js |
| StateManager | 持久化任务状态和依赖关系 | task-queue-state.json |

---

## 2. 数据结构

### 2.1 任务定义（Task）

```typescript
interface Task {
  // 基础信息
  id: string;                    // 唯一标识，UUID v4
  name: string;                  // 任务名称
  description?: string;          // 任务描述

  // 执行配置
  type: 'parallel' | 'serial';   // 并行/串行模式
  priority: Priority;            // 优先级
  steps: TaskStep[];             // 任务步骤

  // 依赖管理
  dependencies?: string[];       // 依赖的任务 ID 列表
  dependsOnResults?: boolean;    // 是否需要依赖任务的执行结果

  // 执行控制
  timeout?: number;              // 超时时间（毫秒）
  retryCount?: number;           // 重试次数
  retryDelay?: number;           // 重试延迟（毫秒）

  // 元数据
  createdAt: string;             // 创建时间（ISO 8601）
  createdBy?: string;            // 创建者
  tags?: string[];               // 标签
  metadata?: Record<string, any>;// 自定义元数据
}

interface TaskStep {
  id: string;                    // 步骤 ID
  name: string;                  // 步骤名称
  execute: () => Promise<any>;   // 执行函数
  timeout?: number;              // 步骤超时
  skipIfCancelled?: boolean;     // 取消时是否跳过
}
```

### 2.2 优先级（Priority）

```typescript
enum Priority {
  P0_CRITICAL = 0,   // 紧急任务：立即执行，可打断当前任务
  P1_HIGH = 1,       // 高优先级：插队到队列最前
  P2_NORMAL = 2,     // 普通优先级：默认（FIFO）
  P3_LOW = 3,        // 低优先级：在普通任务之后
  P4_IDLE = 4,       // 空闲时执行：系统空闲时才处理
  P5_DEPENDENT = 5,  // 依赖任务：等待依赖完成后自动升级为 P2
}
```

### 2.3 任务状态（TaskState）

```typescript
interface TaskState {
  taskId: string;
  status: TaskStatus;

  // 进度追踪
  currentStep: number;
  totalSteps: number;
  progress: number;              // 0-100

  // 时间记录
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
  duration?: number;             // 毫秒

  // 结果
  result?: any;
  error?: TaskError;

  // 依赖状态
  dependenciesMet: boolean;
  waitingFor?: string[];         // 等待中的依赖 ID
}

enum TaskStatus {
  PENDING = 'pending',           // 等待执行
  QUEUED = 'queued',             // 已入队
  WAITING_DEPS = 'waiting_deps', // 等待依赖
  RUNNING = 'running',           // 执行中
  PAUSED = 'paused',             // 已暂停
  COMPLETED = 'completed',       // 已完成
  FAILED = 'failed',             // 失败
  CANCELLED = 'cancelled',       // 已取消
  RETRYING = 'retrying',         // 重试中
}

interface TaskError {
  step: number;
  message: string;
  code?: string;
  stack?: string;
  timestamp: string;
}
```

### 2.4 队列状态（QueueState）

```typescript
interface QueueState {
  // 版本控制（用于乐观锁）
  version: number;
  updatedAt: string;

  // 任务注册表
  taskRegistry: Record<string, TaskState>;

  // 依赖图
  dependencyGraph: Record<string, string[]>;

  // 已完成任务的结果缓存
  completedResults: Record<string, any>;

  // 运行时统计
  stats: {
    totalEnqueued: number;
    totalCompleted: number;
    totalFailed: number;
    totalCancelled: number;
    avgExecutionTime: number;
  };

  // 并发控制
  concurrency: {
    maxConcurrent: number;
    currentRunning: number;
    runningTasks: string[];      // 正在执行的任务 ID
  };

  // 取消信号
  cancelSignals: Record<string, boolean>;
}
```

### 2.5 JSON Schema 示例

```json
{
  "version": 1,
  "updatedAt": "2026-02-19T18:00:00+08:00",

  "taskRegistry": {
    "task-001": {
      "taskId": "task-001",
      "status": "completed",
      "currentStep": 3,
      "totalSteps": 3,
      "progress": 100,
      "createdAt": "2026-02-19T17:30:00+08:00",
      "startedAt": "2026-02-19T17:31:00+08:00",
      "completedAt": "2026-02-19T17:35:00+08:00",
      "duration": 240000,
      "dependenciesMet": true
    },
    "task-002": {
      "taskId": "task-002",
      "status": "waiting_deps",
      "currentStep": 0,
      "totalSteps": 5,
      "progress": 0,
      "createdAt": "2026-02-19T17:32:00+08:00",
      "dependenciesMet": false,
      "waitingFor": ["task-001"]
    }
  },

  "dependencyGraph": {
    "task-002": ["task-001"]
  },

  "completedResults": {
    "task-001": {
      "data": "...",
      "files": ["report.md"]
    }
  },

  "stats": {
    "totalEnqueued": 15,
    "totalCompleted": 10,
    "totalFailed": 2,
    "totalCancelled": 3,
    "avgExecutionTime": 180000
  },

  "concurrency": {
    "maxConcurrent": 4,
    "currentRunning": 2,
    "runningTasks": ["task-003", "task-004"]
  },

  "cancelSignals": {
    "task-005": true
  }
}
```

---

## 3. 核心功能

### 3.1 任务入队（enqueue）

```typescript
/**
 * 将任务加入队列
 * @param task 任务定义
 * @returns 任务 ID
 */
function enqueue(task: Omit<Task, 'id' | 'createdAt'>): string {
  // 1. 生成任务 ID
  const taskId = generateUUID();

  // 2. 创建任务记录
  const fullTask: Task = {
    ...task,
    id: taskId,
    createdAt: new Date().toISOString(),
  };

  // 3. 检查依赖
  const depsMet = checkDependencies(task.dependencies || []);

  // 4. 创建初始状态
  const state: TaskState = {
    taskId,
    status: depsMet ? TaskStatus.QUEUED : TaskStatus.WAITING_DEPS,
    currentStep: 0,
    totalSteps: task.steps.length,
    progress: 0,
    createdAt: fullTask.createdAt,
    dependenciesMet: depsMet,
    waitingFor: depsMet ? [] : task.dependencies,
  };

  // 5. 更新状态文件
  updateQueueState(draft => {
    draft.taskRegistry[taskId] = state;
    if (task.dependencies?.length) {
      draft.dependencyGraph[taskId] = task.dependencies;
    }
    draft.stats.totalEnqueued++;
  });

  // 6. 加入优先级队列
  priorityQueue.enqueue({
    taskId,
    priority: task.priority,
    enqueuedAt: Date.now(),
  });

  // 7. 触发调度
  schedule();

  return taskId;
}
```

### 3.2 任务出队（dequeue）

```typescript
/**
 * 从队列中取出下一个可执行的任务
 * @returns 任务 ID 或 null
 */
function dequeue(): string | null {
  // 1. 检查并发限制
  const state = readQueueState();
  if (state.concurrency.currentRunning >= state.concurrency.maxConcurrent) {
    return null;
  }

  // 2. 从优先级队列获取任务
  let taskEntry = null;
  while (!taskEntry && !priorityQueue.isEmpty()) {
    const entry = priorityQueue.dequeue();

    // 检查任务是否仍有效
    const taskState = state.taskRegistry[entry.taskId];
    if (taskState && taskState.status === TaskStatus.QUEUED) {
      // 检查依赖是否满足
      if (taskState.dependenciesMet) {
        taskEntry = entry;
      }
    }
  }

  if (!taskEntry) {
    return null;
  }

  // 3. 更新任务状态为 RUNNING
  updateQueueState(draft => {
    draft.taskRegistry[taskEntry.taskId].status = TaskStatus.RUNNING;
    draft.taskRegistry[taskEntry.taskId].startedAt = new Date().toISOString();
    draft.concurrency.currentRunning++;
    draft.concurrency.runningTasks.push(taskEntry.taskId);
  });

  return taskEntry.taskId;
}
```

### 3.3 任务取消（cancel）

```typescript
/**
 * 取消任务
 * @param taskId 任务 ID
 * @param reason 取消原因
 * @returns 是否成功
 */
function cancel(taskId: string, reason?: string): boolean {
  const state = readQueueState();
  const taskState = state.taskRegistry[taskId];

  if (!taskState) {
    return false;
  }

  switch (taskState.status) {
    case TaskStatus.PENDING:
    case TaskStatus.QUEUED:
    case TaskStatus.WAITING_DEPS:
      // 未开始：直接标记为取消
      updateQueueState(draft => {
        draft.taskRegistry[taskId].status = TaskStatus.CANCELLED;
        draft.taskRegistry[taskId].completedAt = new Date().toISOString();
        draft.stats.totalCancelled++;
      });
      return true;

    case TaskStatus.RUNNING:
      // 运行中：设置取消信号
      updateQueueState(draft => {
        draft.cancelSignals[taskId] = true;
        // 从 runningTasks 中移除会在任务检测到信号后处理
      });

      // 同时调用 task-utils.js 的取消机制
      cancelTask(); // 来自 task-utils.js
      return true;

    case TaskStatus.COMPLETED:
    case TaskStatus.FAILED:
    case TaskStatus.CANCELLED:
      // 已完成/失败/取消：无法取消
      return false;

    default:
      return false;
  }
}
```

### 3.4 任务暂停/恢复（pause/resume）

```typescript
/**
 * 暂停任务（仅对运行中的任务有效）
 */
function pause(taskId: string): boolean {
  const state = readQueueState();
  const taskState = state.taskRegistry[taskId];

  if (taskState?.status === TaskStatus.RUNNING) {
    // 设置暂停标志
    updateQueueState(draft => {
      draft.taskRegistry[taskId].status = TaskStatus.PAUSED;
    });

    // 设置取消信号让执行器暂停
    updateQueueState(draft => {
      draft.cancelSignals[taskId] = true;
    });

    return true;
  }

  return false;
}

/**
 * 恢复暂停的任务
 */
function resume(taskId: string): boolean {
  const state = readQueueState();
  const taskState = state.taskRegistry[taskId];

  if (taskState?.status === TaskStatus.PAUSED) {
    // 清除暂停标志
    updateQueueState(draft => {
      draft.taskRegistry[taskId].status = TaskStatus.QUEUED;
      delete draft.cancelSignals[taskId];
    });

    // 重新入队（保持原优先级）
    priorityQueue.enqueue({
      taskId,
      priority: Priority.P1_HIGH, // 恢复的任务提高优先级
      enqueuedAt: Date.now(),
      isResuming: true,
      resumeFromStep: taskState.currentStep,
    });

    schedule();
    return true;
  }

  return false;
}
```

### 3.5 依赖检查（checkDependencies）

```typescript
/**
 * 检查任务依赖是否满足
 * @param depIds 依赖的任务 ID 列表
 * @returns 依赖是否满足
 */
function checkDependencies(depIds: string[]): boolean {
  if (!depIds || depIds.length === 0) {
    return true;
  }

  const state = readQueueState();

  return depIds.every(depId => {
    const depState = state.taskRegistry[depId];
    return depState?.status === TaskStatus.COMPLETED;
  });
}

/**
 * 获取依赖任务的执行结果
 */
function getDependencyResults(depIds: string[]): Record<string, any> {
  const state = readQueueState();
  const results: Record<string, any> = {};

  for (const depId of depIds) {
    results[depId] = state.completedResults[depId];
  }

  return results;
}

/**
 * 当依赖任务完成时，更新依赖它的任务
 */
function onDependencyCompleted(completedTaskId: string): void {
  const state = readQueueState();

  // 查找所有依赖此任务的任务
  for (const [taskId, deps] of Object.entries(state.dependencyGraph)) {
    if (deps.includes(completedTaskId)) {
      // 检查是否所有依赖都满足
      const allDepsMet = deps.every(depId =>
        state.taskRegistry[depId]?.status === TaskStatus.COMPLETED
      );

      if (allDepsMet) {
        // 更新任务状态
        updateQueueState(draft => {
          draft.taskRegistry[taskId].dependenciesMet = true;
          draft.taskRegistry[taskId].waitingFor = [];

          // 如果还在等待依赖，改为 QUEUED
          if (draft.taskRegistry[taskId].status === TaskStatus.WAITING_DEPS) {
            draft.taskRegistry[taskId].status = TaskStatus.QUEUED;
          }
        });

        // 重新入队
        priorityQueue.enqueue({
          taskId,
          priority: Priority.P2_NORMAL,
          enqueuedAt: Date.now(),
        });

        schedule();
      }
    }
  }
}
```

---

## 4. 代码实现

### 4.1 task-dispatcher.js 完整实现

```javascript
// task-dispatcher.js
// 任务派发系统核心实现

const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const {
  executeTaskWithCheckpoints,
  cancelTask,
  clearCancelFlag
} = require('./task-utils.js');

const STATE_FILE = path.join(process.env.HOME, '.openclaw', 'workspace', 'task-queue-state.json');

// ============== 枚举定义 ==============

const Priority = {
  P0_CRITICAL: 0,
  P1_HIGH: 1,
  P2_NORMAL: 2,
  P3_LOW: 3,
  P4_IDLE: 4,
  P5_DEPENDENT: 5,
};

const TaskStatus = {
  PENDING: 'pending',
  QUEUED: 'queued',
  WAITING_DEPS: 'waiting_deps',
  RUNNING: 'running',
  PAUSED: 'paused',
  COMPLETED: 'completed',
  FAILED: 'failed',
  CANCELLED: 'cancelled',
  RETRYING: 'retrying',
};

// ============== 优先级队列实现 ==============

class PriorityQueue {
  constructor() {
    this.heap = [];
  }

  enqueue(item) {
    this.heap.push(item);
    this.bubbleUp(this.heap.length - 1);
  }

  dequeue() {
    if (this.isEmpty()) return null;

    const top = this.heap[0];
    const last = this.heap.pop();

    if (this.heap.length > 0) {
      this.heap[0] = last;
      this.bubbleDown(0);
    }

    return top;
  }

  isEmpty() {
    return this.heap.length === 0;
  }

  peek() {
    return this.heap[0] || null;
  }

  bubbleUp(index) {
    while (index > 0) {
      const parentIndex = Math.floor((index - 1) / 2);

      if (this.compare(index, parentIndex) < 0) {
        this.swap(index, parentIndex);
        index = parentIndex;
      } else {
        break;
      }
    }
  }

  bubbleDown(index) {
    const length = this.heap.length;

    while (true) {
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;
      let smallest = index;

      if (leftChild < length && this.compare(leftChild, smallest) < 0) {
        smallest = leftChild;
      }

      if (rightChild < length && this.compare(rightChild, smallest) < 0) {
        smallest = rightChild;
      }

      if (smallest !== index) {
        this.swap(index, smallest);
        index = smallest;
      } else {
        break;
      }
    }
  }

  compare(i, j) {
    const a = this.heap[i];
    const b = this.heap[j];

    // 首先比较优先级（数值越小优先级越高）
    if (a.priority !== b.priority) {
      return a.priority - b.priority;
    }

    // 优先级相同时，先入队的先执行（FIFO）
    return a.enqueuedAt - b.enqueuedAt;
  }

  swap(i, j) {
    [this.heap[i], this.heap[j]] = [this.heap[j], this.heap[i]];
  }

  // 移除指定任务
  remove(taskId) {
    const index = this.heap.findIndex(item => item.taskId === taskId);
    if (index === -1) return false;

    this.heap.splice(index, 1);

    // 重新堆化
    for (let i = Math.floor(this.heap.length / 2); i >= 0; i--) {
      this.bubbleDown(i);
    }

    return true;
  }
}

// ============== 状态管理 ==============

function getInitialState() {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    taskRegistry: {},
    dependencyGraph: {},
    completedResults: {},
    stats: {
      totalEnqueued: 0,
      totalCompleted: 0,
      totalFailed: 0,
      totalCancelled: 0,
      avgExecutionTime: 0,
    },
    concurrency: {
      maxConcurrent: 4,
      currentRunning: 0,
      runningTasks: [],
    },
    cancelSignals: {},
  };
}

function readQueueState() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const data = fs.readFileSync(STATE_FILE, 'utf8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('Failed to read queue state:', error);
  }

  return getInitialState();
}

function writeQueueState(state) {
  try {
    state.updatedAt = new Date().toISOString();
    state.version = (state.version || 0) + 1;

    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
    return true;
  } catch (error) {
    console.error('Failed to write queue state:', error);
    return false;
  }
}

function updateQueueState(updater) {
  const state = readQueueState();
  updater(state);
  writeQueueState(state);
  return state;
}

// ============== 任务存储 ==============

const taskStore = new Map(); // 存储完整的任务定义

function saveTask(task) {
  taskStore.set(task.id, task);
}

function getTask(taskId) {
  return taskStore.get(taskId);
}

// ============== 核心函数 ==============

/**
 * 入队任务
 */
function enqueue(taskDef) {
  const taskId = uuidv4();

  const task = {
    id: taskId,
    ...taskDef,
    createdAt: new Date().toISOString(),
  };

  saveTask(task);

  // 检查依赖
  const depsMet = checkDependencies(taskDef.dependencies || []);

  // 创建状态
  const state = {
    taskId,
    status: depsMet ? TaskStatus.QUEUED : TaskStatus.WAITING_DEPS,
    currentStep: 0,
    totalSteps: taskDef.steps?.length || 0,
    progress: 0,
    createdAt: task.createdAt,
    dependenciesMet: depsMet,
    waitingFor: depsMet ? [] : taskDef.dependencies || [],
  };

  updateQueueState(draft => {
    draft.taskRegistry[taskId] = state;
    if (taskDef.dependencies?.length) {
      draft.dependencyGraph[taskId] = taskDef.dependencies;
    }
    draft.stats.totalEnqueued++;
  });

  // 加入队列
  if (depsMet) {
    priorityQueue.enqueue({
      taskId,
      priority: taskDef.priority || Priority.P2_NORMAL,
      enqueuedAt: Date.now(),
    });
  }

  // 触发调度
  schedule();

  return taskId;
}

/**
 * 出队任务
 */
function dequeue() {
  const state = readQueueState();

  if (state.concurrency.currentRunning >= state.concurrency.maxConcurrent) {
    return null;
  }

  let taskEntry = null;

  while (!taskEntry && !priorityQueue.isEmpty()) {
    const entry = priorityQueue.dequeue();
    const taskState = state.taskRegistry[entry.taskId];

    if (taskState && taskState.status === TaskStatus.QUEUED && taskState.dependenciesMet) {
      taskEntry = entry;
    }
  }

  if (!taskEntry) return null;

  updateQueueState(draft => {
    draft.taskRegistry[taskEntry.taskId].status = TaskStatus.RUNNING;
    draft.taskRegistry[taskEntry.taskId].startedAt = new Date().toISOString();
    draft.concurrency.currentRunning++;
    draft.concurrency.runningTasks.push(taskEntry.taskId);
  });

  return taskEntry.taskId;
}

/**
 * 取消任务
 */
function cancelTaskById(taskId, reason) {
  const state = readQueueState();
  const taskState = state.taskRegistry[taskId];

  if (!taskState) return false;

  const cancellableStatuses = [
    TaskStatus.PENDING,
    TaskStatus.QUEUED,
    TaskStatus.WAITING_DEPS,
    TaskStatus.PAUSED,
  ];

  if (cancellableStatuses.includes(taskState.status)) {
    // 从队列移除
    priorityQueue.remove(taskId);

    updateQueueState(draft => {
      draft.taskRegistry[taskId].status = TaskStatus.CANCELLED;
      draft.taskRegistry[taskId].completedAt = new Date().toISOString();
      draft.taskRegistry[taskId].cancelReason = reason;
      draft.stats.totalCancelled++;
    });

    return true;
  }

  if (taskState.status === TaskStatus.RUNNING) {
    // 设置取消信号
    updateQueueState(draft => {
      draft.cancelSignals[taskId] = true;
    });

    // 调用 task-utils 的取消
    cancelTask();

    return true;
  }

  return false;
}

/**
 * 暂停任务
 */
function pause(taskId) {
  const state = readQueueState();
  const taskState = state.taskRegistry[taskId];

  if (taskState?.status === TaskStatus.RUNNING) {
    updateQueueState(draft => {
      draft.taskRegistry[taskId].status = TaskStatus.PAUSED;
      draft.cancelSignals[taskId] = true;
    });

    return true;
  }

  return false;
}

/**
 * 恢复任务
 */
function resume(taskId) {
  const state = readQueueState();
  const taskState = state.taskRegistry[taskId];
  const task = getTask(taskId);

  if (taskState?.status === TaskStatus.PAUSED && task) {
    updateQueueState(draft => {
      draft.taskRegistry[taskId].status = TaskStatus.QUEUED;
      delete draft.cancelSignals[taskId];
    });

    priorityQueue.enqueue({
      taskId,
      priority: Priority.P1_HIGH,
      enqueuedAt: Date.now(),
      isResuming: true,
      resumeFromStep: taskState.currentStep,
    });

    schedule();
    return true;
  }

  return false;
}

/**
 * 检查依赖
 */
function checkDependencies(depIds) {
  if (!depIds?.length) return true;

  const state = readQueueState();
  return depIds.every(depId =>
    state.taskRegistry[depId]?.status === TaskStatus.COMPLETED
  );
}

/**
 * 获取依赖结果
 */
function getDependencyResults(depIds) {
  const state = readQueueState();
  const results = {};

  for (const depId of depIds) {
    results[depId] = state.completedResults[depId];
  }

  return results;
}

// ============== 执行器 ==============

/**
 * 执行任务
 */
async function executeTask(taskId) {
  const task = getTask(taskId);
  if (!task) return { success: false, error: 'Task not found' };

  // 清除取消信号
  updateQueueState(draft => {
    delete draft.cancelSignals[taskId];
  });

  // 获取依赖结果
  let depResults = {};
  if (task.dependencies?.length && task.dependsOnResults) {
    depResults = getDependencyResults(task.dependencies);
  }

  // 包装步骤，加入取消检查
  const wrappedSteps = task.steps.map((step, index) => {
    return async () => {
      // 检查取消信号
      const state = readQueueState();
      if (state.cancelSignals[taskId]) {
        throw new Error('Task cancelled by signal');
      }

      // 执行步骤
      const result = await step.execute();

      // 更新进度
      updateQueueState(draft => {
        draft.taskRegistry[taskId].currentStep = index + 1;
        draft.taskRegistry[taskId].progress = Math.round(((index + 1) / task.steps.length) * 100);
      });

      return result;
    };
  });

  try {
    // 使用 task-utils 的执行机制
    const result = await executeTaskWithCheckpoints(
      wrappedSteps,
      // 进度回调
      async (current, total) => {
        updateQueueState(draft => {
          draft.taskRegistry[taskId].currentStep = current;
          draft.taskRegistry[taskId].progress = Math.round((current / total) * 100);
        });
      },
      // 步骤完成回调
      async (step, stepResult) => {
        // 可扩展：发送进度通知
      }
    );

    // 处理结果
    if (result.cancelled) {
      updateQueueState(draft => {
        draft.taskRegistry[taskId].status = TaskStatus.CANCELLED;
        draft.taskRegistry[taskId].completedAt = new Date().toISOString();
        draft.concurrency.currentRunning--;
        draft.concurrency.runningTasks = draft.concurrency.runningTasks.filter(id => id !== taskId);
        draft.stats.totalCancelled++;
      });

      return { success: false, cancelled: true };
    }

    if (result.success) {
      updateQueueState(draft => {
        draft.taskRegistry[taskId].status = TaskStatus.COMPLETED;
        draft.taskRegistry[taskId].completedAt = new Date().toISOString();
        draft.taskRegistry[taskId].duration = result.duration;
        draft.taskRegistry[taskId].progress = 100;
        draft.completedResults[taskId] = result.completed;
        draft.concurrency.currentRunning--;
        draft.concurrency.runningTasks = draft.concurrency.runningTasks.filter(id => id !== taskId);
        draft.stats.totalCompleted++;
      });

      // 通知依赖此任务的任务
      onDependencyCompleted(taskId);

      return { success: true, result: result.completed };
    }

    // 失败
    updateQueueState(draft => {
      draft.taskRegistry[taskId].status = TaskStatus.FAILED;
      draft.taskRegistry[taskId].completedAt = new Date().toISOString();
      draft.taskRegistry[taskId].error = result.error;
      draft.concurrency.currentRunning--;
      draft.concurrency.runningTasks = draft.concurrency.runningTasks.filter(id => id !== taskId);
      draft.stats.totalFailed++;
    });

    return { success: false, error: result.error };

  } catch (error) {
    updateQueueState(draft => {
      draft.taskRegistry[taskId].status = TaskStatus.FAILED;
      draft.taskRegistry[taskId].completedAt = new Date().toISOString();
      draft.taskRegistry[taskId].error = { message: error.message };
      draft.concurrency.currentRunning--;
      draft.concurrency.runningTasks = draft.concurrency.runningTasks.filter(id => id !== taskId);
      draft.stats.totalFailed++;
    });

    return { success: false, error: error.message };
  }
}

/**
 * 依赖完成处理
 */
function onDependencyCompleted(completedTaskId) {
  const state = readQueueState();

  for (const [taskId, deps] of Object.entries(state.dependencyGraph)) {
    if (deps.includes(completedTaskId)) {
      const allDepsMet = deps.every(depId =>
        state.taskRegistry[depId]?.status === TaskStatus.COMPLETED
      );

      if (allDepsMet && state.taskRegistry[taskId]?.status === TaskStatus.WAITING_DEPS) {
        updateQueueState(draft => {
          draft.taskRegistry[taskId].dependenciesMet = true;
          draft.taskRegistry[taskId].waitingFor = [];
          draft.taskRegistry[taskId].status = TaskStatus.QUEUED;
        });

        const task = getTask(taskId);
        if (task) {
          priorityQueue.enqueue({
            taskId,
            priority: task.priority || Priority.P2_NORMAL,
            enqueuedAt: Date.now(),
          });
        }

        schedule();
      }
    }
  }
}

// ============== 调度器 ==============

let isScheduling = false;

function schedule() {
  if (isScheduling) return;
  isScheduling = true;

  setImmediate(async () => {
    while (true) {
      const taskId = dequeue();
      if (!taskId) break;

      // 并行执行（不等待完成）
      executeTask(taskId).then(result => {
        // 执行完成，触发下一轮调度
        schedule();
      });
    }

    isScheduling = false;
  });
}

// ============== 初始化 ==============

const priorityQueue = new PriorityQueue();

// 恢复未完成的任务
function restoreTasks() {
  const state = readQueueState();

  // 重新入队 QUEUED 状态的任务
  for (const [taskId, taskState] of Object.entries(state.taskRegistry)) {
    if (taskState.status === TaskStatus.QUEUED || taskState.status === TaskStatus.WAITING_DEPS) {
      const task = getTask(taskId);
      if (task) {
        priorityQueue.enqueue({
          taskId,
          priority: task.priority || Priority.P2_NORMAL,
          enqueuedAt: Date.now(),
        });
      }
    }
  }
}

// 初始化
restoreTasks();

// ============== 导出 ==============

module.exports = {
  Priority,
  TaskStatus,
  enqueue,
  dequeue,
  cancelTaskById,
  pause,
  resume,
  getTask,
  getTaskState: (taskId) => readQueueState().taskRegistry[taskId],
  getQueueState: readQueueState,
  schedule,
};
```

---

## 5. 使用示例

### 5.1 基础任务派发

```javascript
const { enqueue, Priority, cancelTaskById } = require('./task-dispatcher.js');

// 创建一个搜索任务
const searchTask = {
  name: '搜索 OpenClaw 教程',
  description: '搜索并整理 OpenClaw 官方教程',

  type: 'serial',
  priority: Priority.P2_NORMAL,

  steps: [
    {
      id: 'step-1',
      name: '搜索官方文档',
      execute: async () => {
        const { web_search } = require('openclaw');
        return await web_search('OpenClaw tutorial');
      },
    },
    {
      id: 'step-2',
      name: '搜索 GitHub 仓库',
      execute: async () => {
        const { web_search } = require('openclaw');
        return await web_search('OpenClaw GitHub');
      },
    },
    {
      id: 'step-3',
      name: '生成报告',
      execute: async () => {
        const { write } = require('openclaw');
        await write('openclaw-research.md', '# 研究报告\n...');
        return { report: 'openclaw-research.md' };
      },
    },
  ],
};

// 入队
const taskId = enqueue(searchTask);
console.log('任务已入队:', taskId);

// 取消任务
// cancelTaskById(taskId, '用户取消');
```

### 5.2 优先级插队

```javascript
const { enqueue, Priority } = require('./task-dispatcher.js');

// 低优先级任务
enqueue({
  name: '后台数据备份',
  priority: Priority.P4_IDLE,
  steps: [
    { id: 'backup', execute: async () => { /* ... */ } },
  ],
});

// 高优先级任务（会插队到前面）
enqueue({
  name: '紧急用户请求',
  priority: Priority.P1_HIGH,
  steps: [
    { id: 'urgent', execute: async () => { /* ... */ } },
  ],
});
```

### 5.3 任务依赖

```javascript
const { enqueue, Priority } = require('./task-dispatcher.js');

// 任务 A：搜索资料
const taskA = enqueue({
  name: '搜索 AI 相关论文',
  priority: Priority.P2_NORMAL,
  steps: [
    {
      id: 'search',
      execute: async () => {
        const results = await searchPapers();
        return { papers: results };
      },
    },
  ],
});

// 任务 B：依赖任务 A 的结果
const taskB = enqueue({
  name: '生成论文摘要',
  priority: Priority.P5_DEPENDENT,
  dependencies: [taskA],
  dependsOnResults: true,
  steps: [
    {
      id: 'summarize',
      execute: async () => {
        // 获取依赖结果
        const depResults = getDependencyResults([taskA]);
        const papers = depResults[taskA].papers;

        // 使用结果生成摘要
        return await generateSummary(papers);
      },
    },
  ],
});
```

### 5.4 并行任务执行

```javascript
// 并行执行多个独立任务
const tasks = [
  { name: '搜索主题 A', priority: Priority.P2_NORMAL, steps: [...] },
  { name: '搜索主题 B', priority: Priority.P2_NORMAL, steps: [...] },
  { name: '搜索主题 C', priority: Priority.P2_NORMAL, steps: [...] },
];

const taskIds = tasks.map(task => enqueue(task));
console.log('已派发', taskIds.length, '个并行任务');
```

### 5.5 取消和恢复

```javascript
const { enqueue, pause, resume, cancelTaskById } = require('./task-dispatcher.js');

const taskId = enqueue({ /* ... */ });

// 暂停任务
pause(taskId);

// 恢复任务
resume(taskId);

// 取消任务
cancelTaskById(taskId, '用户主动取消');
```

### 5.6 查询任务状态

```javascript
const { getTaskState, getQueueState } = require('./task-dispatcher.js');

// 查询单个任务
const taskState = getTaskState(taskId);
console.log('任务状态:', taskState.status);
console.log('进度:', taskState.progress + '%');
console.log('当前步骤:', taskState.currentStep, '/', taskState.totalSteps);

// 查询队列整体状态
const queueState = getQueueState();
console.log('统计:', queueState.stats);
console.log('并发:', queueState.concurrency);
console.log('运行中的任务:', queueState.concurrency.runningTasks);
```

### 5.7 与 OpenClaw Subagent 集成

```javascript
// 在 AGENTS.md 中配置派发策略

// 当接收到长任务时
if (userMessage.includes('搜索') && topics.length > 3) {
  const { enqueue, Priority } = require('./task-dispatcher.js');

  const taskId = enqueue({
    name: '多主题搜索任务',
    priority: Priority.P2_NORMAL,
    steps: topics.map(topic => ({
      id: `search-${topic}`,
      execute: async () => {
        return await web_search(topic);
      },
    })),
  });

  return `已启动搜索任务 (ID: ${taskId.slice(0, 8)}...)，完成后将自动汇报结果。`;
}

// 当接收到取消命令时
if (userMessage === '取消') {
  const state = getQueueState();
  const runningTaskId = state.concurrency.runningTasks[0];

  if (runningTaskId) {
    const { cancelTaskById } = require('./task-dispatcher.js');
    cancelTaskById(runningTaskId, '用户取消');
    return `已发送取消信号到任务 ${runningTaskId.slice(0, 8)}...`;
  }

  return '当前没有运行中的任务';
}
```

---

## 6. 最佳实践

### 6.1 并行与串行的平衡

**原则：**
- **独立任务 → 并行执行**：多个不相关的搜索、分析任务
- **依赖任务 → 串行执行**：需要前一步结果的后续步骤

**示例：**

```javascript
// ✅ 正确：并行独立任务
const searchTaskIds = ['AI', 'ML', 'DL'].map(topic =>
  enqueue({
    name: `搜索 ${topic}`,
    type: 'parallel',
    steps: [{ execute: async () => search(topic) }],
  })
);

// ✅ 正确：串行依赖任务
const analysisTask = enqueue({
  name: '代码分析',
  type: 'serial',
  steps: [
    { execute: async () => parseCode() },      // 步骤 1
    { execute: async () => analyzeAST() },     // 依赖步骤 1
    { execute: async () => generateReport() }, // 依赖步骤 2
  ],
});
```

### 6.2 优先级使用指南

| 场景 | 推荐优先级 | 说明 |
|------|-----------|------|
| 用户主动触发的操作 | `P1_HIGH` | 用户期望快速响应 |
| 定时任务（如心跳） | `P2_NORMAL` | 正常执行即可 |
| 批量数据处理 | `P3_LOW` | 不紧急，有空闲时处理 |
| 系统维护任务 | `P4_IDLE` | 只在系统空闲时执行 |
| 依赖其他任务 | `P5_DEPENDENT` | 等待依赖完成后自动升级 |

**注意：** 避免滥用 `P0_CRITICAL`，这会打断当前运行的任务。仅在真正紧急的情况下使用。

### 6.3 任务依赖设计

**场景 1：简单依赖（B 等待 A 完成）**

```javascript
const taskA = enqueue({ /* 任务 A */ });

const taskB = enqueue({
  dependencies: [taskA],
  // 不需要 A 的结果，只是等待
});
```

**场景 2：结果依赖（B 需要 A 的结果）**

```javascript
const taskA = enqueue({
  steps: [{
    execute: async () => {
      return { data: [1, 2, 3] };
    },
  }],
});

const taskB = enqueue({
  dependencies: [taskA],
  dependsOnResults: true,
  steps: [{
    execute: async () => {
      const depResults = getDependencyResults([taskA]);
      const data = depResults[taskA].data;
      // 使用 data 进行后续处理
    },
  }],
});
```

**场景 3：多依赖（C 等待 A 和 B）**

```javascript
const taskA = enqueue({ /* ... */ });
const taskB = enqueue({ /* ... */ });

const taskC = enqueue({
  dependencies: [taskA, taskB],
  dependsOnResults: true,
  // C 会等待 A 和 B 都完成
});
```

### 6.4 中断机制的最佳实践

**1. 及时检查取消信号**

```javascript
steps: [{
  id: 'long-operation',
  execute: async () => {
    // 在长时间操作中定期检查
    for (const item of largeList) {
      if (isTaskCancelled()) {
        throw new Error('Task cancelled');
      }
      await processItem(item);
    }
  },
}]
```

**2. 合理设置步骤粒度**

- ✅ 每个步骤 1-2 分钟
- ✅ 可中断点明确
- ❌ 避免单个步骤超过 5 分钟

**3. 保存中间结果**

```javascript
steps: [{
  id: 'process-batch',
  execute: async () => {
    const results = [];

    for (const batch of batches) {
      const batchResult = await processBatch(batch);
      results.push(batchResult);

      // 保存中间结果，便于恢复
      updateTaskProgress({
        partialResults: results,
        lastCompletedBatch: batches.indexOf(batch),
      });
    }

    return results;
  },
}]
```

### 6.5 并发控制建议

**配置指南：**

```javascript
// 根据任务类型调整并发数

// CPU 密集型任务
updateQueueState(draft => {
  draft.concurrency.maxConcurrent = 2; // 限制并发
});

// I/O 密集型任务（如网络请求）
updateQueueState(draft => {
  draft.concurrency.maxConcurrent = 8; // 可以更高
});

// 混合型任务
updateQueueState(draft => {
  draft.concurrency.maxConcurrent = 4; // 默认值
});
```

### 6.6 错误处理

**1. 步骤级错误处理**

```javascript
steps: [{
  id: 'risky-operation',
  execute: async () => {
    try {
      return await riskyOperation();
    } catch (error) {
      // 记录错误但不中断整个任务
      console.error('步骤失败:', error);
      return { error: error.message, skipped: true };
    }
  },
}]
```

**2. 重试机制**

```javascript
enqueue({
  name: '重试任务',
  retryCount: 3,
  retryDelay: 5000,
  steps: [{
    execute: async () => {
      return await flakyOperation();
    },
  }],
});
```

### 6.7 监控和调试

**查看队列状态：**

```bash
# 查看任务队列状态
cat ~/.openclaw/workspace/task-queue-state.json | jq

# 查看运行中的任务
cat ~/.openclaw/workspace/task-queue-state.json | jq '.concurrency.runningTasks'

# 查看任务统计
cat ~/.openclaw/workspace/task-queue-state.json | jq '.stats'
```

**在 Agent 中添加诊断命令：**

```javascript
// 命令: /task status
if (message === '/task status') {
  const state = getQueueState();

  return `
任务队列状态：
- 总计入队: ${state.stats.totalEnqueued}
- 已完成: ${state.stats.totalCompleted}
- 失败: ${state.stats.totalFailed}
- 已取消: ${state.stats.totalCancelled}
- 运行中: ${state.concurrency.currentRunning}/${state.concurrency.maxConcurrent}
  `.trim();
}

// 命令: /task list
if (message === '/task list') {
  const state = getQueueState();
  const tasks = Object.values(state.taskRegistry)
    .filter(t => t.status !== 'completed' && t.status !== 'cancelled')
    .map(t => `[${t.status}] ${t.taskId.slice(0, 8)}... (${t.progress}%)`)
    .join('\n');

  return tasks || '没有活动任务';
}
```

### 6.8 与 Subagent 配合使用

**场景：使用 Subagent 执行长时间任务**

```javascript
// 主会话派发 Subagent 执行任务
const { sessions_spawn } = require('openclaw');

const result = await sessions_spawn({
  task: `
    使用 task-dispatcher 执行批量搜索任务：
    1. 入队 5 个搜索任务（优先级 P2_NORMAL）
    2. 等待所有任务完成
    3. 汇总结果并发送回主会话
  `,
  label: '批量搜索',
  model: 'anthropic/claude-sonnet-4-5',
  thinking: 'low',
});

// 主会话立即返回，不会被阻塞
return `已派发批量搜索任务 (Run ID: ${result.runId})，完成后将自动汇报。`;
```

**优势：**
- 主会话保持响应
- 子代理独立运行任务
- 完成后自动推送结果

---

## 7. 故障排查

### 7.1 常见问题

| 问题 | 可能原因 | 解决方案 |
|------|----------|----------|
| 任务一直处于 WAITING_DEPS | 依赖任务失败或被取消 | 检查依赖任务状态 |
| 取消信号不生效 | 任务步骤没有检查取消信号 | 在步骤中添加 `isTaskCancelled()` 检查 |
| 并发数不增加 | maxConcurrent 设置过小 | 调整并发配置 |
| 任务无法恢复 | taskStore 未持久化 | 实现 taskStore 持久化到文件 |

### 7.2 调试日志

在开发时启用详细日志：

```javascript
// 在 task-dispatcher.js 开头添加
const DEBUG = true;

function debug(...args) {
  if (DEBUG) {
    console.log('[TaskDispatcher]', ...args);
  }
}

// 在关键位置添加日志
debug(`Enqueue task: ${taskId}`);
debug(`Dequeue task: ${taskId}`);
debug(`Task status: ${taskState.status}`);
```

---

## 8. 与现有系统集成

### 8.1 与 task-utils.js 集成

task-dispatcher.js 已经复用了 task-utils.js 的核心功能：

- `executeTaskWithCheckpoints`：执行任务步骤
- `cancelTask`：设置取消标志
- `isTaskCancelled`：��查取消状态
- `updateTaskProgress`：更新进度

### 8.2 与 OpenClaw Subagent 集成

**方案 1：使用 Subagent 执行队列任务**

```javascript
// 在子代理中
const { enqueue } = require('./task-dispatcher.js');

const taskIds = [];
for (const topic of topics) {
  taskIds.push(enqueue({
    name: `搜索: ${topic}`,
    priority: Priority.P2_NORMAL,
    steps: [{
      execute: async () => web_search(topic),
    }],
  }));
}

// 等待所有任务完成
await waitForTasks(taskIds);

// 汇总结果
const results = taskIds.map(id => getTaskState(id));
return results;
```

**方案 2：在主会话使用队列，Subagent 执行单个任务**

```javascript
// 主会话
const { enqueue } = require('./task-dispatcher.js');

enqueue({
  name: '大型代码库分析',
  priority: Priority.P1_HIGH,
  steps: [{
    execute: async () => {
      // 派发 Subagent 执行
      const { sessions_spawn } = require('openclaw');
      return await sessions_spawn({
        task: '分析代码库',
        label: '代码分析',
      });
    },
  }],
});
```

---

## 9. 总结

这个任务派发机制设计提供了：

✅ **完整的队列管理**
- 优先级队列支持
- FIFO + 插队机制

✅ **灵活的并发控制**
- 可配置最大并发数
- 串行/并行模式选择

✅ **强大的状态管理**
- 8 种任务状态
- 持久化存储

✅ **优雅的中断机制**
- 运行中任务可取消
- 暂停/恢复支持

✅ **任务依赖支持**
- 简单依赖（等待完成）
- 结果依赖（获取输出）
- 多依赖（等待多个任务）

✅ **与现有系统集成**
- 复用 task-utils.js
- 支持 OpenClaw Subagent
- 文件状态持久化

---

## 10. 下一步

### 实施路线图

**Phase 1: 核心功能（已设计）**
- ✅ 数据结构定义
- ✅ 优先级队列实现
- ✅ 状态管理机制
- ✅ 核心函数设计

**Phase 2: 实现与测试**
- ⏳ 实现 task-dispatcher.js
- ⏳ 编写单元测试
- ⏳ 集成到现有系统

**Phase 3: 优化与扩展**
- ⏳ taskStore 持久化
- ⏳ 任务重试机制
- ⏳ WebUI 监控面板

### 测试建议

1. **单元测试**
   ```bash
   # 测试优先级队列
   npm test -- priority-queue.test.js
   
   # 测试状态管理
   npm test -- state-manager.test.js
   
   # 测试依赖检查
   npm test -- dependency.test.js
   ```

2. **集成测试**
   ```javascript
   // 测试完整流程
   const taskId = enqueue(testTask);
   await waitForCompletion(taskId);
   assert.equal(getTaskState(taskId).status, 'completed');
   ```

3. **压力测试**
   ```javascript
   // 派发 100 个任务，测试并发处理
   for (let i = 0; i < 100; i++) {
     enqueue({ name: `Task ${i}`, priority: Priority.P2_NORMAL, steps: [...] });
   }
   ```

---

## 附录 A: 关键问题解答

### Q1: 如何平衡并行和串行任务？

**答：** 通过任务类型的 `type` 字段控制：
- `parallel`：多个任务可以同时执行（独立任务）
- `serial`：步骤按顺序执行（依赖任务）

队列本身的并发控制由 `maxConcurrent` 参数管理，即使是并行任务，也不会超过这个上限。

### Q2: 如何处理任务依赖（Task B 依赖 Task A 的结果）？

**答：** 使用 `dependencies` 和 `dependsOnResults` 字段：
```javascript
const taskB = enqueue({
  dependencies: [taskA],
  dependsOnResults: true,
  steps: [{
    execute: async () => {
      const depResults = getDependencyResults([taskA]);
      const data = depResults[taskA]; // 使用 task A 的结果
    },
  }],
});
```

### Q3: 如何实现任务优先级插队？

**答：** 使用优先级队列：
- 高优先级任务（P0、P1）会排在低优先级任务前面
- 相同优先级按 FIFO 顺序
- 使用 `Priority.P1_HIGH` 即可实现插队

### Q4: 如何优雅地中断正在执行的任务？

**答：** 三种机制配合：
1. **取消信号**：`cancelSignals[taskId] = true`
2. **task-utils.js 检查**：`isTaskCancelled()` 在每个步骤前检查
3. **步骤粒度**：确保每个步骤不超过 2 分钟

中断延迟 = 当前步骤的剩余时间（最多 2 分钟）

---

## 附录 B: 配置参考

### OpenClaw 配置示例

```json5
// ~/.openclaw/config.json5
{
  agents: {
    defaults: {
      subagents: {
        maxSpawnDepth: 2,
        maxConcurrent: 8,
        model: "anthropic/claude-sonnet-4-5",
      },
    },
    list: [
      {
        id: "main",
        // 主会话配置
      },
    ],
  },
  
  messages: {
    queue: {
      mode: "steer", // 支持紧急中断
      byChannel: {
        telegram: "steer",
        discord: "steer",
      },
    },
  },
}
```

### 任务队列配置示例

```javascript
// 初始化配置
updateQueueState(draft => {
  draft.concurrency.maxConcurrent = 4; // 根据需要调整
  // 其他配置...
});
```

---

## 附录 C: API 参考

### enqueue(taskDef)

入队一个新任务。

**参数：**
- `taskDef.name` (string): 任务名称
- `taskDef.priority` (Priority): 优先级
- `taskDef.type` ('parallel' | 'serial'): 执行模式
- `taskDef.steps` (TaskStep[]): 任务步骤
- `taskDef.dependencies` (string[]): 依赖任务 ID 列表
- `taskDef.dependsOnResults` (boolean): 是否需要依赖结果

**返回：** `string` - 任务 ID

### cancelTaskById(taskId, reason)

取消一个任务。

**参数：**
- `taskId` (string): 任务 ID
- `reason` (string): 取消原因

**返回：** `boolean` - 是否成功

### pause(taskId)

暂停运行中的任务。

**参数：**
- `taskId` (string): 任务 ID

**返回：** `boolean` - 是否成功

### resume(taskId)

恢复暂停的任务。

**参数：**
- `taskId` (string): 任务 ID

**返回：** `boolean` - 是否成功

### getTaskState(taskId)

获取任务状态。

**参数：**
- `taskId` (string): 任务 ID

**返回：** `TaskState` - 任务状态对象

### getQueueState()

获取队列整体状态。

**返回：** `QueueState` - 队列状态对象

---

**文档版本**: 1.0
**设计日期**: 2026-02-19
**作者**: OpenClaw Subagent
**基于**: task-utils.js + OpenClaw Subagent 机制