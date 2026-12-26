from datetime import UTC, date, datetime

from fastapi import APIRouter, HTTPException
from sqlalchemy import select

from ..datas import hoje, soma_meses
from ..esquemas import (
    DividaIn, DividaOut, EntradaIn, EntradaOut, GuardadoIn, GuardadoOut, PagaIn, PrioridadeIn, RecebidoIn,
    RecebivelIn, RecebivelOut, TudoOut,
)
from ..modelos import Divida, Entrada, Guardado, Parcela, Recebivel, Usuario
from ..seguranca import DB, Eu

rotas = APIRouter(tags=["dinheiro"])


def _meu(db, eu, modelo, id_: int, excluido: bool = False):
    x = db.get(modelo, id_)
    if not x or x.usuario_id != eu.id or bool(x.excluida_em) != excluido:
        raise HTTPException(404, "Registro não encontrado.")
    return x


@rotas.get("/tudo")
def tudo(db: DB, eu: Eu) -> TudoOut:
    lista = lambda m: db.scalars(
        select(m).where(m.usuario_id == eu.id, m.excluida_em.is_(None)).order_by(m.id)
    ).all()
    return TudoOut.model_validate(
        {
            "usuario": eu, "entradas": lista(Entrada), "dividas": lista(Divida),
            "guardados": lista(Guardado), "recebiveis": lista(Recebivel),
        },
        from_attributes=True,
    )


@rotas.post("/entradas", status_code=201)
def cria_entrada(dados: EntradaIn, db: DB, eu: Eu) -> EntradaOut:
    e = Entrada(usuario_id=eu.id, **dados.model_dump())
    db.add(e)
    db.commit()
    return e


@rotas.put("/entradas/{id_}")
def edita_entrada(id_: int, dados: EntradaIn, db: DB, eu: Eu) -> EntradaOut:
    e = _meu(db, eu, Entrada, id_)
    e.nome, e.valor, e.data = dados.nome, dados.valor, dados.data
    db.commit()
    return e


def _trava(db, eu) -> None:
    db.execute(select(Usuario.id).where(Usuario.id == eu.id).with_for_update())


def _salva_guardado(db, eu) -> None:
    db.flush()
    saldo = 0
    movimentos = db.scalars(
        select(Guardado).where(Guardado.usuario_id == eu.id, Guardado.excluida_em.is_(None))
        .order_by(Guardado.data, Guardado.retirada)
    )
    for m in movimentos:
        saldo += -m.valor if m.retirada else m.valor
        if saldo < 0:
            db.rollback()
            raise HTTPException(409, "Não dá: o guardado ficaria negativo. Confira o valor e a data.")
    db.commit()


def _sem_futuro(dia: date) -> None:
    if dia > hoje():
        raise HTTPException(422, "Use a data de hoje ou uma anterior.")


@rotas.post("/guardados", status_code=201)
def cria_guardado(dados: GuardadoIn, db: DB, eu: Eu) -> GuardadoOut:
    _sem_futuro(dados.data)
    _trava(db, eu)
    g = Guardado(usuario_id=eu.id, **dados.model_dump())
    db.add(g)
    _salva_guardado(db, eu)
    return g


@rotas.put("/guardados/{id_}")
def edita_guardado(id_: int, dados: GuardadoIn, db: DB, eu: Eu) -> GuardadoOut:
    _sem_futuro(dados.data)
    _trava(db, eu)
    g = _meu(db, eu, Guardado, id_)
    g.nome, g.valor, g.retirada, g.data = dados.nome, dados.valor, dados.retirada, dados.data
    _salva_guardado(db, eu)
    return g


@rotas.post("/recebiveis", status_code=201)
def cria_recebivel(dados: RecebivelIn, db: DB, eu: Eu) -> RecebivelOut:
    r = Recebivel(usuario_id=eu.id, registrado_em=hoje(), **dados.model_dump())
    db.add(r)
    db.commit()
    return r


@rotas.put("/recebiveis/{id_}")
def edita_recebivel(id_: int, dados: RecebivelIn, db: DB, eu: Eu) -> RecebivelOut:
    r = _meu(db, eu, Recebivel, id_)
    r.nome, r.valor, r.previsto = dados.nome, dados.valor, dados.previsto
    db.commit()
    return r


