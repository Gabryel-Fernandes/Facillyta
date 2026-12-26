import secrets
from datetime import UTC, datetime, timedelta
from typing import Annotated

import bcrypt
import jwt
from fastapi import Cookie, Depends, HTTPException, Response
from sqlalchemy.orm import Session

from .banco import pega_db
from .config import config
from .modelos import Usuario

COOKIE = "facillyta"
MAX_TENTATIVAS = 10
BLOQUEIO = timedelta(minutes=10)
_LETRAS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"


def gera_hash(texto: str) -> str:
    return bcrypt.hashpw(texto.encode(), bcrypt.gensalt()).decode()


_HASH_FALSO = gera_hash(secrets.token_hex(16))


def novo_codigo() -> str:
    c = "".join(secrets.choice(_LETRAS) for _ in range(12))
    return f"{c[:4]}-{c[4:8]}-{c[8:]}"


def limpa_codigo(c: str) -> str:
    return "".join(x for x in c.upper() if x.isalnum())


def confere(db: Session, u: Usuario | None, texto: str, campo: str, erro: str) -> Usuario:
    agora = datetime.now(UTC)
    if u and u.bloqueado_ate and u.bloqueado_ate > agora:
        raise HTTPException(429, "Muitas tentativas. Espere uns 10 minutos e tente de novo.")
    dado = texto.encode()
    certo = len(dado) <= 72 and bcrypt.checkpw(dado, (getattr(u, campo) if u else _HASH_FALSO).encode())
    if u and certo:
        u.tentativas, u.bloqueado_ate = 0, None
        return u
    if u:
        u.tentativas += 1
        if u.tentativas >= MAX_TENTATIVAS:
            u.tentativas, u.bloqueado_ate = 0, agora + BLOQUEIO
        db.commit()
    raise HTTPException(401, erro)


def abre_sessao(resp: Response, u: Usuario, lembrar: bool = True) -> None:
    prazo = timedelta(days=60 if lembrar else 1)
    token = jwt.encode(
        {"sub": str(u.id), "v": u.versao_sessao, "exp": datetime.now(UTC) + prazo}, config.segredo, "HS256"
    )
    resp.set_cookie(
        COOKIE, token, max_age=int(prazo.total_seconds()) if lembrar else None,
        httponly=True, secure=config.cookie_seguro, samesite="lax", path="/",
    )


def usuario_atual(
    db: Annotated[Session, Depends(pega_db)], token: Annotated[str | None, Cookie(alias=COOKIE)] = None
) -> Usuario:
    try:
        dados = jwt.decode(token or "", config.segredo, ["HS256"])
        u = db.get(Usuario, int(dados["sub"]))
    except (jwt.InvalidTokenError, KeyError, ValueError):
        u = None
    if not u or u.versao_sessao != dados.get("v"):
        raise HTTPException(401, "Entre na sua conta.")
    return u


DB = Annotated[Session, Depends(pega_db)]
Eu = Annotated[Usuario, Depends(usuario_atual)]
