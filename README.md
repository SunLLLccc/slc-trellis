# slc-trellis

`slc-trellis` 是基于 [mindfold-ai/Trellis](https://github.com/mindfold-ai/Trellis) 二次开发、可持续同步上游的独立发行版。

本仓库只介绍 `slc-trellis` 的差异能力。Trellis 的基础概念、完整工作流和平台支持请阅读[上游项目文档](https://docs.trytrellis.app/)。

> 本项目不是 Trellis 官方发行版，也不隶属于 Mindfold。项目继续遵循 [AGPL-3.0-only](./LICENSE)，保留上游版权、许可证和源码开放义务。

## 主要改动

### 独立发行与兼容性

- npm 包名：`slc-trellis`
- 主命令：`slc-trellis`
- 短命令：`slctl`
- 不注册 `trellis` 或 `tl`，可与官方版本同时安装
- 项目协议目录继续使用 `.trellis/`，保留任务、Spec、工作区和迁移兼容性
- 版本采用 `<上游版本>-slc.<修订号>`，当前基于 Trellis `0.6.6`
- Git 约定：`upstream` 指向官方 Trellis，`origin` 指向本发行版

### PRD 压力测试

新增独立的 `trellis-prd-grill` Skill，用于对 brainstorm 生成的 PRD 做压力测试：

- 复杂任务强制执行，轻量任务可在用户明确拒绝后跳过
- 检查目标、角色、范围、约束、依赖、失败恢复、可观测性和验收条件
- 一次只追问一个最高风险问题，并给出推荐答案和取舍
- 结果回写同一份 `prd.md`，审查记录写入 `research/prd-grill.md`
- `task.json.prd_grill` 保存 required/running/passed/skipped/stale 状态
- 使用规范化 SHA-256 摘要检测 PRD 变更；已通过的 PRD 被修改后自动失效
- `task.py start` 对已启用的 Grill 状态 fail-closed，未通过不得进入实现阶段

`trellis-brainstorm` 只负责编排和验证门禁，不在内部执行 Grill 访谈。

### Visual Companion 视觉伴侣

brainstorm 可在用户明确同意后启动本地视觉伴侣，用于线框图、架构关系、流程和方案并排比较。

```bash
slctl companion start --json
slctl companion status --json
slctl companion screen --file screen.json --json
slctl companion stop --json
```

运行时特性：

- 默认只监听 loopback；非本地绑定必须显式传入 `--allow-remote`
- 会话隔离在 `.trellis/.runtime/visual-companion/<session-id>/`
- 支持结构化画面、可点击选项、JSONL 事件、心跳和 30 分钟空闲退出
- HTML 内容统一转义，不接受页面注入的原始脚本
- 运行失败时降级为纯文本 brainstorm，不阻塞 PRD
- 普通画面和点击事件不提交 Git

只有用户确认需要长期保存的视觉材料才导出到任务目录：

```bash
slctl companion export \
  --task .trellis/tasks/<task-dir> \
  --name architecture \
  --json
```

导出结果位于 `research/visuals/`，同时生成来源元数据。

### Java + Vue 企业项目 Spec Template

模板 ID：`java-vue-enterprise`

模板从 `/Users/sunlc/my_workspace/dsp` 的通用工程实践中提炼，已排除 DSP 产品语义、私有地址、凭据和领域专属流程。基线包括：

- Java 21、Spring Boot 3、Maven 多模块
- Vue 3、Vite、Element Plus、Pinia、Vue Router、Axios、Vitest
- 后端模块边界、DTO/API 契约、异常、日志、数据库访问与测试
- 前端 API、路由、状态、组件和错误处理规范
- 跨层变更、质量检查和联调清单
- Dynamic-DS、Druid、Dubbo、MongoDB 作为可选章节

### Flink Java Streaming Spec Template

模板 ID：`flink-java-streaming`

基线为 Apache Flink 1.20 LTS、Java 11、Maven 和 DataStream API，覆盖：

- source/operator/sink 分层与稳定 Operator UID
- 事件时间、Watermark、迟到数据和空闲分区
- keyed/operator state、TTL、Checkpoint 和 Savepoint
- 反压、重启、恢复和端到端一致性
- 序列化兼容、连接器依赖和部署检查
- Test Harness、MiniCluster 与集成测试

首版不承诺覆盖 Flink 2.x、完整 Flink SQL、批处理或 CDC 平台建设。

## 使用模板

默认模板索引由独立仓库 [slc-trellis-marketplace](https://github.com/SunLLLccc/slc-trellis-marketplace) 维护。

```bash
slc-trellis init --template java-vue-enterprise -u your-name

slc-trellis init --template flink-java-streaming -u your-name
```

也可以通过 `--registry` 指定其他兼容 Trellis Marketplace：

```bash
slc-trellis init \
  --registry gh:your-org/your-marketplace \
  --template your-template \
  -u your-name
```

## 从源码开发

```bash
pnpm install
pnpm build
pnpm test
```

本地运行 CLI：

```bash
node packages/cli/bin/trellis.js --help
```

## 同步上游

```bash
pnpm sync:upstream upstream/main
pnpm build
pnpm lint
pnpm typecheck
pnpm test
```

脚本会创建独立同步分支并以不自动提交的方式合并。详细冲突审计和双版本约定见 [UPSTREAM.md](./UPSTREAM.md)。上游合并完成全量回归、现有 Trellis 项目接管和回退验证后，才能进入发行分支；不得改写已公开的发行历史。

## 上游与许可证

- 上游源码：[mindfold-ai/Trellis](https://github.com/mindfold-ai/Trellis)
- 上游文档：[docs.trytrellis.app](https://docs.trytrellis.app/)
- 本项目许可证：[AGPL-3.0-only](./LICENSE)

`slc-trellis` 保留上游 `.trellis/` 协议和大量基础实现；上述链接是理解基础功能和原始设计的权威入口。
