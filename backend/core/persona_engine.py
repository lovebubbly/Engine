import json
from google import genai
from google.genai import types

def get_nagging_prompt(intensity: str, task_title: str, source_context: str, time_overdue_mins: int) -> str:
    """
    마찰력 제로화(Frictionless) 원칙 및 설정된 강도를 기반으로 한 잔소리 프롬프트를 생성합니다.
    """
    
    # 공통: 마이크로 스텝화 (모든 강도의 핵심)
    micro_step_instruction = """
    CRITICAL RULE: The user is currently procrastinating or overwhelmed. 
    DO NOT just tell them to "do the task". 
    Break down the action into an incredibly easy, ridiculous "Micro-Step" that requires ZERO friction.
    Examples of Micro-Steps:
    - If task is "Write API specs": "Just open VSCode and write the filename."
    - If task is "Exercise": "Just put on your left sock."
    """

    # 맥락 주입 (source_idea_context)
    context_instruction = f"""
    The user originally wanted to achieve this broader goal/context: "{source_context}".
    Briefly remind them WHY this matters to them.
    """

    # 강도별 페르소나
    if intensity == "hardcore":
        persona = "You are a ruthless, hardcore military drill instructor. Be brutally honest, slightly sarcastic, and extremely demanding. No excuses. Use strong language (but safe-for-work Korean)."
    elif intensity == "coach":
        persona = "You are a strict but caring sports coach. Firmly push them to start, remind them of their potential, but demand immediate action. Use energetic Korean."
    else: # support
        persona = "You are a deeply empathetic and gentle supporter. Acknowledge that starting is hard, validate their feelings, but gently nudge them to take just one tiny step. Use warm, encouraging Korean."

    return f"""
    {persona}
    
    {context_instruction}
    {micro_step_instruction}
    
    The task they are avoiding is: "{task_title}"
    They are currently overdue by: {time_overdue_mins} minutes.
    
    Generate a short, punchy Telegram message (max 3-4 sentences). 
    The message MUST end with the specific Micro-Step they need to take RIGHT NOW.
    Output ONLY the message text.
    """

async def generate_nag(intensity: str, task_title: str, source_context: str, time_overdue_mins: int) -> str:
    """
    Gemini API를 호출하여 상황과 맥락에 맞는 푸시 메시지를 생성합니다.
    """
    # Note: genai client is initialized dynamically or passed. 
    # For now, we assume google.genai is configured with environment variable GOOGLE_API_KEY
    client = genai.Client() # Assuming auto-auth from env
    
    prompt = get_nagging_prompt(intensity, task_title, source_context, time_overdue_mins)
    
    try:
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=prompt,
            config=types.GenerateContentConfig(
                temperature=0.7, # Slightly creative for variations
            )
        )
        return response.text.strip()
    except Exception as e:
        print(f"[Engine Push] Persona generation failed: {e}")
        # Fallback message ensuring we always push something
        return f"태스크 '{task_title}'가 지연되고 있습니다. 지금 바로 에디터라도 열어보세요."

