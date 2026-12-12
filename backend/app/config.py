import os
from pathlib import Path
from typing import List, Union
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # LLM Settings
    OPENAI_API_KEY: str = ""
    OPENAI_MODEL: str = "gpt-4o"
    OLLAMA_BASE_URL: str = "http://localhost:11434"

    # Context & Memory Settings
    MAX_HISTORY_MESSAGES: int = 10
    SUMMARIZATION_THRESHOLD: int = 14

    # Database
    DATABASE_URL: str = "sqlite:///./chat.db"

    # Security & Rate Limiting
    CORS_ORIGINS: Union[List[str], str] = ["http://localhost:3000", "http://127.0.0.1:3000"]
    RATE_LIMIT_PER_MINUTE: int = 60
    SECRET_KEY: str = "change-this-secret-key-in-production-env"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 10080  # 7 days

    # Prompts & Paths
    SYSTEM_PROMPT_PATH: str = "prompts/system_prompt.txt"

    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> List[str]:
        if isinstance(v, str) and not v.startswith("["):
            return [i.strip() for i in v.split(",") if i.strip()]
        elif isinstance(v, list):
            return v
        return ["http://localhost:3000", "http://127.0.0.1:3000"]

    def get_system_prompt(self) -> str:
        prompt_file = Path(self.SYSTEM_PROMPT_PATH)
        if not prompt_file.is_absolute():
            # Search relative to app directory or project root
            base_dir = Path(__file__).resolve().parent.parent
            prompt_file = base_dir / self.SYSTEM_PROMPT_PATH

        if prompt_file.exists():
            return prompt_file.read_text(encoding="utf-8").strip()

        return (
            "You are an AI assistant specialized in Document Intelligence and Knowledge Analysis. "
            "Please assist the user with document queries, summarization, and textual extraction."
        )


settings = Settings()