@rotas.put("/recebiveis/{id_}/recebido")
def confirma_recebido(id_: int, dados: RecebidoIn, db: DB, eu: Eu) -> RecebivelOut:
    r = _meu(db, eu, Recebivel, id_)
    if bool(r.recebido_em) != dados.recebido:
        r.recebido_em = hoje() if dados.recebido else None
        db.commit()
    return r


def _gera_parcelas(d: DividaIn, hj: date) -> list[Parcela]:
    ps = []
    for i in range(d.quantidade):
        venc = soma_meses(d.vencimento, i)
        paga = i < d.pagas
        ps.append(Parcela(
            numero=i + 1, vencimento=venc, valor=d.valor,
            paga_em=(min(venc, hj) if d.parcelada else hj) if paga else None,
            antes_do_registro=paga and d.parcelada,
        ))
    return ps


@rotas.post("/dividas", status_code=201)
def cria_divida(dados: DividaIn, db: DB, eu: Eu) -> DividaOut:
    hj = hoje()
    d = Divida(
        usuario_id=eu.id, quem=dados.quem, parcelada=dados.parcelada, registrada_em=hj,
        parcelas=_gera_parcelas(dados, hj),
    )
    db.add(d)
    db.commit()
    return d


@rotas.put("/dividas/{id_}")
def edita_divida(id_: int, dados: DividaIn, db: DB, eu: Eu) -> DividaOut:
    d = _meu(db, eu, Divida, id_)
    antigas = {p.numero: (p.paga_em, p.antes_do_registro) for p in d.parcelas if p.paga_em}
    novas = _gera_parcelas(dados, hoje())
    mantem = len(antigas) == dados.pagas and all(n <= dados.quantidade for n in antigas)
    for p in novas:
        if mantem:
            p.paga_em, p.antes_do_registro = antigas.get(p.numero, (None, False))
        elif p.paga_em and p.numero in antigas:
            p.paga_em, p.antes_do_registro = antigas[p.numero]
    d.quem, d.parcelada = dados.quem, dados.parcelada
    d.parcelas = []
    db.flush()
    d.parcelas = novas
    db.commit()
    return d


@rotas.put("/dividas/{id_}/prioridade")
def prioriza(id_: int, dados: PrioridadeIn, db: DB, eu: Eu) -> DividaOut:
    d = _meu(db, eu, Divida, id_)
    d.prioridade = dados.prioridade
    db.commit()
    return d


@rotas.put("/dividas/{id_}/parcelas/{numero}")
def paga(id_: int, numero: int, dados: PagaIn, db: DB, eu: Eu) -> DividaOut:
    d = _meu(db, eu, Divida, id_)
    p = next((p for p in d.parcelas if p.numero == numero), None)
    if not p:
        raise HTTPException(404, "Parcela não encontrada.")
    if bool(p.paga_em) != dados.paga:
        p.paga_em = hoje() if dados.paga else None
        p.antes_do_registro = False
        db.commit()
    return d


TIPOS = {"entradas": Entrada, "dividas": Divida, "guardados": Guardado, "recebiveis": Recebivel}


def _marca(db, eu, tipo: str, id_: int, excluir: bool) -> None:
    modelo = _tipo(tipo)
    if modelo is Guardado:
        _trava(db, eu)
    _meu(db, eu, modelo, id_, excluido=not excluir).excluida_em = datetime.now(UTC) if excluir else None
    if modelo is Guardado:
        _salva_guardado(db, eu)
    else:
        db.commit()


def _tipo(tipo: str):
    if tipo not in TIPOS:
        raise HTTPException(404, "Registro não encontrado.")
    return TIPOS[tipo]


@rotas.delete("/{tipo}/{id_}", status_code=204)
def exclui(tipo: str, id_: int, db: DB, eu: Eu) -> None:
    _marca(db, eu, tipo, id_, excluir=True)


@rotas.post("/{tipo}/{id_}/restaurar", status_code=204)
def restaura(tipo: str, id_: int, db: DB, eu: Eu) -> None:
    _marca(db, eu, tipo, id_, excluir=False)
