# slc-trellis 独立发行版

## Goal

基于 Trellis 二次开发并形成名为 `slc-trellis` 的可维护独立发行版，使需求澄清阶段具备 PRD 压力测试与可选视觉表达能力，并提供两套可复用的 Java 技术栈 Spec Template。

## Background

- 当前基线是 Trellis `0.6.6`，CLI npm 包为 `@mindfoldhq/trellis`，命令为 `trellis` / `tl`。
- Trellis 的 Phase 1 以 `trellis-brainstorm` 生成和收敛 `prd.md`；复杂任务还需 `design.md` 与 `implement.md`。
- 官方自定义 Skill 机制要求以 `SKILL.md` 文件夹交付，并为各支持平台写入对应目录；Codex 还会同步到 `.agents/skills/`。
- 官方 Spec Template Marketplace 通过 registry 下的 `index.json` 发布 `type: "spec"` 模板，模板内容直接安装到目标项目的 `.trellis/spec/`。
- Java + Vue 模板以 `/Users/sunlc/my_workspace/dsp` 为事实基准，但最终模板必须去除私有信息和仅属于该项目的产品假设。
- 用户明确要求：PRD 压力测试只集成 `grill-me` 的能力，不在本次需求分析中运行该 Skill。
- `slc-trellis` 采用可持续同步 Trellis 上游的独立发行形态；定制应集中在明确扩展点，避免无必要的全局重命名和深度分叉。

## Requirements

### R1. PRD 压力测试

- 在 `trellis-brainstorm` 产出初版 PRD 后增加压力测试阶段。
- 压力测试复用 `grill-me` 的核心问询能力，用于发现矛盾、遗漏、模糊边界、不可验证验收条件和隐含假设。
- 压力测试结果应回写并收敛 Trellis 任务的 `prd.md`，不能形成互相竞争的第二份 PRD。
- 复杂任务必须通过压力测试门禁后才能进入技术设计；轻量任务由 AI 推荐是否执行，并允许用户跳过。
- “通过”意味着关键质疑已得到回答、PRD 已回写修订且不存在阻塞性的未决问题，而不是仅执行一次问答。
- 压力测试采用覆盖驱动，不设置固定问题数量或固定轮数。
- 初版 PRD 应被分解为目标、角色、范围、约束、依赖、失败场景和验收标准等决策分支；每轮只处理当前最高风险的一个分支。
- 仓库可回答的事实必须先查证；用户只负责产品意图、偏好、范围和风险决策。
- 每次回答后立即回写 PRD 并重新检查矛盾；低风险非阻塞问题可以记录为后续项。
- 复杂任务只有在高风险分支已处理、验收条件可测试、无阻塞问题，且用户确认已达成共同理解后才通过。
- 新增独立的规范版 `trellis-prd-grill` Skill；它不依赖用户安装或调用外部 `grill-me` / `grilling` Skill。
- `trellis-prd-grill` 负责读取当前任务 PRD 与仓库证据、维护覆盖表、逐题压力测试、回写同一份 `prd.md`，并生成结构化审查记录 `research/prd-grill.md`。
- `trellis-brainstorm` 负责确定性编排：初版 PRD 完成后，复杂任务必须进入 `trellis-prd-grill`；轻量任务允许用户跳过；未取得有效完成状态时不得进入 `design.md`。
- Skill 自动匹配只能用于用户主动要求复审已有 PRD，不能作为复杂任务门禁的唯一触发机制。
- 压力测试通过后，由 `trellis-brainstorm` 执行最终 PRD convergence，确保仍以 `prd.md` 为单一需求真源。

### R2. Visual Companion

- 为 `trellis-brainstorm` 增加可选的 Visual Companion 能力。
- 仅在视觉表达优于纯文本时使用，例如架构图、流程图、布局或方案的并排比较；普通范围和技术决策仍使用文字问答。
- 使用前必须征得用户同意；拒绝后应能完整走纯文本 brainstorm 流程。
- 维护单一规范版 `trellis-brainstorm` Skill，并通过 Trellis 既有 configurator 分发到全部支持平台，不维护 Codex/Claude 等平台专属的 brainstorm 分支。
- 平台差异仅由 Visual Companion 的运行时启动适配处理；本地服务、文件写入或浏览器能力不可用时统一降级为纯文本，不阻塞 PRD 流程。
- 临时服务状态、交互事件和页面文件存放于 `.trellis/.runtime/visual-companion/<session-id>/`，默认不提交 Git。
- 只有经用户确认具有长期价值的架构图、流程图或方案对比才导出到当前任务的 `research/visuals/` 并作为设计证据提交。
- 普通澄清页面与原始点击事件不进入任务产物；服务停止或超时不得丢失已经回写到 PRD 的决定。
- 不使用 `.superpowers/` 路径，避免形成对 Superpowers 的运行时依赖。

### R3. Java + Vue Spec Template

- 从 DSP 项目提炼常见 Java + Vue 工程规范模板。
- 模板稳定 id 定为 `java-vue-enterprise`。
- 核心技术基线为 Java 21、Spring Boot 3、Maven 多模块，以及 Vue 3、Vite、Element Plus、Pinia、Vue Router、Axios、Vitest。
- 模板应覆盖经源码验证的目录边界、后端、前端、跨层契约、测试与质量检查约定。
- 保留 DSP 中可复用的模块边界、DTO/API 契约、异常处理、日志、数据库访问、前后端联调和测试规范。
- Dynamic-DS、Druid、Dubbo、MongoDB 等作为可选章节，不作为所有使用者必须采用的依赖。
- 排除 AgentScope、Text2API、XML DSL、DSP 审批发布流程等产品或领域专属内容。
- 模板必须删除 Secret、内部 URL、客户数据及 DSP 独有的产品语义。

