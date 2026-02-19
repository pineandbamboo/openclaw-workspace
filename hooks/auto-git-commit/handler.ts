import type { HookHandler } from "openclaw/plugin-sdk";
import { execSync } from "child_process";
import { existsSync, readFileSync } from "fs";

const DEBOUNCE_MS = 10000; // 10 秒防抖
const WATCH_EXTENSIONS = [".md", ".js", ".json"];
const IGNORE_PATTERNS = ["node_modules", ".git", "task-progress.json"];

let lastCommitTime = 0;
let pendingCommit: NodeJS.Timeout | null = null;

const handler: HookHandler = async (event) => {
  // 只处理文件变化事件
  if (event.type !== "file:changed") return;

  const { filename } = event.context;
  if (!filename) return;

  // 检查文件扩展名
  const hasValidExtension = WATCH_EXTENSIONS.some(ext => filename.endsWith(ext));
  if (!hasValidExtension) return;

  // 检查是否在忽略列表中
  const shouldIgnore = IGNORE_PATTERNS.some(pattern => filename.includes(pattern));
  if (shouldIgnore) return;

  // 防抖：取消之前的待提交
  if (pendingCommit) {
    clearTimeout(pendingCommit);
  }

  // 设置新的提交任务
  pendingCommit = setTimeout(() => {
    performGitCommit(filename);
    pendingCommit = null;
  }, DEBOUNCE_MS);
};

function performGitCommit(filename: string) {
  try {
    const workspaceDir = process.env.OPENCLAW_WORKSPACE || process.cwd();

    // 检查是否有更改
    const status = execSync("git status --porcelain", {
      cwd: workspaceDir,
      encoding: "utf8"
    }).trim();

    if (!status) {
      console.log("[auto-git-commit] No changes to commit");
      return;
    }

    // 统计更改的文件数
    const changedFiles = status.split("\n").filter(line => line.trim()).length;
    if (changedFiles > 100) {
      console.log(`[auto-git-commit] Too many changes (${changedFiles}), skipping auto-commit`);
      return;
    }

    // 添加所有更改
    execSync("git add .", { cwd: workspaceDir });

    // 生成提交信息
    const timestamp = new Date().toISOString();
    const commitMessage = `auto: 更新 ${filename} (${timestamp})`;

    // 提交
    execSync(`git commit -m "${commitMessage}"`, {
      cwd: workspaceDir,
      encoding: "utf8"
    });

    console.log(`[auto-git-commit] ✅ Committed: ${commitMessage}`);

    // 可选：推送到远程
    // try {
    //   execSync("git push", { cwd: workspaceDir });
    //   console.log("[auto-git-commit] ✅ Pushed to remote");
    // } catch (pushError) {
    //   console.log("[auto-git-commit] ⚠️ Push failed (no remote or network issue)");
    // }

    lastCommitTime = Date.now();

  } catch (error) {
    console.error("[auto-git-commit] ❌ Commit failed:", error);
  }
}

export default handler;
