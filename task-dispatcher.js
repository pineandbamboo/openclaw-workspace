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

module.exports = {
  Priority,
  TaskStatus,
  // 导出将在后面添加的函数
};
