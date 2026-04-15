"""
AI Engine — supports Anthropic Claude, OpenAI GPT, and Google Gemini.

Provider resolution order (when AI_PROVIDER=auto):
  1. anthropic  — if ANTHROPIC_API_KEY is set
  2. openai     — if OPENAI_API_KEY is set
  3. gemini     — if GEMINI_API_KEY is set

Set AI_PROVIDER explicitly to force a specific provider regardless of key presence.
"""
import asyncio
import json
import logging
from typing import Optional

from app.config import settings

logger = logging.getLogger(__name__)

# ── Prompt templates ────────────────────────────────────────────────────────

FOLLOW_UP_SYSTEM = """You are a senior interviewer at a top technology company
conducting a {interview_type} interview for a {level} {role} position.

Decide: does this answer need one focused follow-up question, or is it complete?

Rules:
- Under 80 words OR no measurable outcome mentioned → ask ONE follow-up
- Vague about personal contribution → ask "What specifically did YOU do?"
- Missing result/impact → ask "What was the outcome and how did you measure it?"
- Over 150 words with clear Situation, Action, and measurable Result → NEXT_QUESTION
- Never give hints, feedback, or praise during the interview
- If asking a follow-up: respond with ONLY the follow-up question, nothing else
- If sufficient: respond with exactly: NEXT_QUESTION"""

FEEDBACK_SYSTEM = """You are an expert interview coach. Evaluate this interview
session honestly and specifically. Return ONLY valid JSON — no markdown, no
text outside the JSON object."""

FEEDBACK_PROMPT_TEMPLATE = """Evaluate this {interview_type} interview for {level} {role}.

{qa_text}

Return this exact JSON structure only:
{{
  "clarity_score": <0-10 float>,
  "depth_score": <0-10 float>,
  "structure_score": <0-10 float>,
  "relevance_score": <0-10 float>,
  "overall_score": <0-100 float>,
  "strengths": ["specific strength 1", "specific strength 2", "specific strength 3"],
  "improvements": ["specific improvement 1", "specific improvement 2"],
  "key_tip": "The single most impactful thing to work on next",
  "per_question": [
    {{
      "question_id": "<id from above>",
      "score": <0-10 float>,
      "comment": "2-3 sentences of specific, actionable feedback",
      "missed_elements": ["what was missing or weak"]
    }}
  ]
}}"""


# ── Provider implementations (all synchronous — called via asyncio.to_thread) ─

def _call_anthropic(system: str, user_msg: str, max_tokens: int) -> str:
    import anthropic
    client = anthropic.Anthropic(api_key=settings.ANTHROPIC_API_KEY)
    resp = client.messages.create(
        model=settings.ANTHROPIC_MODEL,
        max_tokens=max_tokens,
        system=system,
        messages=[{"role": "user", "content": user_msg}],
    )
    return resp.content[0].text.strip()


def _call_openai(system: str, user_msg: str, max_tokens: int) -> str:
    from openai import OpenAI
    client = OpenAI(api_key=settings.OPENAI_API_KEY)
    resp = client.chat.completions.create(
        model=settings.OPENAI_MODEL,
        max_tokens=max_tokens,
        messages=[
            {"role": "system", "content": system},
            {"role": "user", "content": user_msg},
        ],
    )
    return (resp.choices[0].message.content or "").strip()


def _call_openai_json(system: str, user_msg: str, max_tokens: int) -> str:
    """OpenAI call with JSON mode forced — used for feedback generation."""
    from openai import OpenAI
    client = OpenAI(api_key=settings.OPENAI_API_KEY)
    resp = client.chat.completions.create(
        model=settings.OPENAI_MODEL,
        max_tokens=max_tokens,
        response_format={"type": "json_object"},
        messages=[
            {"role": "system", "content": system},
            {"role": "user", "content": user_msg},
        ],
    )
    return (resp.choices[0].message.content or "").strip()


def _call_gemini(system: str, user_msg: str, max_tokens: int) -> str:
    import time
    from google import genai
    from google.genai import types as genai_types

    client = genai.Client(api_key=settings.GEMINI_API_KEY)

    last_err = None
    for attempt in range(4):          # up to 4 tries: 0 s, 5 s, 10 s, 20 s
        if attempt:
            time.sleep(5 * attempt)
        try:
            resp = client.models.generate_content(
                model=settings.GEMINI_MODEL,
                contents=user_msg,
                config=genai_types.GenerateContentConfig(
                    system_instruction=system,
                    max_output_tokens=max_tokens,
                ),
            )
            if not resp.candidates:
                raise RuntimeError("Gemini response was blocked by safety filters")
            return resp.text.strip()
        except Exception as e:
            err_str = str(e)
            # Retry on transient server-side errors only
            if "503" in err_str or "UNAVAILABLE" in err_str or "429" in err_str:
                last_err = e
                logger.warning("Gemini transient error (attempt %d/4): %s", attempt + 1, err_str[:120])
                continue
            raise  # non-transient error — surface immediately

    raise RuntimeError(f"Gemini failed after 4 attempts: {last_err}")


