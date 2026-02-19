// 示例：使用任务分片 + 检查机制执行长任务

const { 
  executeTaskWithCheckpoints, 
  updateTaskProgress, 
  isTaskCancelled 
} = require('./task-utils.js');

// 示例任务：搜索多个主题并生成报告
async function searchAndGenerateReport() {
  const topics = [
    'OpenClaw tutorial',
    'OpenClaw skills',
    'OpenClaw automation',
    'OpenClaw hooks',
    'OpenClaw cron'
  ];

  const steps = topics.map((topic, index) => {
    return async () => {
      // 模拟搜索
      console.log(`Step ${index + 1}: Searching for "${topic}"...`);
      
      // 实际执行搜索
      // const result = await search(topic);
      
      // 更新进度
      updateTaskProgress({
        subtask: `${index + 1}/${topics.length}`,
        currentTopic: topic
      });

      // 模拟延迟
      await new Promise(resolve => setTimeout(resolve, 1000));

      return {
        topic,
        found: Math.floor(Math.random() * 10) + 1,
        timestamp: new Date().toISOString()
      };
    };
  });

  // 执行任务
  const result = await executeTaskWithCheckpoints(
    steps,
    // 进度回调
    async (current, total) => {
      console.log(`Progress: ${current}/${total}`);
      updateTaskProgress({
        progress: `${current}/${total}`,
        percentage: Math.round((current / total) * 100)
      });
    },
    // 步骤完成回调
    async (step, result) => {
      console.log(`✅ Step ${step} completed:`, result);
    }
  );

  // 报告结果
  if (result.cancelled) {
    console.log('❌ Task was cancelled');
    console.log(`Completed ${result.completed.length}/${result.totalSteps} steps`);
  } else if (result.success) {
    console.log('✅ Task completed successfully');
    console.log(`Duration: ${result.duration}ms`);
    console.log('Results:', result.completed);
  } else {
    console.log('❌ Task failed:', result.error);
  }

  return result;
}

// 示例：如何取消任务
function cancelExample() {
  const { cancelTask } = require('./task-utils.js');
  
  // 用户发"取消"时调用
  cancelTask();
  console.log('Cancellation requested');
}

// 运行示例
if (require.main === module) {
  searchAndGenerateReport().then(console.log);
}

module.exports = {
  searchAndGenerateReport,
  cancelExample
};
