# slc-trellis Technical Design

## 1. Architecture

`slc-trellis` is a minimal-delta independent distribution of Trellis. Its public package, commands, branding, workflow extensions, and default marketplace are independent; its internal `.trellis/` protocol, task data, platform configurators, and migration model remain compatible with upstream Trellis.

The solution has two repositories:

1. `slc-trellis`: the CLI fork, canonical Skills, PRD-grill orchestration, Visual Companion runtime, migrations, compatibility logic, and release tooling.
2. `slc-trellis-marketplace`: a `version: 1` registry containing `java-vue-enterprise` and `flink-java-streaming` Spec Templates.

The fork uses an `upstream` remote for official Trellis and an `origin` remote for slc development. Upstream tags are merged into a synchronization branch, verified, then merged into the slc main branch without rewriting published history.

## 2. Distribution and Naming

- npm package: `slc-trellis`
- primary binary: `slc-trellis`
- short binary: `slctl`
- deliberately unregistered binaries: `trellis`, `tl`
- project protocol directory: `.trellis/`
- version mapping: `<upstream-version>-slc.<revision>`, for example `0.6.6-slc.1`

`.trellis/version` continues to represent the compatible upstream protocol version. A separate slc metadata field/file records the distribution version. User-facing help and documentation use `slc-trellis` branding and attribute the upstream Trellis project. Internal compatibility names are not globally renamed.

The distribution retains AGPL-3.0-only licensing, copyright notices, source availability obligations, and upstream attribution.

## 3. Phase 1 Workflow

### 3.1 `trellis-brainstorm`

The canonical brainstorm Skill remains the Phase 1 orchestrator. Existing configurators distribute one canonical body to every supported platform.

Responsibilities:

1. classify the task as lightweight or complex;
2. create and maintain the task's initial `prd.md`;
3. offer Visual Companion consent when an upcoming question is genuinely visual;
4. require `trellis-prd-grill` for complex tasks;
5. offer PRD Grill as skippable for lightweight tasks;
6. validate the PRD Grill result and detect stale results;
7. run the final PRD convergence pass;
8. permit creation/finalization of `design.md` only after the gate passes.

Auto-trigger matching is not a valid substitute for the complex-task gate. The orchestrator explicitly transitions to PRD Grill and verifies its result.

### 3.2 `trellis-prd-grill`

`trellis-prd-grill` is an independent canonical Skill, derived from the useful behavior of `grilling` without depending on external Superpowers Skills.

It reads the current `prd.md` plus repository evidence and builds a coverage model for:

- goal and user value;
- actors and permissions;
- scope and exclusions;
- constraints and invariants;
- dependencies and compatibility;
- failure modes and recovery;
- acceptance criteria and observability.

It asks one highest-risk decision question at a time, always includes a recommended answer and trade-off, and searches repository evidence instead of asking the user for discoverable facts. Each answer immediately updates the same `prd.md` and re-evaluates contradictions.

The Skill writes `research/prd-grill.md` as an audit record containing the coverage table, evidence, resolved challenges, remaining non-blocking risks, user confirmation, and the digest of the reviewed PRD. It never creates a competing requirements document.

### 3.3 Gate State

`task.json` gains an optional `prd_grill` object:

```json
{
  "prd_grill": {
    "status": "required | running | passed | skipped | stale",
    "prd_digest": "sha256:<hex>",
    "review_path": "research/prd-grill.md",
    "completed_at": "ISO-8601 timestamp or null"
  }
}
```

Rules:

- complex tasks may not use `skipped`;
- lightweight tasks may use `skipped` only after the user explicitly declines;
- `passed` requires all high-risk coverage entries resolved, testable acceptance criteria, no blocking questions, and explicit user confirmation;
- if the current normalized `prd.md` digest differs from `prd_digest`, the effective state is `stale` and the gate must be rerun;
- missing, malformed, or contradictory state fails closed as not passed.

## 4. Visual Companion

Visual Companion is an optional expression channel inside brainstorm, not a new source of product truth.

### 4.1 Interaction Contract

- Offer consent once before the first visual question.
- For every later question, use a visual only when seeing it is materially clearer than reading it.
- Requirements, scope, trade-offs, and technical decisions remain text-first.
- Terminal/user text is primary feedback; browser click events are supporting signals.
- Every accepted decision is written to `prd.md` or `design.md`; HTML and event logs never become the only record.

### 4.2 Runtime Boundary

The CLI exposes:

```text
slctl companion start
slctl companion status
slctl companion stop
```

These commands provide stable JSON output for connection details and hide platform-specific foreground/background process differences. The canonical Skill is platform-neutral; adapters only handle process lifecycle and URL-opening capability.

Temporary data lives under:

```text
.trellis/.runtime/visual-companion/<session-id>/
```

It includes server information, generated HTML, events, heartbeat, and stopped markers and is ignored by Git. User-approved durable diagrams may be explicitly exported to the active task's `research/visuals/`. Ordinary screens and raw click streams are not persisted as task artifacts.

### 4.3 Reliability and Security

- Bind to loopback by default; non-loopback binding requires explicit user action.
- Escape untrusted content in generated HTML.
- Do not put secrets, tokens, private URLs, or customer data into pages or events.
- Auto-exit after 30 minutes of inactivity; `stop` is idempotent.
- Startup, port, browser, file, or event failures produce one concise warning and fall back to text-only brainstorming.
- Runtime failure never invalidates decisions already persisted in planning artifacts.

