# 上游同步约定

上游仓库固定为 [mindfold-ai/Trellis](https://github.com/mindfold-ai/Trellis)，`slc-trellis` 的差异功能通过常规提交维护，不改写上游历史。

```bash
pnpm sync:upstream upstream/main
```

脚本要求工作区干净，拉取上游并创建 `codex/sync-upstream-YYYYMMDD` 分支，以 `--no-commit` 合并，方便在提交前检查冲突。每次同步必须复核品牌、双版本文件、PRD Grill、Visual Companion、独立 marketplace 默认源、迁移清单和发布脚本，然后执行完整测试。

`.trellis/.version` 保持 Trellis 既有的迁移比较契约，`.trellis/.slc-version` 明确记录 slc 发行版版本；上游基线由 Git 提交、标签和同步分支记录。不要删除 `.version` 或拿它改写上游历史。
