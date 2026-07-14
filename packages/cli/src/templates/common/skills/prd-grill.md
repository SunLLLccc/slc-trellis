# Trellis PRD Grill

Use this skill to pressure-test a completed `prd.md`. It is a planning quality gate, not an implementation step.

## Start

Resolve the active task, read its PRD and repository evidence, then mark a complex review as required:

```bash
{{PYTHON_CMD}} ./.trellis/scripts/prd_grill.py require <task-dir>
```

You must not implement code, run implementation agents, create the technical design, or start Phase 2 while grilling the PRD.

## Pressure Test

Build a coverage table for goal/value, actors/permissions, scope/exclusions, constraints/invariants, dependencies/compatibility, failure/recovery, observability, and acceptance criteria. Search the repository before asking questions. Ask one highest-risk question at a time with a recommendation and trade-off, then immediately update the same `prd.md`.

Maintain `<task-dir>/research/prd-grill.md` with these headings:

- `## Coverage` — each branch and its resolved/blocking state
- `## Evidence` — repository anchors and verified facts
- `## Resolved Challenges` — decisions folded into `prd.md`
- `## Remaining Risks` — non-blocking follow-ups only
- `## User Confirmation` — explicit shared-understanding confirmation

Do not create a second requirements document. The review is an audit record; `prd.md` remains authoritative.

## Complete

Run the lossless PRD convergence pass before recording success. After the user confirms shared understanding and no high-risk branch remains, record the final PRD digest:

```bash
{{PYTHON_CMD}} ./.trellis/scripts/prd_grill.py pass <task-dir>
{{PYTHON_CMD}} ./.trellis/scripts/prd_grill.py status <task-dir> --json
```

The status command must report `passed`. If the PRD changes later it reports and persists `stale`; rerun this skill. Complex tasks cannot skip. A lightweight task may record an explicit user-declined skip with `prd_grill.py skip <task-dir> --lightweight`.