## 5. Spec Template Marketplace

`slc-trellis-marketplace` contains:

```text
slc-trellis-marketplace/
├── index.json
└── marketplace/specs/
    ├── java-vue-enterprise/
    │   ├── README.md
    │   ├── backend/
    │   ├── frontend/
    │   ├── shared/
    │   └── guides/
    └── flink-java-streaming/
        ├── README.md
        ├── job/
        ├── connectors/
        ├── operations/
        ├── testing/
        └── guides/
```

The `path` of each `index.json` entry is relative to the repository root. Each template directory directly contains the files that should land in `.trellis/spec/`; it does not add another outer `spec/` directory.

`slc-trellis init` uses this registry by default. `--registry` overrides the source. An invalid existing `index.json`, authentication failure, or transient registry error stops installation and must not be guessed to mean direct mode. A confirmed not-found index may use the existing direct-registry behavior.

Templates are starting points owned by the installed project. Remote changes do not silently overwrite project conventions.

### 5.1 `java-vue-enterprise`

Evidence baseline: `/Users/sunlc/my_workspace/dsp`.

Required baseline:

- Java 21, Spring Boot 3, Maven multi-module;
- Vue 3, Vite, Element Plus, Pinia, Vue Router, Axios, Vitest;
- module boundaries, DTO/API contracts, error handling, logging, database access, frontend request/state/component rules, cross-layer changes, and testing/review checklists.

Dynamic-DS, Druid, Dubbo, and MongoDB are optional chapters rather than mandatory dependencies. AgentScope, Text2API, XML DSL, DSP approval/release workflows, package names, product language, secrets, internal URLs, and customer data are excluded.

### 5.2 `flink-java-streaming`

Required baseline:

- Apache Flink 1.20 LTS;
- Java 11 and Maven;
- DataStream jobs, not a full Flink SQL, batch, or CDC platform specification.

The template covers job topology and stable UIDs, source/operator/sink boundaries, configuration and serialization, event time and watermarks, keyed/operator state, checkpoint/savepoint behavior, backpressure, idempotency and delivery semantics, unit tests, operator Test Harness, MiniCluster/integration tests, packaging, deployment, recovery, and connector compatibility checks.

It does not contain Flink 2.x-only rules. Java 17 appears only as migration guidance, not as a verified baseline.

## 6. Compatibility and Migration

### 6.1 Trellis to slc-trellis

`slc-trellis update` on an existing Trellis project:

1. reads the upstream protocol version and local template hashes;
2. generates a dry-run plan of additions, updates, conflicts, and preserved files;
3. requires confirmation for state-changing adoption;
4. backs up locally modified files that will be replaced;
5. installs slc Skills, runtime support, metadata, and branding-safe platform files;
6. runs cleanly a second time with no additional changes.

No task, workspace, spec, or research data is deleted during adoption.

### 6.2 slc-trellis to Trellis

Core `.trellis/tasks/`, `.trellis/spec/`, and `.trellis/workspace/` remain readable by compatible upstream versions. Before rollback, slc reports the loss of PRD Grill enforcement and Visual Companion behavior. Upstream is not expected to execute unknown slc extension state, but it must not require deletion of user planning data.

## 7. Error Handling

- malformed PRD Grill state: fail closed and request review;
- stale PRD digest: mark/recompute as stale and rerun the gate;
- Visual Companion failure: warn once and continue in text mode;
- invalid marketplace index: abort without direct-mode guessing;
- adoption conflict: preserve a backup and require an explicit choice;
- upstream synchronization conflict: resolve on the sync branch and block release until the default regression suite passes.

## 8. Verification Strategy

### Unit tests

- PRD digest normalization and stale detection;
- gate state transitions and complex/lightweight invariants;
- coverage-record validation;
- HTML escaping, session lifecycle, timeout, and idempotent stop;
- package/command/brand constants and registry schema validation.

### Template/configurator tests

- all platform outputs contain semantically identical canonical brainstorm and PRD Grill Skills;
- intended user-facing CLI branding is slc-specific;
- compatibility paths remain `.trellis/`;
- template snapshot and generated-file hash behavior remains deterministic.

### Integration tests

- complex task: draft PRD → required grill → passed → design allowed;
- complex task cannot skip;
- lightweight task can run or explicitly skip;
- changed PRD invalidates a prior pass;
- companion start/status/stop and text fallback;
- pristine and locally customized Trellis project adoption;
- second update after adoption is idempotent.

### Marketplace end-to-end tests

- validate index schema, unique IDs, types, tags, and paths;
- install both templates into temporary projects;
- verify no `.trellis/spec/spec/` nesting;
- validate every `index.md` link;
- scan for secrets, internal URLs, DSP package/product terms, and private data;
- verify `--append` preserves existing project files;
- exercise unreachable, invalid-index, authentication, and directory-escape failures.

## 9. Release and Rollback

Release path:

```text
upstream tag → sync branch → conflict audit → full regression
→ slc release candidate → adoption smoke test → 0.6.6-slc.1
```

Release blockers include upstream regression failures, cross-platform Skill drift, non-idempotent adoption, malformed/private marketplace content, incorrect install paths, or missing AGPL/attribution files.

Rollback is performed by republishing the last known-good slc package version and marketplace Git ref. Project data is not automatically downgraded or deleted. Any migration that cannot be safely reversed must be additive and ignored by upstream rather than rewriting core task data.
