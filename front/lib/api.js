const espera = (ms) => new Promise((r) => setTimeout(r, ms));

export class ErroApi extends Error {
  constructor(mensagem, status) {
    super(mensagem);
    this.status = status;
  }
}

export async function api(metodo, caminho, corpo) {
  const vezes = metodo === 'GET' ? 5 : 1;
  for (let i = 1; ; i++) {
    let r;
    try {
      r = await fetch(`/api${caminho}`, {
        method: metodo,
        headers: corpo ? { 'Content-Type': 'application/json' } : undefined,
        body: corpo ? JSON.stringify(corpo) : undefined,
        cache: 'no-store',
      });
    } catch { }
    if (r?.status === 204) return null;
    const json = r?.headers.get('content-type')?.includes('json') ? await r.json().catch(() => null) : null;
    if (r?.ok && json) return json;
    if (json?.detail) throw new ErroApi(json.detail, r.status);
    if (i >= vezes) throw new ErroApi('Não consegui falar com o servidor. Espere um pouco e tente de novo.', r?.status ?? 0);
    await espera(3000 * i);
  }
}
