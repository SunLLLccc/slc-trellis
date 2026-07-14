# Trellis PRD Grill

Use this skill after brainstorming to pressure-test a completed `prd.md`. It is a planning quality gate, not an implementation step.

## Contract

1. Read the active task's `prd.md`, `design.md`, and repository evidence.
2. Compute a PRD digest (SHA-256 of the exact `prd.md` bytes) and record it in `task.json.prd_grill.input_digest`.
3. Challenge assumptions, failure modes, security, operations, migration, observability, rollback, data contracts, and acceptance criteria.
4. Ask one high-value question at a time, always with a recommendation and trade-off.
5. Update the planning artifacts after every resolved answer.
6. Repeat until no material unresolved risk remains.
7. Compute the final PRD digest and record `task.json.prd_grill` with `status: passed`, `input_digest`, `output_digest`, and `completed_at`.

You must not implement code, run implementation agents, or start Phase 2 while grilling the PRD.

## Freshness Gate

Before implementation, recompute the PRD digest. If it differs from `output_digest`, mark the grill result `stale` and run this skill again. Missing grill state is equivalent to `pending` for complex tasks.

Lightweight tasks may skip this gate. Complex tasks must pass it unless the user explicitly records a reasoned override in the PRD.

## Exit Criteria

- Every important assumption is confirmed, rejected, or converted into an acceptance criterion.
- Failure and rollback behavior is testable.
- Requirements map to acceptance criteria without contradictions.
- `prd_grill.status` is `passed` and its final digest matches the current PRD.
