import os
from datetime import date, datetime, time, timedelta, timezone
from typing import Any

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from supabase import Client, create_client

from core.persona_engine import generate_nag
from core.pipeline import process_unprocessed_events
from core.reports import build_daily_report_for_user
from core.telegram.bot import send_nag_message

SUPABASE_URL = os.environ.get("NEXT_PUBLIC_SUPABASE_URL", "")
SUPABASE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")


DEFAULT_CHAT_ID = os.getenv("TELEGRAM_CHAT_ID", "mock_chat_id_123")


def get_supabase() -> Client:
    return create_client(SUPABASE_URL, SUPABASE_KEY)


def _parse_time(value: Any, fallback: str) -> time:
    raw = str(value or fallback)
    if len(raw) >= 5:
        raw = raw[:5]
    try:
        h, m = raw.split(":")
        return time(int(h), int(m))
    except Exception:
        fh, fm = fallback.split(":")
        return time(int(fh), int(fm))


def _in_sleep_window(now_local: datetime, sleep_start: Any, sleep_end: Any) -> bool:
    start = _parse_time(sleep_start, "23:00")
    end = _parse_time(sleep_end, "07:00")

    now_t = now_local.time()
    if start <= end:
        return start <= now_t < end
    # Overnight window, e.g. 23:00-07:00
    return now_t >= start or now_t < end


def _load_user_settings(supabase: Client) -> list[dict[str, Any]]:
    try:
        return supabase.table("users_settings").select("*").execute().data or []
    except Exception as e:
        print(f"[Engine Push] Failed to load users_settings: {e}")
        return []


def _compute_overdue_minutes(task: dict[str, Any], now_utc: datetime) -> int:
    due_at = task.get("due_at")
    updated_at = task.get("updated_at")

    if due_at:
        try:
            due_dt = datetime.fromisoformat(str(due_at).replace("Z", "+00:00"))
            delta = now_utc - due_dt
            return max(0, int(delta.total_seconds() // 60))
        except Exception:
            pass

    if updated_at:
        try:
            updated_dt = datetime.fromisoformat(str(updated_at).replace("Z", "+00:00"))
            delta = now_utc - updated_dt
            # Consider stale active task overdue after 60 minutes.
            return max(0, int(delta.total_seconds() // 60) - 60)
        except Exception:
            pass

    return 0


def _today_sent_count(supabase: Client, user_id: str, task_id: str) -> int:
    today = date.today()
    start = datetime.combine(today, datetime.min.time(), tzinfo=timezone.utc).isoformat()
    end = (datetime.combine(today, datetime.min.time(), tzinfo=timezone.utc) + timedelta(days=1)).isoformat()

    try:
        res = (
            supabase.table("nag_logs")
            .select("id", count="exact")
            .eq("user_id", user_id)
            .eq("task_id", task_id)
            .gte("sent_at", start)
            .lt("sent_at", end)
            .execute()
        )
        return int(res.count or 0)
    except Exception:
        return 0


async def check_overdue_tasks():
    print(f"[{datetime.now().strftime('%Y-%m-%d %H:%M:%S')}] [Engine Push] Running 15-minute background check...")

    supabase = get_supabase()
    now_utc = datetime.now(timezone.utc)
    now_local = datetime.now()

    settings_rows = _load_user_settings(supabase)

    for settings in settings_rows:
        user_id_raw = settings.get("user_id")
        if not user_id_raw:
            continue
        user_id = str(user_id_raw)
        push_intensity = str(settings.get("push_intensity") or "coach")
        telegram_chat_id = str(settings.get("telegram_chat_id") or DEFAULT_CHAT_ID)

        if _in_sleep_window(now_local, settings.get("sleep_start"), settings.get("sleep_end")):
            continue

        try:
            tasks_res = (
                supabase.table("tasks")
                .select("*, goals(title)")
                .eq("user_id", user_id)
                .in_("status", ["pending", "todo", "in_progress"])
                .order("updated_at")
                .limit(20)
                .execute()
            )

            for task in tasks_res.data or []:
                overdue_mins = _compute_overdue_minutes(task, now_utc)
                if overdue_mins < 15:
                    continue

                task_id = str(task.get("id"))
                if _today_sent_count(supabase, user_id, task_id) >= 4:
                    continue

                task_title = task.get("title", "Unknown task")
                goal_data = task.get("goals", {})
                goal_title = goal_data.get("title", "Unknown goal") if isinstance(goal_data, dict) else "Unknown goal"

                message = await generate_nag(
                    intensity=push_intensity,
                    task_title=task_title,
                    source_context=f"목표: {goal_title} 달성을 위해",
                    time_overdue_mins=overdue_mins,
                )

                success = await send_nag_message(telegram_chat_id, message)
                if success:
                    try:
                        supabase.table("nag_logs").insert(
                            {
                                "user_id": user_id,
                                "task_id": task_id,
                                "message": message,
                                "intensity": push_intensity,
                            }
                        ).execute()
                    except Exception as db_e:
                        print(f"[Engine Push] Failed to insert nag_logs: {db_e}")

                # MVP: one message per user per run.
                break

        except Exception as e:
            print(f"[Engine Push] Failed to check tasks for {user_id}: {e}")


async def process_pipeline_job():
    supabase = get_supabase()
    try:
        results = process_unprocessed_events(supabase, limit=100)
        if results:
            print(f"[Engine Pipeline] Processed events: {len(results)}")
    except Exception as e:
        print(f"[Engine Pipeline] Failed to process events: {e}")


async def send_daily_report():
    print(f"[{datetime.now().strftime('%Y-%m-%d %H:%M:%S')}] [Engine Push] Sending Daily Report KST 23:00")
    supabase = get_supabase()
    settings_rows = _load_user_settings(supabase)

    for settings in settings_rows:
        user_id_raw = settings.get("user_id")
        if not user_id_raw:
            continue
        user_id = str(user_id_raw)
        chat_id = str(settings.get("telegram_chat_id") or DEFAULT_CHAT_ID)

        try:
            report = build_daily_report_for_user(supabase, user_id)
            message = str(report.get("report_text") or "오늘 리포트를 생성했습니다.")
            sent = await send_nag_message(chat_id, f"[Daily Report] {message}")
            if sent:
                supabase.table("nag_logs").insert(
                    {
                        "user_id": user_id,
                        "task_id": None,
                        "message": f"[Daily Report] {message}",
                        "intensity": "support",
                    }
                ).execute()
        except Exception as e:
            print(f"[Engine Push] Daily report failed for {user_id}: {e}")



def start_scheduler():
    scheduler = AsyncIOScheduler(timezone="Asia/Seoul")

    scheduler.add_job(check_overdue_tasks, "cron", minute="*/15", id="check_tasks_job", replace_existing=True)
    scheduler.add_job(send_daily_report, "cron", hour=23, minute=0, id="daily_report_job", replace_existing=True)
    scheduler.add_job(process_pipeline_job, "cron", minute="*/10", id="pipeline_process_job", replace_existing=True)

    scheduler.start()
    print("[Engine Push] APScheduler background daemon started.")
    return scheduler
