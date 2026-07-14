#!/usr/bin/env python3
"""Manage the PRD Grill gate for a Trellis task."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from common.io import read_json, write_json
from common.paths import FILE_TASK_JSON, get_repo_root
from common.prd_grill import REQUIRED_REVIEW_HEADINGS, REVIEW_PATH, normalized_prd_digest, persist_effective_state, utc_now
from common.task_utils import resolve_task_dir


def load_task(task_input: str) -> tuple[Path, Path, dict] | None:
    task_dir = resolve_task_dir(task_input, get_repo_root())
    task_json_path = task_dir / FILE_TASK_JSON
    data = read_json(task_json_path) if task_json_path.is_file() else None
    if not task_dir.is_dir() or not isinstance(data, dict):
        print(f"Error: invalid task directory: {task_input}", file=sys.stderr)
        return None
    return task_dir, task_json_path, data


def write_state(task_json_path: Path, data: dict, state: dict) -> int:
    data["prd_grill"] = state
    if not write_json(task_json_path, data):
        print("Error: failed to write task.json", file=sys.stderr)
        return 1
    return 0


def cmd_require(args: argparse.Namespace) -> int:
    loaded = load_task(args.task)
    if loaded is None:
        return 1
    _, task_json_path, data = loaded
    return write_state(task_json_path, data, {"required": True, "status": "required", "prd_digest": None, "review_path": REVIEW_PATH, "completed_at": None})


def cmd_skip(args: argparse.Namespace) -> int:
    loaded = load_task(args.task)
    if loaded is None:
        return 1
    _, task_json_path, data = loaded
    current = data.get("prd_grill")
    if isinstance(current, dict) and current.get("required") is True:
        print("Error: a required PRD Grill cannot be skipped", file=sys.stderr)
        return 1
    if not args.lightweight:
        print("Error: --lightweight is required to record an explicit skip", file=sys.stderr)
        return 1
    return write_state(task_json_path, data, {"required": False, "status": "skipped", "prd_digest": None, "review_path": REVIEW_PATH, "completed_at": utc_now()})


def cmd_pass(args: argparse.Namespace) -> int:
    loaded = load_task(args.task)
    if loaded is None:
        return 1
    task_dir, task_json_path, data = loaded
    prd_path = task_dir / "prd.md"
    review_path = task_dir / REVIEW_PATH
    if not prd_path.is_file() or not review_path.is_file():
        print(f"Error: prd.md and {REVIEW_PATH} are required", file=sys.stderr)
        return 1
    review = review_path.read_text(encoding="utf-8", errors="replace")
    missing = [heading for heading in REQUIRED_REVIEW_HEADINGS if heading not in review]
    if missing:
        print(f"Error: review record is missing headings: {', '.join(missing)}", file=sys.stderr)
        return 1
    current = data.get("prd_grill")
    required = isinstance(current, dict) and current.get("required") is True
    return write_state(task_json_path, data, {"required": required, "status": "passed", "prd_digest": normalized_prd_digest(prd_path), "review_path": REVIEW_PATH, "completed_at": utc_now()})


def cmd_status(args: argparse.Namespace) -> int:
    loaded = load_task(args.task)
    if loaded is None:
        return 1
    task_dir, task_json_path, data = loaded
    status, error = persist_effective_state(task_dir, task_json_path, data)
    output = {"status": status, "error": error, "prd_grill": data.get("prd_grill")}
    print(json.dumps(output, ensure_ascii=False) if args.json else f"PRD Grill: {status}")
    return 0 if status in {"passed", "skipped", "not-configured"} else 1


def main() -> int:
    parser = argparse.ArgumentParser(description="Manage PRD Grill task state")
    subparsers = parser.add_subparsers(dest="command", required=True)
    for name, handler in (("require", cmd_require), ("pass", cmd_pass)):
        sub = subparsers.add_parser(name)
        sub.add_argument("task")
        sub.set_defaults(handler=handler)
    skip = subparsers.add_parser("skip")
    skip.add_argument("task")
    skip.add_argument("--lightweight", action="store_true")
    skip.set_defaults(handler=cmd_skip)
    status = subparsers.add_parser("status")
    status.add_argument("task")
    status.add_argument("--json", action="store_true")
    status.set_defaults(handler=cmd_status)
    args = parser.parse_args()
    return int(args.handler(args))


if __name__ == "__main__":
    raise SystemExit(main())
