from __future__ import annotations

from datetime import date
from typing import Any

from supabase import Client

VALID_EVENT_TYPES = {
    "idea_promoted",
    "tasks_created",
    "daily_plan_ready",
    "task_completed",
    "pattern_detected",
    "plan_adjusted",
}


def emit_pipeline_event(
    supabase: Client,
    *,
    event_type: str,
    source_module: str,
    target_module: str,
    payload: dict[str, Any],
) -> dict[str, Any] | None:
    if event_type not in VALID_EVENT_TYPES:
        raise ValueError(f"Unsupported event_type: {event_type}")

    data = {
        "event_type": event_type,
        "source_module": source_module,
        "target_module": target_module,
        "payload": payload,
    }
    try:
        res = supabase.table("pipeline_events").insert(data).execute()
        if res.data:
            return res.data[0]
    except Exception as e:
        print(f"[Engine] Failed to emit pipeline event {event_type}: {e}")
    return None


def list_pipeline_events(
    supabase: Client,
    *,
    user_id: str | None = None,
    processed: bool | None = None,
    limit: int = 50,
) -> list[dict[str, Any]]:
    bounded = max(1, min(limit, 200))
    query = supabase.table("pipeline_events").select("*").order("created_at", desc=True).limit(bounded)

    if processed is not None:
        query = query.eq("processed", processed)

    rows = query.execute().data or []
    if not user_id:
        return rows

    filtered: list[dict[str, Any]] = []
    for row in rows:
        payload = row.get("payload")
        if isinstance(payload, dict) and str(payload.get("user_id") or "") == user_id:
            filtered.append(row)
    return filtered


def _average_estimation_ratio(rows: list[dict[str, Any]]) -> float | None:
    ratios: list[float] = []
    for row in rows:
        estimated = row.get("estimated_minutes")
        actual = row.get("actual_minutes")
        if not estimated or not actual:
            continue
        try:
            estimated_val = float(estimated)
            actual_val = float(actual)
        except Exception:
            continue
        if estimated_val <= 0 or actual_val <= 0:
            continue
        ratios.append(actual_val / estimated_val)

    if not ratios:
        return None
    return sum(ratios) / len(ratios)


def process_pipeline_event(supabase: Client, event: dict[str, Any]) -> dict[str, Any]:
    event_type = str(event.get("event_type") or "")
    payload = event.get("payload") if isinstance(event.get("payload"), dict) else {}
    user_id = str(payload.get("user_id") or "")

    result: dict[str, Any] = {
        "event_id": event.get("id"),
        "event_type": event_type,
        "processed": False,
        "actions": [],
    }

    if event_type == "task_completed" and user_id:
        avg_ratio = None
        try:
            tasks_res = (
                supabase.table("tasks")
                .select("estimated_minutes,actual_minutes,status")
                .eq("user_id", user_id)
                .eq("status", "done")
                .execute()
            )
            avg_ratio = _average_estimation_ratio(tasks_res.data or [])
        except Exception:
            # Backward compatibility for DBs without actual_minutes.
            avg_ratio = None
        if avg_ratio is not None:
            result["actions"].append({"avg_estimation_ratio": round(avg_ratio, 3)})
            if avg_ratio >= 1.2 or avg_ratio <= 0.8:
                multiplier = round(avg_ratio, 2)
                emit_pipeline_event(
                    supabase,
                    event_type="plan_adjusted",
                    source_module="push",
                    target_module="planner",
                    payload={
                        "user_id": user_id,
                        "reason": "estimation_drift",
                        "recommended_multiplier": multiplier,
                        "origin_event_id": event.get("id"),
                    },
                )
                result["actions"].append({"plan_adjustment_emitted": multiplier})

    if event_type == "pattern_detected" and user_id:
        emit_pipeline_event(
            supabase,
            event_type="plan_adjusted",
            source_module="push",
            target_module="planner",
            payload={
                "user_id": user_id,
                "reason": "pattern_detected",
                "origin_event_id": event.get("id"),
                "pattern": payload,
            },
        )
        result["actions"].append({"plan_adjustment_emitted": "pattern"})

    # Mark processed even if no additional action needed.
    supabase.table("pipeline_events").update({"processed": True}).eq("id", event.get("id")).execute()
    result["processed"] = True
    return result


def process_unprocessed_events(
    supabase: Client,
    *,
    user_id: str | None = None,
    limit: int = 50,
) -> list[dict[str, Any]]:
    rows = list_pipeline_events(supabase, user_id=user_id, processed=False, limit=limit)
    processed_results: list[dict[str, Any]] = []
    for row in rows:
        try:
            processed_results.append(process_pipeline_event(supabase, row))
        except Exception as e:
            processed_results.append(
                {
                    "event_id": row.get("id"),
                    "event_type": row.get("event_type"),
                    "processed": False,
                    "error": str(e),
                }
            )
    return processed_results


def emit_daily_pattern_if_needed(
    supabase: Client,
    *,
    user_id: str,
    completion_rate: float,
    overdue_tasks: int,
) -> None:
    if completion_rate < 40.0 or overdue_tasks > 0:
        emit_pipeline_event(
            supabase,
            event_type="pattern_detected",
            source_module="push",
            target_module="planner",
            payload={
                "user_id": user_id,
                "date": date.today().isoformat(),
                "completion_rate": round(completion_rate, 2),
                "overdue_tasks": overdue_tasks,
            },
        )
