// 任务分片 + 检查机制
// 用于实现可中断的长任务

const fs = require('fs');
const path = require('path');

const TASK_PROGRESS_FILE = path.join(process.env.HOME, '.openclaw', 'workspace', 'task-progress.json');

/**
 * 检查任务是否被取消
 */
function isTaskCancelled() {
  try {
    const data = JSON.parse(fs.readFileSync(TASK_PROGRESS_FILE, 'utf8'));
    return data.cancelled === true;
  } catch (error) {
    return false;
  }
}

/**
 * 标记任务为已取消
 */
function cancelTask() {
  try {
    const data = JSON.parse(fs.readFileSync(TASK_PROGRESS_FILE, 'utf8'));
    data.cancelled = true;
    fs.writeFileSync(TASK_PROGRESS_FILE, JSON.stringify(data, null, 2));
    return true;
  } catch (error) {
    return false;
  }
}

/**
 * 清除取消标记
 */
function clearCancelFlag() {
  try {
    const data = JSON.parse(fs.readFileSync(TASK_PROGRESS_FILE, 'utf8'));
    delete data.cancelled;
    fs.writeFileSync(TASK_PROGRESS_FILE, JSON.stringify(data, null, 2));
    return true;
  } catch (error) {
    return false;
  }
}

/**
 * 执行分片任务
 * @param {Array} steps - 任务步骤数组
 * @param {Function} onProgress - 进度回调
 * @param {Function} onStepComplete - 步骤完成回调
 * @returns {Object} - 执行结果
 */
async function executeTaskWithCheckpoints(steps, onProgress, onStepComplete) {
  // 不要在开始时清除取消标记，让调用者决定何时清除
  // clearCancelFlag();
  
  const results = {
    completed: [],
    cancelled: false,
    currentStep: 0,
    totalSteps: steps.length,
    startTime: Date.now()
  };

  for (let i = 0; i < steps.length; i++) {
    // 每步前检查是否取消
    if (isTaskCancelled()) {
      results.cancelled = true;
      results.cancelledAtStep = i;
      results.message = `Task cancelled at step ${i + 1}/${steps.length}`;
      return results;
    }

    // 更新进度
    results.currentStep = i + 1;
    if (onProgress) {
      await onProgress(i + 1, steps.length);
    }

    try {
      // 执行步骤
      const stepResult = await steps[i]();
      results.completed.push({
        step: i + 1,
        result: stepResult,
        timestamp: Date.now()
      });

      if (onStepComplete) {
        await onStepComplete(i + 1, stepResult);
      }
    } catch (error) {
      results.error = {
        step: i + 1,
        message: error.message
      };
      break;
    }
  }

  results.endTime = Date.now();
  results.duration = results.endTime - results.startTime;
  results.success = !results.cancelled && !results.error;

  // 任务完成后才清除取消标记
  if (results.success || results.cancelled) {
    clearCancelFlag();
  }

  return results;
}

/**
 * 更新任务进度
 */
function updateTaskProgress(progress) {
  try {
    const data = JSON.parse(fs.readFileSync(TASK_PROGRESS_FILE, 'utf8'));
    Object.assign(data, progress);
    data.lastUpdate = new Date().toISOString();
    fs.writeFileSync(TASK_PROGRESS_FILE, JSON.stringify(data, null, 2));
    return true;
  } catch (error) {
    return false;
  }
}

module.exports = {
  isTaskCancelled,
  cancelTask,
  clearCancelFlag,
  executeTaskWithCheckpoints,
  updateTaskProgress
};
