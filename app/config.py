import os
from dotenv import load_dotenv
load_dotenv()

class AppSettings:
    """App settings, read from environment variables."""
    GITHUB_TOKEN: str = os.getenv("GITHUB_TOKEN", "")
    WEBHOOK_SECRET: str = os.getenv("GITHUB_WEBHOOK_SECRET", "")
    AZURE_OPENAI_ENDPOINT: str = os.getenv("AZURE_OPENAI_ENDPOINT", "")
    AZURE_OPENAI_KEY: str = os.getenv("AZURE_OPENAI_KEY", "")
    AZURE_OPENAI_DEPLOYMENT: str = os.getenv("AZURE_OPENAI_DEPLOYMENT", "gpt-4o")
    MAX_LINES: int = 500
    # NF-24/25: several LLM providers
    LLM_PROVIDER: str = os.getenv("LLM_PROVIDER", "azure")  # "azure" | "openai" | "github"
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
    OPENAI_MODEL: str = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
    # GitHub Models: free, OpenAI-compatible. Uses GITHUB_MODELS_TOKEN, or GITHUB_TOKEN if unset.
    GITHUB_MODELS_ENDPOINT: str = "https://models.github.ai/inference"
    GITHUB_MODELS_TOKEN: str = os.getenv("GITHUB_MODELS_TOKEN", "") or os.getenv("GITHUB_TOKEN", "")
    GITHUB_MODEL: str = os.getenv("GITHUB_MODEL", "openai/gpt-4.1-mini")

    @property
    def llm_endpoint(self) -> str:
        if self.LLM_PROVIDER == "github":
            return self.GITHUB_MODELS_ENDPOINT
        if self.LLM_PROVIDER == "openai":
            return "https://api.openai.com/v1"
        return self.AZURE_OPENAI_ENDPOINT

    @property
    def llm_model(self) -> str:
        return {"github": self.GITHUB_MODEL, "openai": self.OPENAI_MODEL}.get(
            self.LLM_PROVIDER, self.AZURE_OPENAI_DEPLOYMENT)

settings = AppSettings()