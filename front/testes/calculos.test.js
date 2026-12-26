import assert from 'node:assert/strict';
import test from 'node:test';
import { abertas, extrato, metaGeral, planilha, serie, situacao } from '../lib/calculos.js';
import { centavos, hoje, somaMeses } from '../lib/formato.js';

const p = (numero, vencimento, paga_em = null, antes = false) => ({ numero, vencimento, valor: 1000, paga_em, antes_do_registro: antes });
const divida = (id, parcelas, extra = {}) => ({ id, quem: `D${id}`, parcelada: true, prioridade: false, registrada_em: hoje(), parcelas, ...extra });
const h = hoje();
const depois = somaMeses(h, 2);

test('lê dinheiro do jeito que se digita aqui', () => {
  assert.deepEqual(['1.234,56', '1234.56', '1.234', '50', 'R$ 7,5', '', 'abc'].map(centavos), [123456, 123456, 123400, 5000, 750, 0, 0]);
});
test('mês curto não pula pro seguinte', () => assert.equal(somaMeses('2026-12-31', 2), '2027-02-28'));
test('atrasada vem antes de priorizada, que vem antes das outras', () => {
  const l = abertas([divida(1, [p(1, somaMeses(h, 1))]), divida(2, [p(1, depois)], { prioridade: true }), divida(3, [p(1, somaMeses(h, -1))]), divida(4, [p(1, h, h)])]);
  assert.deepEqual(l.map((d) => d.id), [3, 2, 1]);
});
test('situação', () => {
  const e = [{ id: 1, nome: 'S', valor: 1500, data: h }];
  assert.equal(situacao({ entradas: [], dividas: [], recebiveis: [] }).cor, 'nd');
  assert.equal(situacao({ entradas: e, recebiveis: [], dividas: [divida(1, [p(1, h)])] }).cor, 'ok');
  assert.equal(situacao({ entradas: e, recebiveis: [], dividas: [divida(1, [p(1, h)]), divida(2, [p(1, h)])] }).cor, 'no');
  assert.equal(situacao({ entradas: e, recebiveis: [], dividas: [divida(1, [p(1, somaMeses(h, -1))])] }).texto, '1 parcela atrasada');
});
test('pagas antes do registro ficam fora do extrato e do gráfico, mas contam na meta', () => {
  const d = [divida(1, [p(1, h, h, true), p(2, h, h), p(3, depois), p(4, depois)])];
  assert.equal(extrato({ entradas: [], dividas: d, guardados: [], recebiveis: [] }).length, 2);
  assert.deepEqual(serie({ entradas: [], dividas: d, guardados: [], recebiveis: [] }, 1)[0], { mes: h.slice(0, 7), entrou: 0, falta: 2000, pago: 1000, guardado: 0, receber: 0 });
  const m = metaGeral({ usuario: { meta: depois }, dividas: d });
  assert.deepEqual([m.falta, m.porMes, m.feito], [2000, 1000, 50]);
});
test('planilha não deixa nome virar fórmula', () => {
  assert.match(planilha({ entradas: [{ nome: '=1+1', valor: 1, data: h }], dividas: [], guardados: [], recebiveis: [] }), /"'=1\+1"/);
});
test('guardado acumula, desconta o que saiu e não mexe na situação', () => {
  const guardados = [{ id: 1, nome: '', valor: 5000, retirada: false, data: somaMeses(h, -1) }, { id: 2, nome: '', valor: 2000, retirada: true, data: h }];
  const d = { entradas: [{ id: 1, nome: 'S', valor: 1500, data: h }], dividas: [], guardados, recebiveis: [] };
  assert.deepEqual(serie(d, 3).map((m) => m.guardado), [0, 5000, 3000]);
  assert.equal(serie(d, 1)[0].entrou, 1500);
  assert.deepEqual(situacao(d), situacao({ ...d, guardados: [] }));
});
test('a receber só vira entrada depois de confirmado', () => {
  const r = { id: 1, nome: 'Freela', valor: 900, previsto: null, registrado_em: somaMeses(h, -1), recebido_em: null };
  const d = { entradas: [], dividas: [divida(1, [p(1, h)])], guardados: [], recebiveis: [r] };
  assert.deepEqual(serie(d, 3).map((m) => [m.entrou, m.receber]), [[0, 0], [0, 900], [0, 900]]);
  assert.match(situacao(d).texto, /10,00/);
  const ok = { ...d, recebiveis: [{ ...r, recebido_em: h }] };
  assert.deepEqual(serie(ok, 2).map((m) => [m.entrou, m.receber]), [[0, 900], [900, 0]]);
  assert.match(situacao(ok).texto, /1,00/);
  assert.equal(extrato(ok).filter((e) => e.tipo === 'entrada').length, 1);
});
