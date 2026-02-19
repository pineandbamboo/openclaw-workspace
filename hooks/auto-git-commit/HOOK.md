---
name: auto-git-commit
description: "自动监控文件变化并提交到 Git"
metadata:
  openclaw:
    emoji: "📝"
    events: ["file:changed"]
---

# Auto Git Commit Hook

自动监控 workspace 目录的文件变化，并在适当的时候自动提交到 Git。

## 功能

- 监听 `.md`、`.js`、`.json` 文件变化
- 防抖机制（10 秒内不重复提交）
- 自动生成提交信息
- 支持白名单过滤

## ���置

在 `HOOK.md` 中可以配置：

```yaml
debounceMs: 10000  # 防抖时间（毫秒）
watchExtensions: [".md", ".js", ".json"]  # 监听的文件类型
ignorePatterns: ["node_modules", ".git"]  # 忽略的目录
```

## 使用

Hook 会自动运行，无需手动触发。

## 注意事项

- 不会提交空更改
- 不会提交超过 100 个文件的批量更改
- 每次提交都会记录时间戳
