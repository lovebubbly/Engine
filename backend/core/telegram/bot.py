import os
import asyncio
from telegram import Bot
from telegram.error import TelegramError

# 비동기 텔레그램 봇 초기화
TELEGRAM_BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")
# 봇 인스턴스는 토큰이 있을 때만 생성
engine_bot = Bot(token=TELEGRAM_BOT_TOKEN) if TELEGRAM_BOT_TOKEN else None

async def send_nag_message(chat_id: str, message: str) -> bool:
    """
    유저의 Telegram chat_id로 잔소리/푸시 메시지를 전송합니다.
    퍼포먼스 향상 및 블로킹 방지를 위해 비동기로 작동합니다.
    """
    if not engine_bot:
        print("[Engine Push] Telegram Bot Token is missing. Simulating push:")
        print(f" -> TO [{chat_id}]: {message}")
        return True # Mock 성공 처리
        
    try:
        await engine_bot.send_message(chat_id=chat_id, text=message)
        print(f"[Engine Push] Successfully sent message to {chat_id}")
        return True
    except TelegramError as e:
        print(f"[Engine Push] Failed to send message to {chat_id}: {e}")
        return False
    except Exception as e:
        print(f"[Engine Push] Unexpected error during telegram push: {e}")
        return False
