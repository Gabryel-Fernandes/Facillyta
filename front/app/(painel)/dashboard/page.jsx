'use client';
import Link from 'next/link';
import { useState } from 'react';
import Grafico, { SERIES } from '@/componentes/Grafico';
import Icone from '@/componentes/Icone';
import LinhaExtrato from '@/componentes/LinhaExtrato';
import { useApp } from '@/componentes/Provedor';
import { abertas, aReceber, extrato, guardado, jaPago, proxima, serie, situacao, totalAReceber } from '@/lib/calculos';
import { dataBR, diasAte, plural, reais, reaisCurto } from '@/lib/formato';

const quando = (p, n) => (n < 0 ? dataBR(p.vencimento) : n === 0 ? 'Hoje' : n === 1 ? 'Amanhã' : `Em ${n} dias`);

export default function Dashboard() {
  const { dados, acoes, setJanela } = useApp();
  const [recebendo, setRecebendo] = useState(null);
  const [periodo, setPeriodo] = useState(6);
  const [mostra, setMostra] = useState('tudo');
  const sit = situacao(dados);
  const lista = abertas(dados.dividas);
  const quitadas = dados.dividas.length - lista.length;
  const meses = serie(dados, periodo);
  const agora = meses.at(-1);
  const ultimas = dados.dividas
    .flatMap((d) => d.parcelas.filter((p) => p.paga_em && !p.antes_do_registro).map((p) => ({ d, p })))
    .sort((a, b) => b.p.paga_em.localeCompare(a.p.paga_em)).slice(0, 2);
  const abre = (d) => setJanela({ tipo: 'detalhes', id: d.id });
  const pendentes = aReceber(dados.recebiveis);
  const recebe = async (r) => { setRecebendo(r.id); await acoes.recebe(r, true); setRecebendo(null); };
  const eventos = extrato(dados).slice(0, 6);

  return <>
    <section className="pn">
      <div className="gh">
        <div>
          <select aria-label="Período" value={periodo} onChange={(e) => setPeriodo(Number(e.target.value))}>
            {[3, 6, 12].map((n) => <option key={n} value={n}>{n} meses</option>)}
          </select>
          <select aria-label="O que mostrar" value={mostra} onChange={(e) => setMostra(e.target.value)}>
            <option value="tudo">Tudo</option><option value="entrou">Entradas</option><option value="falta">Dívidas</option><option value="pago">Pagas</option><option value="guardado">Guardado</option><option value="receber">A receber</option>
          </select>
        </div>
        <div className={`sit ${sit.cor}`}><Icone nome={sit.cor === 'ok' ? 'ok' : 'al'} /><div><b>{sit.titulo}</b><small>{sit.texto}</small></div></div>
      </div>
      <div className="leg">
        <div style={{ '--c': 'var(--in)' }}><p>Entrou</p><b className="num">{reaisCurto(agora.entrou)}</b><small className="mut">neste mês</small></div>
        <div style={{ '--c': 'var(--div)' }}><p>Falta pagar</p><b className="num">{reaisCurto(agora.falta)}</b><small className="mut">{plural(lista.length, 'dívida', 'dívidas')}</small></div>
        <div style={{ '--c': 'var(--pago)' }}><p>Já pago</p><b className="num">{reaisCurto(jaPago(dados.dividas))}</b><small className="mut">{plural(quitadas, 'quitada', 'quitadas')}</small></div>
        <div style={{ '--c': 'var(--guar)' }}><p>Guardado</p><b className="num">{reaisCurto(guardado(dados.guardados))}</b><button className="mut mexe" onClick={() => setJanela({ tipo: 'registrar', aba: 'guardado' })}>guardar ou tirar</button></div>
        <div style={{ '--c': 'var(--rec)' }}><p>A receber</p><b className="num">{reaisCurto(totalAReceber(dados.recebiveis))}</b><button className="mut mexe" onClick={() => setJanela({ tipo: 'registrar', aba: 'receber' })}>adicionar</button></div>
      </div>
      <Grafico meses={meses} mostra={mostra} />
      <details><summary>Ver em tabela</summary>
        <table><thead><tr><th>Mês</th>{SERIES.map((s) => <th key={s.chave}>{s.nome}</th>)}</tr></thead>
          <tbody>{meses.map((m) => <tr key={m.mes}><td>{m.mes.slice(5)}/{m.mes.slice(2, 4)}</td>{SERIES.map((s) => <td key={s.chave} className="num">{reaisCurto(m[s.chave])}</td>)}</tr>)}</tbody></table>
      </details>
    </section>
    {pendentes.length > 0 && <section className="pn">
      <div className="hd"><h2>A receber</h2></div>
      {pendentes.map((r) => <div key={r.id} className="rc">
        <button onClick={() => setJanela({ tipo: 'registrar', item: r })}><b>{r.nome}</b><span className="mut">{r.previsto ? `${diasAte(r.previsto) < 0 ? 'Era pra' : 'Pra'} ${dataBR(r.previsto)}` : 'Sem data'}</span></button>
        <b className="num">{reais(r.valor)}</b>
        <button className="b s" disabled={recebendo === r.id} onClick={() => recebe(r)}>Recebi</button>
      </div>)}
    </section>}
    <div className="two">
      <section className="pn">
        <div className="hd"><h2>Extrato</h2><Link href="/extrato">Ver tudo</Link></div>
        {eventos.map((e, i) => <LinhaExtrato key={i} e={e} />)}
        {!eventos.length && <p className="empty">Nada registrado ainda. Toque em registrar pra começar.</p>}
      </section>
      <section className="pn wine">
        <div className="hd"><h2>Metas mais próximas</h2><Link href="/metas">Ver tudo</Link></div>
        {lista.slice(0, 5).map((d) => {
          const p = proxima(d);
          const n = diasAte(p.vencimento);
          return <button key={d.id} className="mt" onClick={() => abre(d)}>
            <span className="w">{quando(p, n)}</span><span className="v num"><b>{reais(p.valor)}</b></span><span className="q">{d.quem}</span>
            <span className="st"><span className={`tag ${n < 0 ? 'x' : ''}`}>{n < 0 ? 'VENCEU' : d.prioridade ? 'Prioridade' : dataBR(p.vencimento).slice(0, 5)}</span></span>
          </button>;
        })}
        {ultimas.map(({ d, p }) => <button key={`${d.id}-${p.numero}`} className="mt pg" onClick={() => abre(d)}>
          <span className="w">{dataBR(p.paga_em)}</span><span className="v num">{reais(p.valor)}</span><span className="q">{d.quem}</span><span className="st">pago</span>
        </button>)}
        {!lista.length && !ultimas.length && <p className="empty" style={{ color: '#f1d0d0' }}>Nenhuma dívida registrada.</p>}
      </section>
    </div>
  </>;
}
