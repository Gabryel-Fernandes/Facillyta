from collections.abc import Iterator

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from .config import config

motor = create_engine(config.database_url, pool_pre_ping=True, pool_size=3, max_overflow=2)
Sessao = sessionmaker(motor, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


def pega_db() -> Iterator[Session]:
    with Sessao() as db:
        yield db
