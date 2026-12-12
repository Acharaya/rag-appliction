from abc import ABC, abstractmethod
from typing import AsyncGenerator, List, Dict, Any, Optional


class LLMProviderError(Exception):
    """Base exception for LLM provider errors."""
    pass


class ProviderUnavailableError(LLMProviderError):
    """Raised when an LLM provider service is unreachable or unconfigured."""
    pass


class LLMProvider(ABC):
    """
    Abstract Base Class for LLM providers.
    Ensures a standardized streaming and model querying interface across OpenAI, Ollama, and future backends.
    """

    @abstractmethod
    async def stream_chat(
        self,
        messages: List[Dict[str, str]],
        model: str,
    ) -> AsyncGenerator[str, None]:
        """
        Stream completion tokens asynchronously for the given list of conversation messages.
        Yields individual token strings.
        """
        pass

    @abstractmethod
    async def is_available(self) -> bool:
        """Check if the provider service is reachable and configured."""
        pass

    @abstractmethod
    async def list_models(self) -> List[Dict[str, Any]]:
        """List available models for this provider."""
        pass
