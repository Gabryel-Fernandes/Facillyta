import { hoje, paraData, reais, plural, somaMeses } from './formato.js';

const soma = (lista, f) => lista.reduce((t, x) => t + f(x), 0);

export const proxima = (d) => d.parcelas.find((p) => !p.paga_em);
export const resta = (d) => soma(d.parcelas, (p) => (p.paga_em ? 0 : p.valor));
export const total = (d) => soma(d.parcelas, (p) => p.valor);
export const pagas = (d) => d.parcelas.filter((p) => p.paga_em).length;
export const jaPago = (dividas) => soma(dividas, (d) => total(d) - resta(d));

export const nomeGuardado = (g) => g.nome || 'Dinheiro guardado';
export const guardado = (lista) => soma(lista, (g) => (g.retirada ? -g.valor : g.valor));

const recebidas = ({ entradas, recebiveis }) => [
  ...entradas,
  ...recebiveis.filter((r) => r.recebido_em).map((r) => ({ valor: r.valor, data: r.recebido_em })),
];
export const aReceber = (lista) => lista.filter((r) => !r.recebido_em)
  .sort((a, b) => (a.previsto ?? '9999').localeCompare(b.previsto ?? '9999'));
export const totalAReceber = (lista) => soma(aReceber(lista), (r) => r.valor);

export function abertas(dividas) {
  const h = hoje();
  return dividas.filter(proxima).sort((a, b) => {
    const x = proxima(a).vencimento;
    const y = proxima(b).vencimento;
    return (y < h) - (x < h) || b.prioridade - a.prioridade || x.localeCompare(y);
  });
}

export function extrato({ entradas, dividas, guardados, recebiveis }) {
  const o = entradas.map((e) => ({ tipo: 'entrada', id: e.id, valor: e.valor, nome: e.nome, texto: 'Entrada', data: e.data }));
  for (const g of guardados) {
    o.push({ tipo: 'guardado', id: g.id, valor: g.valor, nome: nomeGuardado(g), texto: g.retirada ? 'Tirado do guardado' : 'Guardado', data: g.data });
  }
  for (const r of recebiveis) {
    o.push(r.recebido_em
      ? { tipo: 'entrada', recebivel: true, id: r.id, valor: r.valor, nome: r.nome, texto: 'Entrada, valor recebido', data: r.recebido_em }
      : { tipo: 'receber', recebivel: true, id: r.id, valor: r.valor, nome: r.nome, texto: 'A receber', data: r.registrado_em });
  }
  for (const d of dividas) {
    const n = d.parcelas.length;
    o.push({ tipo: 'divida', id: d.id, valor: total(d), nome: d.quem, texto: d.parcelada ? `Saída, parcelada em ${n}x` : 'Saída à vista', data: d.registrada_em });
    for (const p of d.parcelas) {
      if (p.paga_em && !p.antes_do_registro) {
        o.push({ tipo: 'pagamento', id: d.id, valor: p.valor, nome: d.quem, texto: d.parcelada ? `Parcela ${p.numero} de ${n} paga` : 'Pagamento', data: p.paga_em });
      }
    }
  }
  return o.sort((a, b) => b.data.localeCompare(a.data));
}

export function serie(dados, n) {
  const { dividas, guardados, recebiveis } = dados;
  const entradas = recebidas(dados);
  const inicio = `${hoje().slice(0, 7)}-01`;
  return Array.from({ length: n }, (_, i) => {
    const mes = somaMeses(inicio, i - n + 1).slice(0, 7);
    const fim = `${mes}-99`;
    return {
      mes,
      entrou: soma(entradas.filter((e) => e.data.slice(0, 7) === mes), (e) => e.valor),
      falta: soma(dividas.filter((d) => d.registrada_em <= fim), (d) =>
        soma(d.parcelas, (p) => (p.antes_do_registro || (p.paga_em && p.paga_em <= fim) ? 0 : p.valor))),
      pago: soma(dividas, (d) =>
        soma(d.parcelas, (p) => (p.paga_em && !p.antes_do_registro && p.paga_em.slice(0, 7) === mes ? p.valor : 0))),
      guardado: guardado(guardados.filter((g) => g.data <= fim)),
      receber: soma(recebiveis, (r) => (r.registrado_em <= fim && !(r.recebido_em && r.recebido_em <= fim) ? r.valor : 0)),
    };
  });
}

export function situacao(dados) {
  const { dividas } = dados;
  const entradas = recebidas(dados);
  const h = hoje();
  const mes = h.slice(0, 7);
  const ps = dividas.flatMap((d) => d.parcelas);
  if (!ps.length && !entradas.length) return { cor: 'nd', titulo: 'Sem registros', texto: 'registre a primeira entrada' };
  const atrasadas = ps.filter((p) => !p.paga_em && p.vencimento < h).length;
  if (atrasadas) return { cor: 'no', titulo: 'Situação negativa', texto: plural(atrasadas, 'parcela atrasada', 'parcelas atrasadas') };
  const entrou = soma(entradas.filter((e) => e.data.slice(0, 7) === mes), (e) => e.valor);
  const contas = soma(ps, (p) => {
    const doMes = p.paga_em ? !p.antes_do_registro && p.paga_em.slice(0, 7) === mes : p.vencimento.slice(0, 7) <= mes;
    return doMes ? p.valor : 0;
  });
  const sobra = entrou - contas;
  return sobra < 0
    ? { cor: 'no', titulo: 'Situação negativa', texto: `faltam ${reais(-sobra)} pra fechar o mês` }
    : { cor: 'ok', titulo: 'Situação positiva', texto: `sobram ${reais(sobra)} no mês` };
}

export function metaGeral({ usuario, dividas }) {
  const falta = soma(dividas, resta);
  const tudo = soma(dividas, total);
  const a = paraData(hoje());
  const b = paraData(usuario.meta);
  const meses = Math.max(1, (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth());
  return { falta, tudo, porMes: Math.ceil(falta / meses), feito: tudo ? Math.floor(((tudo - falta) / tudo) * 100) : 0 };
}

export function planilha({ entradas, dividas, guardados, recebiveis }) {
  const cel = (v) => {
    let s = String(v ?? '');
    if (/^[=+\-@\t]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const v = (c) => (c / 100).toFixed(2).replace('.', ',');
  const linhas = [['Tipo', 'Nome', 'Parcela', 'Valor', 'Data ou vencimento', 'Paga ou recebida em', 'Registrada em']];
  for (const e of entradas) linhas.push(['Entrada', e.nome, '', v(e.valor), e.data, '', '']);
  for (const r of recebiveis) linhas.push([r.recebido_em ? 'Recebido' : 'A receber', r.nome, '', v(r.valor), r.previsto, r.recebido_em, r.registrado_em]);
  for (const g of guardados) linhas.push([g.retirada ? 'Tirado do guardado' : 'Guardado', g.nome, '', v(g.valor), g.data, '', '']);
  for (const d of dividas) for (const p of d.parcelas) {
    linhas.push(['Dívida', d.quem, `${p.numero} de ${d.parcelas.length}`, v(p.valor), p.vencimento, p.paga_em, d.registrada_em]);
  }
  return `\uFEFF${linhas.map((l) => l.map(cel).join(';')).join('\r\n')}`;
}
