from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """
    Application configuration, loaded from environment variables.

    DATABASE_URL must be an async-compatible SQLAlchemy URL, e.g.:
      postgresql+asyncpg://user:password@host:5432/dbname
      sqlite+aiosqlite:///./test.db   (used in CI / local testing)
    """

    database_url: str = "postgresql+asyncpg://hanoi:hanoi@postgres:5432/hanoi"
    cors_origins: str = "*"
    environment: str = "development"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
