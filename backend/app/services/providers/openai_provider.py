import json
from typing import AsyncGenerator, List, Dict, Any
import httpx
from app.config import settings
from app.services.providers.base import LLMProvider, ProviderUnavailableError, LLMProviderError


class OpenAIProvider(LLMProvider):
    def __init__(self, api_key: str = None, default_model: str = None):
        self.api_key = api_key or settings.OPENAI_API_KEY
        self.default_model = default_model or settings.OPENAI_MODEL
        self.api_url = "https://api.openai.com/v1/chat/completions"

    async def is_available(self) -> bool:
        return bool(self.api_key and len(self.api_key.strip()) > 5)

    async def list_models(self) -> List[Dict[str, Any]]:
        configured = await self.is_available()
        return [
            {
                "id": "gpt-4o",
                "name": "OpenAI GPT-4o",
                "provider": "openai",
                "description": "Flagship multi-modal high-intelligence model",
                "available": configured,
            },
            {
                "id": "gpt-4o-mini",
                "name": "OpenAI GPT-4o Mini",
                "provider": "openai",
                "description": "Fast and lightweight GPT-4 model",
                "available": configured,
            },
            {
                "id": "gpt-4-turbo",
                "name": "OpenAI GPT-4 Turbo",
                "provider": "openai",
                "description": "Standard high-performance GPT-4 model",
                "available": configured,
            },
        ]

    async def stream_chat(
        self,
        messages: List[Dict[str, str]],
        model: str = "gpt-4o",
    ) -> AsyncGenerator[str, None]:
        if not self.api_key or not self.api_key.strip():
            raise ProviderUnavailableError(
                "OpenAI isn't connected yet. Add your OPENAI_API_KEY in backend/.env, or switch to a local Ollama model from the top-right selector."
            )

        headers = {
            "Authorization": f"Bearer {self.api_key.strip()}",
            "Content-Type": "application/json",
        }

        payload = {
            "model": model or self.default_model,
            "messages": messages,
            "stream": True,
            "temperature": 0.3,
        }

        timeout = httpx.Timeout(connect=10.0, read=90.0, write=15.0, pool=10.0)

        async with httpx.AsyncClient(timeout=timeout) as client:
            try:
                async with client.stream("POST", self.api_url, json=payload, headers=headers) as response:
                    if response.status_code == 401:
                        raise ProviderUnavailableError(
                            "Your OpenAI API key looks invalid or expired. Please check OPENAI_API_KEY in backend/.env, or switch to local Ollama."
                        )
                    elif response.status_code == 429:
                        raise LLMProviderError(
                            "OpenAI rate limit or billing quota reached. Wait a moment and click Retry, check your OpenAI billing, or switch to local Ollama."
                        )
                    elif response.status_code != 200:
                        error_body = await response.aread()
                        raise LLMProviderError(
                            f"OpenAI returned an unexpected response (HTTP {response.status_code}). Please try again shortly."
                        )

                    async for line in response.aiter_lines():
                        line = line.strip()
                        if not line:
                            continue
                        if line == "data: [DONE]":
                            break
                        if line.startswith("data: "):
                            data_str = line[6:].strip()
                            try:
                                data = json.loads(data_str)
                                delta = data.get("choices", [{}])[0].get("delta", {})
                                content_chunk = delta.get("content")
                                if content_chunk:
                                    yield content_chunk
                            except json.JSONDecodeError:
                                continue

            except httpx.ConnectError:
                raise ProviderUnavailableError(
                    "Couldn't reach OpenAI right now. Please check your internet connection or switch to an offline Ollama model."
                )
            except httpx.TimeoutException:
                raise LLMProviderError(
                    "OpenAI took too long to respond. Please click Retry in a moment."
                )
            except Exception as e:
                if isinstance(e, (ProviderUnavailableError, LLMProviderError)):
                    raise
                raise LLMProviderError(f"OpenAI encountered an unexpected issue: {str(e)}")