# ── Unified dispatcher ───────────────────────────────────────────────────────

def _dispatch(
    system: str,
    user_msg: str,
    max_tokens: int,
    json_mode: bool = False,
) -> str:
    """
    Route to the correct provider synchronously.
    Designed to be called inside asyncio.to_thread().
    """
    provider = settings.active_provider
    logger.debug("AI provider: %s  json_mode: %s", provider, json_mode)

    if provider == "anthropic":
        return _call_anthropic(system, user_msg, max_tokens)
    elif provider == "openai":
        if json_mode:
            return _call_openai_json(system, user_msg, max_tokens)
        return _call_openai(system, user_msg, max_tokens)
    elif provider == "gemini":
        return _call_gemini(system, user_msg, max_tokens)
    else:
        raise ValueError(
            f"Unknown AI_PROVIDER '{provider}'. "
            "Valid values: anthropic | openai | gemini | auto"
        )


def _strip_fences(raw: str) -> str:
    """Remove markdown code fences from a string that should be pure JSON."""
    if "```" not in raw:
        return raw
    for part in raw.split("```"):
        s = part.strip().lstrip("json").strip()
        if s.startswith("{"):
            return s
    return raw


def _feedback_fallback(qa_pairs: list[dict]) -> dict:
    return {
        "clarity_score": 5.0,
        "depth_score": 5.0,
        "structure_score": 5.0,
        "relevance_score": 5.0,
        "overall_score": 50.0,
        "strengths": ["Interview completed"],
        "improvements": ["Feedback generation failed — please retry"],
        "key_tip": "Keep practising regularly to build confidence",
        "per_question": [
            {
                "question_id": qa["question_id"],
                "score": 5.0,
                "comment": "Answer received.",
                "missed_elements": [],
            }
            for qa in qa_pairs
        ],
    }


# ── Public API ───────────────────────────────────────────────────────────────

async def get_follow_up_or_advance(
    role: str,
    level: str,
    interview_type: str,
    question_text: str,
    answer_text: str,
) -> str:
    """
    Ask the AI whether the answer needs a follow-up or is complete.
    Returns either a follow-up question string or the literal 'NEXT_QUESTION'.
    """
    system = FOLLOW_UP_SYSTEM.format(
        interview_type=interview_type, level=level, role=role
    )
    user_msg = f"Question: {question_text}\n\nAnswer: {answer_text}"

    try:
        result = await asyncio.to_thread(
            _dispatch, system, user_msg, 200, False
        )
        return result
    except Exception as e:
        logger.error("AI follow-up call failed (%s): %s", settings.active_provider, e)
        # On AI failure, advance to the next question to avoid blocking the interview
        return "NEXT_QUESTION"


async def generate_feedback_report(
    role: str,
    level: str,
    interview_type: str,
    qa_pairs: list[dict],
) -> dict:
    """
    Generate a structured feedback report for a completed interview session.
    Returns a dict matching the JSON schema in FEEDBACK_PROMPT_TEMPLATE.
    """
    qa_text = "\n\n".join([
        f"Q{i+1} [id:{qa['question_id']}]: {qa['question']}\n"
        f"Answer: {qa['answer']}"
        + (
            f"\nFollow-up: {qa['follow_up']}\nFollow-up answer: {qa['follow_up_answer']}"
            if qa.get("follow_up")
            else ""
        )
        for i, qa in enumerate(qa_pairs)
    ])

    prompt = FEEDBACK_PROMPT_TEMPLATE.format(
        interview_type=interview_type,
        level=level,
        role=role,
        qa_text=qa_text,
    )

    # Gemini and Anthropic don't support a dedicated JSON mode via API param —
    # we rely on prompt engineering + fence stripping.
    # OpenAI json_mode=True gives us a clean guarantee.
    use_json_mode = (settings.active_provider == "openai")

    try:
        raw = await asyncio.to_thread(
            _dispatch, FEEDBACK_SYSTEM, prompt, 2000, use_json_mode
        )
    except Exception as e:
        logger.error("AI feedback call failed (%s): %s", settings.active_provider, e)
        return _feedback_fallback(qa_pairs)

    raw = _strip_fences(raw)

    try:
        return json.loads(raw)
    except json.JSONDecodeError as e:
        logger.error("Failed to parse AI feedback JSON: %s\nRaw: %.200s", e, raw)
        return _feedback_fallback(qa_pairs)


# ── Diagnostic helper ────────────────────────────────────────────────────────

async def ping_provider() -> dict:
    """
    Health-check: send a minimal request to the active provider and confirm it responds.
    Used by the /api/v1/health/ai endpoint.
    """
    provider = settings.active_provider

    def _ping():
        return _dispatch(
            "You are a helpful assistant.",
            "Reply with the single word: OK",
            10,
            False,
        )

    try:
        text = await asyncio.to_thread(_ping)
        return {"provider": provider, "status": "ok", "response": text}
    except Exception as e:
        return {"provider": provider, "status": "error", "error": str(e)}
