import pytest
from fastapi.testclient import TestClient

from app import modelos
from app.banco import Base, motor
from app.datas import hoje, soma_meses
from app.main import app

assert motor.url.database.endswith("_teste"), "Use um banco de teste, os dados são apagados"


@pytest.fixture(autouse=True)
def banco_limpo():
    Base.metadata.drop_all(motor)
    Base.metadata.create_all(motor)


def pessoa(tel="62955501234", nome="Ana"):
    c = TestClient(app)
    r = c.post("/api/cadastro", json={"nome": nome, "telefone": tel, "senha": "segredo-1"})
    assert r.status_code == 201, r.text
    return c, r.json()["codigo"]


def divida(c, **k):
    dados = {"quem": "Banco", "parcelada": True, "valor": 1000, "quantidade": 5, "pagas": 2, "vencimento": "2026-01-31"}
    r = c.post("/api/dividas", json=dados | k)
    assert r.status_code == 201, r.text
    return r.json()


def test_precisa_entrar():
    assert TestClient(app).get("/api/tudo").status_code == 401


def test_contas():
    c, codigo = pessoa()
    outro = TestClient(app)
    repetido = {"nome": "B", "telefone": "+55 (62) 95550-1234", "senha": "segredo-2"}
    assert outro.post("/api/cadastro", json=repetido).status_code == 409
    entra = lambda s: outro.post("/api/entrar", json={"telefone": "62955501234", "senha": s}).status_code
    assert entra("errada") == 401
    assert entra("segredo-1") == 204
    r = outro.post("/api/recuperar", json={"telefone": "62955501234", "codigo": codigo.lower(), "nova_senha": "nova-senha"})
    assert r.status_code == 200
    assert c.get("/api/tudo").status_code == 401, "sessão antiga tem que cair"
    assert outro.get("/api/tudo").status_code == 200
    r = outro.post("/api/recuperar", json={"telefone": "62955501234", "codigo": codigo, "nova_senha": "nova-senha"})
    assert r.status_code == 401, "código vale uma vez só"


def test_trava_depois_de_muitas_tentativas():
    pessoa()
    c = TestClient(app)
    cods = [c.post("/api/entrar", json={"telefone": "62955501234", "senha": "x"}).status_code for _ in range(11)]
    assert cods == [401] * 10 + [429]


def test_um_nao_ve_nem_mexe_no_do_outro():
    a, _ = pessoa()
    b, _ = pessoa("62955505678", "Bia")
    d = divida(a)["id"]
    e = a.post("/api/entradas", json={"nome": "Salário", "valor": 100, "data": "2026-01-05"}).json()["id"]
    assert b.get("/api/tudo").json()["dividas"] == []
    corpo = {"quem": "X", "parcelada": False, "valor": 1, "vencimento": "2026-01-01"}
    assert b.put(f"/api/dividas/{d}", json=corpo).status_code == 404
    assert b.put(f"/api/dividas/{d}/parcelas/3", json={"paga": True}).status_code == 404
    assert b.put(f"/api/dividas/{d}/prioridade", json={"prioridade": True}).status_code == 404
    assert b.delete(f"/api/dividas/{d}").status_code == 404
    assert b.delete(f"/api/entradas/{e}").status_code == 404
    assert b.put(f"/api/entradas/{e}", json={"nome": "X", "valor": 1, "data": "2026-01-05"}).status_code == 404


def test_parcelas():
    c, _ = pessoa()
    d = divida(c)
    assert [p["vencimento"][5:] for p in d["parcelas"]] == ["01-31", "02-28", "03-31", "04-30", "05-31"]
    assert [bool(p["paga_em"]) for p in d["parcelas"]] == [True, True, False, False, False]
    d = c.put(f"/api/dividas/{d['id']}/parcelas/5", json={"paga": True}).json()
    assert d["parcelas"][4]["paga_em"] == hoje().isoformat()
    corpo = {"quem": "Banco 2", "parcelada": True, "valor": 900, "quantidade": 5, "pagas": 3, "vencimento": "2026-01-31"}
    d = c.put(f"/api/dividas/{d['id']}", json=corpo).json()
    assert [bool(p["paga_em"]) for p in d["parcelas"]] == [True, True, False, False, True]
    assert {p["valor"] for p in d["parcelas"]} == {900}
    d = c.put(f"/api/dividas/{d['id']}", json=corpo | {"quantidade": 3, "pagas": 1}).json()
    assert [bool(p["paga_em"]) for p in d["parcelas"]] == [True, False, False]


