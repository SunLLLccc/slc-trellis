"""PRD Grill state, digest, and planning gate helpers."""

from __future__ import annotations

import hashlib
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from common.io import write_json

REVIEW_PATH = "research/prd-grill.md"
REQUIRED_REVIEW_HEADINGS = (
    "## Coverage",
    "## Evidence",
    "## Remaining Risks",
    "## User Confirmation",
)


def normalized_prd_digest(prd_path: Path) -> str:
    """Return a cross-platform digest for the logical PRD text."""
    text = prd_path.read_text(encoding="utf-8", errors="replace")
    normalized = text.replace("\r\n", "\n").replace("\r", "\n")
    if normalized and not normalized.endswith("\n"):
        normalized += "\n"
    digest = hashlib.sha256(normalized.encode("utf-8")).hexdigest()
    return f"sha256:{digest}"


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def effective_grill_state(task_dir: Path, task_data: dict[str, Any]) -> tuple[str, str | None]:
    """Return the effective state and an actionable validation error."""
    state = task_data.get("prd_grill")
    if state is None:
        return "not-configured", None
    if not isinstance(state, dict):
        return "invalid", "task.json.prd_grill must be an object"
    status = state.get("status")
    required = state.get("required")
    if not isinstance(required, bool):
        return "invalid", "task.json.prd_grill.required must be a boolean"
    if status not in {"required", "running", "passed", "skipped", "stale"}:
        return "invalid", "task.json.prd_grill.status is invalid"
    if required and status == "skipped":
        return "invalid", "a required PRD Grill cannot be skipped"
    if status == "skipped":
        return "skipped", None
    if status != "passed":
        return str(status), None
    prd_path = task_dir / "prd.md"
    if not prd_path.is_file():
        return "invalid", "prd.md is missing"
    stored_digest = state.get("prd_digest")
    if not isinstance(stored_digest, str) or stored_digest != normalized_prd_digest(prd_path):
        return "stale", "prd.md changed after the last passed PRD Grill"
    review_path = state.get("review_path")
    if review_path != REVIEW_PATH or not (task_dir / REVIEW_PATH).is_file():
        return "invalid", f"required review record is missing: {REVIEW_PATH}"
    return "passed", None


def persist_effective_state(task_dir: Path, task_json_path: Path, task_data: dict[str, Any]) -> tuple[str, str | None]:
    """Persist stale state when freshness evaluation invalidates a pass."""
    status, error = effective_grill_state(task_dir, task_data)
    state = task_data.get("prd_grill")
    if status == "stale" and isinstance(state, dict) and state.get("status") != "stale":
        state["status"] = "stale"
        state["completed_at"] = None
        write_json(task_json_path, task_data)
    return status, error


def validate_start_gate(task_dir: Path, task_data: dict[str, Any]) -> tuple[bool, str | None]:
    """Fail closed for configured grill state while preserving legacy tasks."""
    status, error = effective_grill_state(task_dir, task_data)
    if status == "not-configured":
        return True, None
    if status in {"passed", "skipped"}:
        return True, None
    return False, error or f"PRD Grill status is {status}"
