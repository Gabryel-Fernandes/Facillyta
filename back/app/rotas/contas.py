from fastapi import APIRouter, HTTPException, Response
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from ..datas import meta_padrao
from ..esquemas import CadastroIn, CodigoOut, EntrarIn, PerfilIn, RecuperarIn, UsuarioOut
from ..modelos import Usuario
from ..seguranca import COOKIE, DB, Eu, abre_sessao, confere, gera_hash, limpa_codigo, novo_codigo

rotas = APIRouter(tags=["contas"])
JA_EXISTE = "Esse número já tem conta."


def _busca(db, telefone):
    return db.scalar(select(Usuario).where(Usuario.telefone == telefone))


@rotas.post("/cadastro", status_code=201)
def cadastro(dados: CadastroIn, db: DB, resp: Response) -> CodigoOut:
    codigo = novo_codigo()
    u = Usuario(
        nome=dados.nome, telefone=dados.telefone, senha_hash=gera_hash(dados.senha),
        codigo_hash=gera_hash(limpa_codigo(codigo)), meta=meta_padrao(),
    )
    db.add(u)
    try:
        db.commit()
    except IntegrityError:
        raise HTTPException(409, JA_EXISTE + " É só entrar.") from None
    abre_sessao(resp, u)
    return CodigoOut(codigo=codigo)


@rotas.post("/entrar", status_code=204)
def entrar(dados: EntrarIn, db: DB, resp: Response) -> None:
    u = confere(db, _busca(db, dados.telefone), dados.senha, "senha_hash", "Número ou senha não conferem.")
    db.commit()
    abre_sessao(resp, u, dados.lembrar)


@rotas.post("/recuperar")
def recuperar(dados: RecuperarIn, db: DB, resp: Response) -> CodigoOut:
    u = confere(
        db, _busca(db, dados.telefone), limpa_codigo(dados.codigo), "codigo_hash", "Número ou código não conferem."
    )
    codigo = novo_codigo()
    u.senha_hash, u.codigo_hash = gera_hash(dados.nova_senha), gera_hash(limpa_codigo(codigo))
    u.versao_sessao += 1
    db.commit()
    abre_sessao(resp, u)
    return CodigoOut(codigo=codigo)


@rotas.post("/sair", status_code=204)
def sair(resp: Response) -> None:
    resp.delete_cookie(COOKIE, path="/")


@rotas.patch("/perfil")
def perfil(dados: PerfilIn, db: DB, eu: Eu) -> UsuarioOut:
    for campo, valor in dados.model_dump(exclude_none=True).items():
        setattr(eu, campo, valor)
    try:
        db.commit()
    except IntegrityError:
        raise HTTPException(409, JA_EXISTE) from None
    return eu