def test_a_vista_paga_entra_no_extrato():
    c, _ = pessoa()
    p = divida(c, parcelada=False, quantidade=1, pagas=1)["parcelas"][0]
    assert p["paga_em"] == hoje().isoformat() and not p["antes_do_registro"]


def test_excluir_e_desfazer():
    c, _ = pessoa()
    d = divida(c)["id"]
    assert c.delete(f"/api/dividas/{d}").status_code == 204
    assert c.get("/api/tudo").json()["dividas"] == []
    assert c.post(f"/api/dividas/{d}/restaurar").status_code == 204
    assert len(c.get("/api/tudo").json()["dividas"]) == 1


@pytest.mark.parametrize("k,msg", [
    ({"valor": 0}, "Confira o valor."), ({"pagas": 9}, "As parcelas pagas não podem passar do total."),
    ({"quem": "  "}, "Confira quem vai receber."), ({"vencimento": "0026-01-01"}, "Confira a data."),
])
def test_recusa_dado_errado(k, msg):
    c, _ = pessoa()
    dados = {"quem": "B", "parcelada": True, "valor": 10, "quantidade": 5, "pagas": 2, "vencimento": "2026-01-31"}
    r = c.post("/api/dividas", json=dados | k)
    assert (r.status_code, r.json()["detail"]) == (422, msg)


def test_perfil():
    c, _ = pessoa()
    assert c.patch("/api/perfil", json={"nome": "Ana Maria", "meta": "2027-07-31"}).json()["nome"] == "Ana Maria"
    assert c.patch("/api/perfil", json={"foto": "data:text/html;base64,AAAA"}).status_code == 422


def test_guardado():
    c, _ = pessoa()
    outra, _ = pessoa("62955505678", "Bia")

    def mexe(valor, retirada=False, data="2026-01-10"):
        return c.post("/api/guardados", json={"valor": valor, "retirada": retirada, "data": data})

    g = mexe(1000)
    assert g.status_code == 201
    g = g.json()["id"]
    assert mexe(1001, True).status_code == 409, "não tira mais do que tem"
    assert mexe(100, True, "2026-01-09").status_code == 409, "não tira antes de ter guardado"
    r = mexe(400, True)
    assert r.status_code == 201, "tirar no mesmo dia pode"
    assert c.delete(f"/api/guardados/{g}").status_code == 409, "sobraria só a retirada"
    corpo = {"valor": 300, "retirada": False, "data": "2026-01-10"}
    assert c.put(f"/api/guardados/{g}", json=corpo).status_code == 409
    assert outra.put(f"/api/guardados/{g}", json=corpo).status_code == 404
    assert outra.get("/api/tudo").json()["guardados"] == []
    assert [x["valor"] for x in c.get("/api/tudo").json()["guardados"]] == [1000, 400], "recusado não grava"
    assert c.delete(f"/api/guardados/{r.json()['id']}").status_code == 204
    assert c.post(f"/api/guardados/{r.json()['id']}/restaurar").status_code == 204


def test_soma_meses():
    from datetime import date
    assert soma_meses(date(2026, 12, 31), 2) == date(2027, 2, 28)


def test_guardado_nao_aceita_data_futura():
    c, _ = pessoa()
    corpo = {"valor": 1, "retirada": False, "data": soma_meses(hoje(), 1).isoformat()}
    assert c.post("/api/guardados", json=corpo).status_code == 422


def test_a_receber():
    c, _ = pessoa()
    r = c.post("/api/recebiveis", json={"nome": "Freela", "valor": 500}).json()
    assert r["recebido_em"] is None and r["previsto"] is None
    url = f"/api/recebiveis/{r['id']}"
    assert c.put(url + "/recebido", json={"recebido": True}).json()["recebido_em"] == hoje().isoformat()
    assert c.put(url, json={"nome": "Freela", "valor": 450}).json()["recebido_em"], "editar não desfaz"
    assert c.put(url + "/recebido", json={"recebido": False}).json()["recebido_em"] is None
    outra, _ = pessoa("62955505678", "Bia")
    assert outra.put(url + "/recebido", json={"recebido": True}).status_code == 404
    assert outra.put(url, json={"nome": "X", "valor": 1}).status_code == 404
    assert outra.get("/api/tudo").json()["recebiveis"] == []
    assert c.delete(url).status_code == 204
    assert c.post(url + "/restaurar").status_code == 204
