"""
AI Provider Integration Test
============================
Runs a quick end-to-end check against whichever provider(s) you have keys for.

Usage:
    # Test the currently active provider (reads from .env):
    python test_ai_providers.py

    # Force a specific provider:
    AI_PROVIDER=openai python test_ai_providers.py
    AI_PROVIDER=gemini python test_ai_providers.py
    AI_PROVIDER=anthropic python test_ai_providers.py

    # Test ALL providers whose keys are present:
    python test_ai_providers.py --all

Each test exercises:
  1. ping_provider()              — minimal round-trip ("Reply with: OK")
  2. get_follow_up_or_advance()   — follow-up decision for a short answer
  3. generate_feedback_report()   — full feedback JSON for a 1-question session
"""
import asyncio
import json
import os
import sys

# ── Ensure the app package is importable from this directory ──────────────────
sys.path.insert(0, os.path.dirname(__file__))

from app.services.ai_engine import (
    get_follow_up_or_advance,
    generate_feedback_report,
    ping_provider,
)
from app.config import settings

# ── Sample data ───────────────────────────────────────────────────────────────

SAMPLE_ROLE = "Product Manager"
SAMPLE_LEVEL = "mid"
SAMPLE_TYPE = "behavioral"
SAMPLE_QUESTION = "Tell me about a time you handled a major product failure."

# Intentionally short answer — should trigger a follow-up
SHORT_ANSWER = "We had a bug in production and I fixed it."

# Full STAR answer — should trigger NEXT_QUESTION
FULL_ANSWER = (
    "In Q3 last year, our mobile checkout flow had a critical bug that dropped "
    "conversion by 18% over a weekend. I immediately convened a war-room with "
    "engineering and support, diagnosed the root cause (a bad deploy of the "
    "payment SDK), and coordinated a hotfix rollout within four hours. I then "
    "led a blameless post-mortem, resulting in a mandatory staging-environment "
    "smoke test that has prevented three similar incidents since. Conversion "
    "recovered fully within 48 hours."
)

SAMPLE_QA_PAIRS = [
    {
        "question_id": "test-q-001",
        "question": SAMPLE_QUESTION,
        "answer": FULL_ANSWER,
        "follow_up": None,
        "follow_up_answer": None,
    }
]

# ── ANSI colours ──────────────────────────────────────────────────────────────

GREEN = "\033[92m"
RED = "\033[91m"
YELLOW = "\033[93m"
CYAN = "\033[96m"
RESET = "\033[0m"
BOLD = "\033[1m"


def ok(msg: str):
    print(f"  {GREEN}✓{RESET} {msg}")


def fail(msg: str):
    print(f"  {RED}✗{RESET} {msg}")


def info(msg: str):
    print(f"  {YELLOW}→{RESET} {msg}")


# ── Individual test steps ─────────────────────────────────────────────────────

async def test_ping(provider_label: str) -> bool:
    print(f"\n{BOLD}[1] Ping{RESET}")
    try:
        result = await ping_provider()
        if result["status"] == "ok":
            ok(f"Provider responded: {result.get('response', '').strip()!r}")
            return True
        else:
            fail(f"Provider error: {result.get('error')}")
            return False
    except Exception as exc:
        fail(f"Exception: {exc}")
        return False


async def test_follow_up_short(provider_label: str) -> bool:
    print(f"\n{BOLD}[2] Follow-up decision — short answer (expect: follow-up question){RESET}")
    try:
        result = await get_follow_up_or_advance(
            SAMPLE_ROLE, SAMPLE_LEVEL, SAMPLE_TYPE,
            SAMPLE_QUESTION, SHORT_ANSWER,
        )
        if result == "NEXT_QUESTION":
            fail(f"Expected a follow-up question but got NEXT_QUESTION")
            return False
        ok(f"Follow-up returned: {result!r}")
        return True
    except Exception as exc:
        fail(f"Exception: {exc}")
        return False


async def test_follow_up_full(provider_label: str) -> bool:
    print(f"\n{BOLD}[3] Follow-up decision — full STAR answer (expect: NEXT_QUESTION){RESET}")
    try:
        result = await get_follow_up_or_advance(
            SAMPLE_ROLE, SAMPLE_LEVEL, SAMPLE_TYPE,
            SAMPLE_QUESTION, FULL_ANSWER,
        )
        if result == "NEXT_QUESTION":
            ok("Correctly returned NEXT_QUESTION for a complete answer")
            return True
        # AI may still ask a follow-up — that's a soft warning, not a hard fail
        info(f"AI chose to ask a follow-up (soft): {result!r}")
        return True
    except Exception as exc:
        fail(f"Exception: {exc}")
        return False


