import json
from typing import AsyncGenerator, List, Dict, Any
import httpx
from app.config import settings
from app.services.providers.base import LLMProvider, ProviderUnavailableError, LLMProviderError


class OllamaProvider(LLMProvider):
    def __init__(self, base_url: str = None):
        self.base_url = (base_url or settings.OLLAMA_BASE_URL).rstrip("/")
        self.chat_url = f"{self.base_url}/api/chat"
        self.tags_url = f"{self.base_url}/api/tags"

    async def is_available(self) -> bool:
        try:
            timeout = httpx.Timeout(connect=1.0, read=2.0, write=1.0, pool=1.0)
            async with httpx.AsyncClient(timeout=timeout) as client:
                res = await client.get(f"{self.base_url}/api/version")
                return res.status_code == 200
        except Exception:
            return False

    async def list_models(self) -> List[Dict[str, Any]]:
        models_list = []
        try:
            timeout = httpx.Timeout(connect=1.0, read=3.0, write=1.0, pool=1.0)
            async with httpx.AsyncClient(timeout=timeout) as client:
                res = await client.get(self.tags_url)
                if res.status_code == 200:
                    data = res.json()
                    for m in data.get("models", []):
                        raw_size = m.get("size", 0)
                        size_gb = f"{raw_size / (1024**3):.1f} GB" if raw_size else None
                        models_list.append(
                            {
                                "id": m.get("name"),
                                "name": f"{m.get('name')} (Local)",
                                "provider": "ollama",
                                "description": f"Local Ollama model ({m.get('details', {}).get('parameter_size', 'unknown')})",
                                "available": True,
                                "size": size_gb,
                            }
                        )
        except Exception:
            # When Ollama is unreachable
            pass

        return models_list

    async def stream_chat(
        self,
        messages: List[Dict[str, str]],
        model: str = "llama3",
    ) -> AsyncGenerator[str, None]:
        payload = {
            "model": model,
            "messages": messages,
            "stream": True,
            "keep_alive": "15m",
            "options": {
                "temperature": 0.3,
                "num_ctx": 4096,
            },
        }

        # Generous read timeout (300s) for CPU-bound local models during cold loads and document prefill
        timeout = httpx.Timeout(connect=5.0, read=300.0, write=30.0, pool=10.0)

        async with httpx.AsyncClient(timeout=timeout) as client:
            try:
                async with client.stream("POST", self.chat_url, json=payload) as response:
                    if response.status_code == 404:
                        raise LLMProviderError(
                            f"Model '{model}' isn't downloaded in Ollama yet. Run 'ollama pull {model}' in your terminal or choose another model."
                        )
                    elif response.status_code != 200:
                        err_text = await response.aread()
                        decoded = err_text.decode("utf-8", errors="replace")
                        if "memory" in decoded.lower() or "vram" in decoded.lower():
                            raise LLMProviderError(
                                f"Not enough memory available to load '{model}'. Close heavy apps, try a smaller model, or switch to OpenAI."
                            )
                        raise LLMProviderError(
                            f"Ollama encountered an issue with '{model}' (HTTP {response.status_code}). Please try again or pick another model."
                        )

                    async for line in response.aiter_lines():
                        line = line.strip()
                        if not line:
                            continue
                        try:
                            data = json.loads(line)
                            if data.get("error"):
                                raise LLMProviderError(f"Ollama error: {data['error']}")
                            chunk = data.get("message", {}).get("content", "")
                            if chunk:
                                yield chunk
                            if data.get("done", False):
                                break
                        except json.JSONDecodeError:
                            continue

            except httpx.ConnectError:
                raise ProviderUnavailableError(
                    "Ollama appears to be offline on your computer. Start Ollama ('ollama serve') or switch to OpenAI in the top-right model menu."
                )
            except httpx.TimeoutException:
                raise LLMProviderError(
                    f"'{model}' took longer than 5 minutes to respond. On CPU this can happen with very large documents—try clicking Retry (the model is warmer now) or send a shorter prompt."
                )
            except Exception as e:
                if isinstance(e, (ProviderUnavailableError, LLMProviderError)):
                    raise
                raise LLMProviderError(f"Unexpected issue communicating with Ollama: {str(e)}")
