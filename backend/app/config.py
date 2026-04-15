from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List, Literal
import json


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
    )

    # ── Database ────────────────────────────────────────────────────────────
    DATABASE_URL: str = "postgresql+asyncpg://hiremate:hiremate_dev@localhost:5432/hiremate"

    # ── Auth ────────────────────────────────────────────────────────────────
    SECRET_KEY: str = "dev-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # ── AI Provider ─────────────────────────────────────────────────────────
    # Set AI_PROVIDER to one of: anthropic | openai | gemini | auto
    # "auto" detects the first provider whose key is non-empty (order: anthropic → openai → gemini)
    AI_PROVIDER: str = "auto"

    # API keys — fill in at least one
    ANTHROPIC_API_KEY: str = ""
    OPENAI_API_KEY: str = ""
    GEMINI_API_KEY: str = ""

    # Optional model override per provider.
    # Defaults: anthropic=claude-sonnet-4-20250514, openai=gpt-4o-mini, gemini=gemini-1.5-flash
    ANTHROPIC_MODEL: str = "claude-sonnet-4-20250514"
    OPENAI_MODEL: str = "gpt-4o-mini"
    GEMINI_MODEL: str = "gemini-1.5-flash"

    # ── Server ──────────────────────────────────────────────────────────────
    CORS_ORIGINS: List[str] = ["http://localhost:5173"]
    FRONTEND_URL: str = "http://localhost:5173"
    ENVIRONMENT: str = "development"

    # ── Plan limits ─────────────────────────────────────────────────────────
    PLAN_LIMITS: dict = {
        "free": {"sessions_per_month": 5},
        "pro": {"sessions_per_month": -1},
        "premium": {"sessions_per_month": -1},
    }

    def model_post_init(self, __context):
        # Allow CORS_ORIGINS to be passed as a JSON string
        if isinstance(self.CORS_ORIGINS, str):
            try:
                object.__setattr__(self, "CORS_ORIGINS", json.loads(self.CORS_ORIGINS))
            except (json.JSONDecodeError, TypeError):
                object.__setattr__(self, "CORS_ORIGINS", [self.CORS_ORIGINS])

    @property
    def active_provider(self) -> str:
        """
        Return the resolved AI provider name.
        If AI_PROVIDER is 'auto', detect the first provider with a non-empty key.
        Falls back to 'anthropic' (will fail gracefully if no key is set).
        """
        if self.AI_PROVIDER != "auto":
            return self.AI_PROVIDER.lower()
        if self.ANTHROPIC_API_KEY:
            return "anthropic"
        if self.OPENAI_API_KEY:
            return "openai"
        if self.GEMINI_API_KEY:
            return "gemini"
        return "anthropic"  # will surface a clear error at call time


settings = Settings()