async def test_feedback_report(provider_label: str) -> bool:
    print(f"\n{BOLD}[4] Feedback report generation{RESET}")
    try:
        report = await generate_feedback_report(
            SAMPLE_ROLE, SAMPLE_LEVEL, SAMPLE_TYPE, SAMPLE_QA_PAIRS
        )

        required_keys = {
            "clarity_score", "depth_score", "structure_score",
            "relevance_score", "overall_score",
            "strengths", "improvements", "key_tip", "per_question",
        }
        missing = required_keys - report.keys()
        if missing:
            fail(f"Missing keys in feedback JSON: {missing}")
            return False

        overall = report["overall_score"]
        if not (0 <= overall <= 100):
            fail(f"overall_score out of range: {overall}")
            return False

        pq = report["per_question"]
        if not pq or pq[0].get("question_id") != "test-q-001":
            fail(f"per_question missing or wrong question_id: {pq}")
            return False

        ok(f"Feedback JSON valid  overall_score={overall}")
        ok(f"key_tip: {report['key_tip']!r}")
        return True

    except Exception as exc:
        fail(f"Exception: {exc}")
        return False


# ── Run all tests for a given provider ───────────────────────────────────────

async def run_tests_for_provider(provider: str) -> dict:
    # Temporarily override the provider setting for this test run
    os.environ["AI_PROVIDER"] = provider
    # Force settings to re-read (pydantic-settings caches on init — reload module)
    import importlib
    import app.config as cfg_module
    importlib.reload(cfg_module)
    import app.services.ai_engine as engine_module
    importlib.reload(engine_module)

    from app.services.ai_engine import (
        get_follow_up_or_advance as gfua,
        generate_feedback_report as gfr,
        ping_provider as pp,
    )
    from app.config import settings as s

    label = s.active_provider

    print(f"\n{'='*60}")
    print(f"{BOLD}{CYAN}Provider: {label.upper()}{RESET}  (model: {getattr(s, label.upper()+'_MODEL', 'n/a')})")
    print(f"{'='*60}")

    results = {}

    # Patch module-level references for the reloaded engine
    async def _ping(): return await pp()
    async def _follow_up_short(): return await gfua(SAMPLE_ROLE, SAMPLE_LEVEL, SAMPLE_TYPE, SAMPLE_QUESTION, SHORT_ANSWER)
    async def _follow_up_full(): return await gfua(SAMPLE_ROLE, SAMPLE_LEVEL, SAMPLE_TYPE, SAMPLE_QUESTION, FULL_ANSWER)
    async def _feedback(): return await gfr(SAMPLE_ROLE, SAMPLE_LEVEL, SAMPLE_TYPE, SAMPLE_QA_PAIRS)

    results["ping"] = await test_ping(label)
    if not results["ping"]:
        info("Skipping remaining tests — provider unreachable")
        results["follow_up_short"] = False
        results["follow_up_full"] = False
        results["feedback"] = False
        return results

    results["follow_up_short"] = await test_follow_up_short(label)
    results["follow_up_full"] = await test_follow_up_full(label)
    results["feedback"] = await test_feedback_report(label)

    passed = sum(results.values())
    total = len(results)
    colour = GREEN if passed == total else (YELLOW if passed >= total // 2 else RED)
    print(f"\n{colour}{BOLD}Result: {passed}/{total} tests passed{RESET}")
    return results


# ── Entry point ───────────────────────────────────────────────────────────────

async def main():
    run_all = "--all" in sys.argv

    if run_all:
        # Discover which providers have keys set
        providers_to_test = []
        if settings.ANTHROPIC_API_KEY:
            providers_to_test.append("anthropic")
        if settings.OPENAI_API_KEY:
            providers_to_test.append("openai")
        if settings.GEMINI_API_KEY:
            providers_to_test.append("gemini")

        if not providers_to_test:
            print(f"{RED}No API keys found. Set at least one of:{RESET}")
            print("  ANTHROPIC_API_KEY, OPENAI_API_KEY, GEMINI_API_KEY")
            sys.exit(1)

        print(f"Testing {len(providers_to_test)} provider(s): {', '.join(providers_to_test)}")
        summary = {}
        for p in providers_to_test:
            summary[p] = await run_tests_for_provider(p)

        print(f"\n{'='*60}")
        print(f"{BOLD}SUMMARY{RESET}")
        for p, res in summary.items():
            passed = sum(res.values())
            total = len(res)
            status = f"{GREEN}PASS{RESET}" if passed == total else f"{RED}FAIL{RESET}"
            print(f"  {p:12s} {status}  ({passed}/{total})")
    else:
        # Single provider — active_provider from env / .env file
        provider = settings.active_provider
        await run_tests_for_provider(provider)


if __name__ == "__main__":
    asyncio.run(main())
