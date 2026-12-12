from fastapi import APIRouter
from app.schemas import ModelsResponse, ModelOption
from app.services.providers.openai_provider import OpenAIProvider
from app.services.providers.ollama_provider import OllamaProvider
from app.config import settings

router = APIRouter(prefix="/api", tags=["Models"])


@router.get("/models", response_model=ModelsResponse)
async def list_available_models():
    """
    List available models across OpenAI and local Ollama.
    Inspects Ollama service connectivity and checks OpenAI configuration.
    """
    openai_provider = OpenAIProvider()
    ollama_provider = OllamaProvider()

    openai_ok = await openai_provider.is_available()
    ollama_ok = await ollama_provider.is_available()

    models_list = []

    # 1. Fetch OpenAI models
    openai_models = await openai_provider.list_models()
    for m in openai_models:
        models_list.append(ModelOption(**m))

    # 2. Fetch Ollama models
    error_msg = None
    if ollama_ok:
        ollama_models = await ollama_provider.list_models()
        if ollama_models:
            for m in ollama_models:
                models_list.append(ModelOption(**m))
        else:
            # Ollama is running but has no models pulled yet
            error_msg = "Ollama is running, but no models found. Run 'ollama pull llama3' in your terminal."
    else:
        error_msg = (
            f"Ollama is offline or unreachable at {settings.OLLAMA_BASE_URL}. "
            "To use local models, start Ollama ('ollama serve') and pull a model."
        )

    return ModelsResponse(
        models=models_list,
        ollama_online=ollama_ok,
        openai_configured=openai_ok,
        error_message=error_msg,
    )
