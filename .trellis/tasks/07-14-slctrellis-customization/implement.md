# slc-trellis Implementation Plan

## Delivery Structure

Implement through one parent task with independently verifiable child tasks. Dependencies are explicit; tree order alone does not imply execution order.

1. Distribution and upstream-sync foundation.
2. `trellis-prd-grill` Skill and Phase 1 gate.
3. Visual Companion runtime and brainstorm integration.
4. `java-vue-enterprise` marketplace template.
5. `flink-java-streaming` marketplace template.
6. Cross-repository integration, compatibility, and release verification.

## Phase A — Repository and Distribution Foundation

- [ ] Create the `slc-trellis` development branch/repository configuration with `upstream` and `origin` roles documented.
- [ ] Change npm package metadata to `slc-trellis` and expose only `slc-trellis` / `slctl` binaries.
- [ ] Centralize user-facing branding and the default marketplace URL; do not perform global find-and-replace.
- [ ] Add slc distribution metadata while preserving the upstream `.trellis/version` protocol value.
- [ ] Update help, install, upgrade, adoption, license, source, and attribution documentation.
- [ ] Add package/CLI/branding tests and prove original `.trellis/` protocol paths remain unchanged.
- [ ] Rollback point: revert branding/distribution commits without touching task data or platform templates.

## Phase B — PRD Grill

- [ ] Define the canonical `trellis-prd-grill` Skill and fixed `research/prd-grill.md` output contract.
- [ ] Extend task metadata types/readers/writers with optional `prd_grill` state while preserving unknown-field compatibility.
- [ ] Implement normalized PRD SHA-256 digest calculation and stale detection.
- [ ] Add task helpers for required/running/passed/skipped/stale transitions with complex/lightweight validation.
- [ ] Update canonical `trellis-brainstorm` to deterministically orchestrate PRD Grill and perform the final convergence pass.
- [ ] Register/distribute the new Skill through every supported platform configurator from one canonical source.
- [ ] Add unit, snapshot, integration, malformed-state, skip, and stale-PRD tests.
- [ ] Rollback point: remove the optional gate and Skill while leaving existing `prd.md` and research records intact.

## Phase C — Visual Companion

- [ ] Implement `slctl companion start/status/stop` with stable JSON output and loopback defaults.
- [ ] Implement session directory creation, heartbeat, idle timeout, idempotent stop, and orphan cleanup under `.trellis/.runtime/visual-companion/`.
- [ ] Implement HTML framing, safe content escaping, newest-screen serving, and JSONL event recording.
- [ ] Add platform lifecycle adapters without duplicating brainstorm business logic.
- [ ] Add Visual Companion consent, per-question selection, fallback, waiting-screen, and explicit export instructions to canonical brainstorm.
- [ ] Add optional export to `<task>/research/visuals/` with provenance metadata.
- [ ] Test lifecycle, ports, timeout, malformed events, HTML injection, unavailable browser, and text-only fallback.
- [ ] Rollback point: disable/remove companion commands; brainstorm continues fully in text mode.

## Phase D — Marketplace Repository

- [ ] Create `slc-trellis-marketplace` with a `version: 1` `index.json` and validation tooling.
- [ ] Add `java-vue-enterprise` using DSP evidence; generalize every rule and remove project/private assumptions.
- [ ] Add `flink-java-streaming` for Flink 1.20 LTS, Java 11, Maven, and DataStream.
- [ ] Add README/version notes, layer `index.md` files, quality checklists, and real but sanitized examples.
- [ ] Add schema, link, forbidden-content, secret, internal-URL, path, and duplicate-ID validation.
- [ ] Add temporary-project install tests for default registry, explicit registry, both templates, and `--append`.
- [ ] Pin a known-good marketplace ref for CLI release candidates.
- [ ] Rollback point: point the CLI to the previous marketplace ref; installed project specs remain user-owned.

## Phase E — Adoption and Release

- [ ] Implement dry-run adoption planning for existing Trellis projects.
- [ ] Reuse template hashes and existing backup behavior for locally modified files.
- [ ] Add pristine, customized, offline, invalid-index, and second-update-idempotency adoption tests.
- [ ] Verify rollback to compatible upstream Trellis preserves core tasks, specs, workspace, and research data.
- [ ] Run license/source/attribution validation.
- [ ] Merge an upstream tag through the sync branch as a rehearsal and record conflict hotspots.
- [ ] Publish/test a release candidate before the first `0.6.6-slc.1` stable release.

## Required Validation Commands

Exact commands must be confirmed against the final package scripts before execution. The expected baseline is:

```bash
pnpm build
pnpm lint
pnpm typecheck
pnpm test
```

Additional targeted suites must cover CLI packaging, platform template snapshots, companion integration, adoption idempotency, and marketplace install E2E. Do not invent marketplace commands; record the real repository scripts after that repository is created.

Before any commit in this GitNexus-managed repository:

```text
detect_changes(scope="compare", base_ref="main")
```

Before modifying any existing function, class, or method, run upstream impact analysis for that symbol and warn before HIGH or CRITICAL changes.

## Review Gates

- [ ] User approves final `prd.md`, `design.md`, and `implement.md`.
- [ ] Relevant `.trellis/spec/` documents are loaded before editing each layer.
- [ ] Each child task has testable acceptance criteria and its own rollback point.
- [ ] Full regression and cross-platform template tests pass.
- [ ] Marketplace install E2E and private-content scans pass.
- [ ] `detect_changes()` reports only expected symbols and flows before commit.
- [ ] Release candidate adoption and rollback smoke tests pass.
