from app.services.providers.base import LLMProvider, LLMProviderError, ProviderUnavailableError
from app.services.providers.openai_provider import OpenAIProvider
from app.services.providers.ollama_provider import OllamaProvider


def get_provider(provider_name: str) -> LLMProvider:
    """Factory function to get the appropriate LLM provider instance."""
    clean_name = (provider_name or "openai").lower().strip()
    if clean_name == "ollama":
        return OllamaProvider()
    elif clean_name == "openai":
        return OpenAIProvider()
    else:
        raise ValueError(f"Unsupported LLM provider: '{provider_name}'. Must be 'openai' or 'ollama'.")
