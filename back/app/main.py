from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from .rotas import contas, dinheiro

app = FastAPI(title="Facillyta", docs_url="/api/docs", openapi_url="/api/openapi.json", redoc_url=None)

NOMES = {
    "nome": "o nome", "previsto": "a data", "quem": "quem vai receber", "valor": "o valor", "data": "a data", "vencimento": "a data",
    "quantidade": "o número de parcelas", "pagas": "as parcelas pagas", "foto": "a foto", "meta": "a data",
}


@app.exception_handler(RequestValidationError)
def dados_invalidos(_: Request, exc: RequestValidationError) -> JSONResponse:
    e = exc.errors()[0]
    campo = str(e["loc"][-1])
    msg = str(e["ctx"]["error"]) if e["type"] == "value_error" else f"Confira {NOMES.get(campo, 'os dados')}."
    return JSONResponse({"detail": msg}, 422)


@app.get("/api/saude")
def saude() -> dict[str, bool]:
    return {"ok": True}


app.include_router(contas.rotas, prefix="/api")
app.include_router(dinheiro.rotas, prefix="/api")
