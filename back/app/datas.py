from calendar import monthrange
from datetime import date, datetime
from zoneinfo import ZoneInfo

FUSO = ZoneInfo("America/Sao_Paulo")


def hoje() -> date:
    return datetime.now(FUSO).date()


def soma_meses(d: date, n: int) -> date:
    ano, mes = divmod(d.year * 12 + d.month - 1 + n, 12)
    return date(ano, mes + 1, min(d.day, monthrange(ano, mes + 1)[1]))


def meta_padrao() -> date:
    h = hoje()
    return date(h.year + (h.month > 6), 7, 31)
