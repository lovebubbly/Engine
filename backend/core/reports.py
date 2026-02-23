from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
from typing import Any

from supabase import Client

from core.pipeline import emit_daily_pattern_if_needed


def _today_window_utc() -> tuple[str, str, date]:
    today = date.today()
    start = datetime.combine(today, datetime.min.time(), tzinfo=timezone.utc)
    end = start + timedelta(days=1)
    return start.isoformat(), end.isoformat(), today


def _safe_count(response: Any) -> int:
    try:
        return int(response.count or 0)
    except Exception:
        return 0


def build_daily_report_for_user(supabase: Client, user_id: str) -> dict[str, Any]:
    start_iso, end_iso, report_date = _today_window_utc()

    total_res = (
        supabase.table("tasks")
        .select("id", count="exact")
        .eq("user_id", user_id)
        .execute()
    )
    completed_res = (
        supabase.table("tasks")
        .select("id", count="exact")
        .eq("user_id", user_id)
        .eq("status", "done")
        .gte("completed_at", start_iso)
        .lt("completed_at", end_iso)
        .execute()
    )
    overdue_res = (
        supabase.table("tasks")
        .select("id", count="exact")
        .eq("user_id", user_id)
        .in_("status", ["pending", "todo", "in_progress"])
        .lt("due_at", datetime.now(timezone.utc).isoformat())
        .execute()
    )

    total_tasks = _safe_count(total_res)
    completed_tasks = _safe_count(completed_res)
    overdue_tasks = _safe_count(overdue_res)

    completion_rate = 0.0
    if total_tasks > 0:
        completion_rate = round((completed_tasks / total_tasks) * 100.0, 2)

    patterns = {
        "completion_rate": completion_rate,
        "overdue_tasks": overdue_tasks,
    }

    report_text = (
        f"오늘 완료 {completed_tasks}/{total_tasks} (완료율 {completion_rate}%). "
        f"지연 태스크 {overdue_tasks}개."
    )

    payload = {
        "user_id": user_id,
        "report_date": report_date.isoformat(),
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "completion_rate": completion_rate,
        "overdue_tasks": overdue_tasks,
        "patterns": patterns,
        "report_text": report_text,
    }

    upsert_res = (
        supabase.table("daily_reports")
        .upsert(payload, on_conflict="user_id,report_date")
        .execute()
    )

    emit_daily_pattern_if_needed(
        supabase,
        user_id=user_id,
        completion_rate=completion_rate,
        overdue_tasks=overdue_tasks,
    )

    if upsert_res.data:
        return upsert_res.data[0]
    return payload
