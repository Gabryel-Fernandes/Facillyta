from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Config(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str
    segredo: str = Field(min_length=32)
    cookie_seguro: bool = True

    @field_validator("database_url")
    @classmethod
    def usa_psycopg(cls, v: str) -> str:
        for prefixo in ("postgres://", "postgresql://"):
            if v.startswith(prefixo):
                return "postgresql+psycopg://" + v[len(prefixo):]
        return v


config = Config()