### R4. Flink Java Spec Template

- 提供面向常见 Flink Java 项目的工程规范模板。
- 模板稳定 id 定为 `flink-java-streaming`，首版基线为 Apache Flink 1.20 LTS。
- Java 运行与编译基线为 Java 11；规范和示例不得依赖高于 Java 11 的语言特性。
- Java 17 仅记录迁移注意事项，不属于首版验证基线。
- 首版聚焦 DataStream 流处理作业，不同时承诺完整覆盖 Flink SQL、批处理或 CDC 平台建设。
- 模板应覆盖项目结构、作业边界、配置与序列化、状态与时间语义、测试、发布和运维检查等适用主题。
- 模板应覆盖 source/operator/sink 分层、事件时间与 watermark、状态与 checkpoint、反压、幂等/一致性、Test Harness、集成测试、打包部署及升级检查。
- 不混入 Flink 2.x 专属规则；若未来需要 2.x，应发布独立模板版本，避免同一规范包含冲突规则。

### R5. Marketplace Distribution

- 两套模板发布在独立的 `slc-trellis-marketplace` 仓库，不放入 CLI fork 主仓库。
- `slc-trellis init` 默认读取 `slc-trellis-marketplace`；用户可直接使用 `--template <id>`，同时保留 `--registry` 覆盖默认来源。
- 两套模板均通过符合官方 `version: 1` 合约的 marketplace `index.json` 注册。
- 模板具有稳定 `id`、清晰描述、标签与相对仓库根目录的正确 `path`。
- 支持使用 `slc-trellis init --template <id>` 或 `slc-trellis init --registry ... --template <id>` 安装，并验证安装后的目录不会多嵌套一层 `spec/`。
- marketplace 不可达时必须明确报错或允许用户选择空白模板，不得静默安装来源不明或过期的内容。
- 模板独立版本化和验证；模板更新不要求重新发布 CLI。

### R6. Independent Distribution and Upstream Sync

- 产品与发行名称统一为 `slc-trellis`。
- 作为独立发行版交付，不依赖用户先安装原版 Trellis。
- npm 公共包名为 `slc-trellis`；主 CLI 命令为 `slc-trellis`，短命令为 `slctl`。
- 不注册 `trellis` 或 `tl`，允许与原版 Trellis 同机安装且不发生二进制冲突。
- 生成到目标项目中的协议和运行目录继续使用 `.trellis/`，不全量更名为 `.slc-trellis/`。
- 用户可见的帮助、标题与安装文档使用 `slc-trellis` 品牌，并注明基于 Trellis；内部兼容路径保留 Trellis 命名。
- 保留与 Trellis 上游结构的可比较性，定制差异集中、可审计，并定义定期同步与冲突处理策略。
- Git `upstream` 指向官方 Trellis，`origin` 指向 `slc-trellis`；官方 release/tag 先合并到同步分支，验证后再进入主分支，不改写公开发行历史。
- npm 版本采用 `<trellis-version>-slc.<n>` 映射形式，例如基于 `0.6.6` 的首个发行版为 `0.6.6-slc.1`。
- `.trellis/version` 继续表达兼容的上游协议版本，另存 slc 发行版本元数据，避免原版迁移逻辑误判。
- 已有 Trellis 项目可由 `slc-trellis update` 接管，但必须先展示变更计划并备份将被覆盖的定制文件。
- 回退到原版时保证 `.trellis/` 核心任务与 Spec 数据可读；不承诺原版继续执行或理解 `trellis-prd-grill`、Visual Companion 等扩展状态。

## Constraints

- 本阶段只做需求与设计，不运行 `grill-me`，不实现代码或模板。
- 优先保持 Trellis 现有任务生命周期和单一 PRD 真源。
- 已确定采用可持续同步上游的独立发行版，并确定 npm、CLI 与项目内协议目录的命名边界。
- 基线项目采用 AGPL-3.0-only；独立发行版必须保留许可证、版权和上游归属说明，并遵守相应分发义务。

## Acceptance Criteria

- [x] 已明确 `slc-trellis` 是可持续同步 Trellis 上游的独立发行版。
- [x] 已明确 npm 包、CLI 命令和生成文件品牌边界。
- [x] 已明确上游同步、原版项目接管和回退策略。
- [x] PRD 压力测试在流程中的入口、退出条件、产物回写规则和跳过策略均可测试。
- [x] Visual Companion 的授权、逐问题判定、降级和会话清理规则均有明确设计。
- [x] Java + Vue 模板的内容范围由 DSP 源码证据支持，且已完成私有/项目特定信息清理规则设计。
- [x] Flink Java 模板的基准来源、支持版本范围和内容边界已明确。
- [x] 两套模板均符合官方 marketplace index 与目录合约，并定义安装验证方式。
- [x] 复杂任务的 `prd.md`、`design.md` 和 `implement.md` 均经用户审阅后才进入实现。
