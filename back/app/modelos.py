from datetime import date, datetime

from sqlalchemy import BigInteger, DateTime, ForeignKey, String, Text, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .banco import Base


class Usuario(Base):
    __tablename__ = "usuarios"

    id: Mapped[int] = mapped_column(primary_key=True)
    nome: Mapped[str] = mapped_column(String(80))
    telefone: Mapped[str] = mapped_column(String(11), unique=True)
    senha_hash: Mapped[str] = mapped_column(String(72))
    codigo_hash: Mapped[str] = mapped_column(String(72))
    versao_sessao: Mapped[int] = mapped_column(default=1)
    tentativas: Mapped[int] = mapped_column(default=0)
    bloqueado_ate: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    meta: Mapped[date]
    foto: Mapped[str | None] = mapped_column(Text)
    criado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Entrada(Base):
    __tablename__ = "entradas"

    id: Mapped[int] = mapped_column(primary_key=True)
    usuario_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id", ondelete="CASCADE"), index=True)
    nome: Mapped[str] = mapped_column(String(80))
    valor: Mapped[int] = mapped_column(BigInteger)
    data: Mapped[date]
    excluida_em: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class Guardado(Base):
    __tablename__ = "guardados"

    id: Mapped[int] = mapped_column(primary_key=True)
    usuario_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id", ondelete="CASCADE"), index=True)
    nome: Mapped[str] = mapped_column(String(80))
    valor: Mapped[int] = mapped_column(BigInteger)
    retirada: Mapped[bool]
    data: Mapped[date]
    excluida_em: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class Recebivel(Base):
    __tablename__ = "recebiveis"

    id: Mapped[int] = mapped_column(primary_key=True)
    usuario_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id", ondelete="CASCADE"), index=True)
    nome: Mapped[str] = mapped_column(String(80))
    valor: Mapped[int] = mapped_column(BigInteger)
    previsto: Mapped[date | None]
    registrado_em: Mapped[date]
    recebido_em: Mapped[date | None]
    excluida_em: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class Divida(Base):
    __tablename__ = "dividas"

    id: Mapped[int] = mapped_column(primary_key=True)
    usuario_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id", ondelete="CASCADE"), index=True)
    quem: Mapped[str] = mapped_column(String(80))
    parcelada: Mapped[bool]
    prioridade: Mapped[bool] = mapped_column(default=False)
    registrada_em: Mapped[date]
    excluida_em: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    parcelas: Mapped[list["Parcela"]] = relationship(
        cascade="all, delete-orphan", order_by="Parcela.numero", lazy="selectin"
    )


class Parcela(Base):
    __tablename__ = "parcelas"
    __table_args__ = (UniqueConstraint("divida_id", "numero"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    divida_id: Mapped[int] = mapped_column(ForeignKey("dividas.id", ondelete="CASCADE"))
    numero: Mapped[int]
    vencimento: Mapped[date]
    valor: Mapped[int] = mapped_column(BigInteger)
    paga_em: Mapped[date | None]
    antes_do_registro: Mapped[bool] = mapped_column(default=False)
