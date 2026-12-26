import re
from datetime import date
from typing import Annotated

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, StringConstraints, model_validator


def _telefone(v: str) -> str:
    n = re.sub(r"\D", "", v)
    if len(n) in (12, 13) and n.startswith("55"):
        n = n[2:]
    if len(n) not in (10, 11):
        raise ValueError("Digite o número com DDD.")
    return n


def _senha(v: str) -> str:
    if len(v) < 8:
        raise ValueError("Use uma senha com pelo menos 8 caracteres.")
    if len(v.encode()) > 72:
        raise ValueError("Essa senha é longa demais.")
    return v


def _data(v: date) -> date:
    if not 2000 <= v.year <= 2100:
        raise ValueError("Confira a data.")
    return v


Nome = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
Telefone = Annotated[str, AfterValidator(_telefone)]
SenhaNova = Annotated[str, AfterValidator(_senha)]
Data = Annotated[date, AfterValidator(_data)]
Centavos = Annotated[int, Field(gt=0, le=100_000_000_000)]


class CadastroIn(BaseModel):
    nome: Nome
    telefone: Telefone
    senha: SenhaNova


class EntrarIn(BaseModel):
    telefone: Telefone
    senha: str
    lembrar: bool = True


class RecuperarIn(BaseModel):
    telefone: Telefone
    codigo: str
    nova_senha: SenhaNova


class PerfilIn(BaseModel):
    nome: Nome | None = None
    telefone: Telefone | None = None
    meta: Data | None = None
    foto: Annotated[
        str, StringConstraints(max_length=150_000, pattern=r"^data:image/jpeg;base64,[A-Za-z0-9+/=]+$")
    ] | None = None


class EntradaIn(BaseModel):
    nome: Nome
    valor: Centavos
    data: Data


class GuardadoIn(BaseModel):
    nome: Annotated[str, StringConstraints(strip_whitespace=True, max_length=80)] = ""
    valor: Centavos
    retirada: bool
    data: Data


class RecebivelIn(BaseModel):
    nome: Nome
    valor: Centavos
    previsto: Data | None = None


class RecebidoIn(BaseModel):
    recebido: bool


class DividaIn(BaseModel):
    quem: Nome
    parcelada: bool
    valor: Centavos
    quantidade: Annotated[int, Field(ge=1, le=420)] = 1
    pagas: Annotated[int, Field(ge=0)] = 0
    vencimento: Data

    @model_validator(mode="after")
    def confere(self):
        if not self.parcelada and self.quantidade != 1:
            raise ValueError("Dívida à vista tem um pagamento só.")
        if self.pagas > self.quantidade:
            raise ValueError("As parcelas pagas não podem passar do total.")
        return self


class PrioridadeIn(BaseModel):
    prioridade: bool


class PagaIn(BaseModel):
    paga: bool


class _Saida(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class UsuarioOut(_Saida):
    nome: str
    telefone: str
    meta: date
    foto: str | None


class EntradaOut(_Saida):
    id: int
    nome: str
    valor: int
    data: date


class GuardadoOut(EntradaOut):
    retirada: bool


class RecebivelOut(_Saida):
    id: int
    nome: str
    valor: int
    previsto: date | None
    registrado_em: date
    recebido_em: date | None


class ParcelaOut(_Saida):
    numero: int
    vencimento: date
    valor: int
    paga_em: date | None
    antes_do_registro: bool


class DividaOut(_Saida):
    id: int
    quem: str
    parcelada: bool
    prioridade: bool
    registrada_em: date
    parcelas: list[ParcelaOut]


class TudoOut(BaseModel):
    usuario: UsuarioOut
    entradas: list[EntradaOut]
    dividas: list[DividaOut]
    guardados: list[GuardadoOut]
    recebiveis: list[RecebivelOut]


class CodigoOut(BaseModel):
    codigo: str
