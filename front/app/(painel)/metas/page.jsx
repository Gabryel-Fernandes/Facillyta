'use client';
import { useState } from 'react';
import Icone from '@/componentes/Icone';
import { useApp } from '@/componentes/Provedor';
import { abertas, metaGeral, pagas, proxima, resta, total } from '@/lib/calculos';
import { dataBR, diasAte, plural, reais, reaisCurto, textoPrazo } from '@/lib/formato';

function Cartao({ d, meta }) {
  const { acoes, setJanela } = useApp();
  const [pagando, setPagando] = useState(false);
  const p = proxima(d);
  const n = d.parcelas.length;
  const depois = d.parcelas.filter((x) => !x.paga_em && x.vencimento > meta).length;
  const paga = async () => { setPagando(true); await acoes.paga(d, p.numero, true); setPagando(false); };
  return (
    <article className="pn cd">
      <div className="hd">
        <div><b>{d.quem}</b><p className="mut">{d.parcelada ? `${pagas(d)} de ${n} parcelas pagas` : 'À vista'}</p></div>
        {p && <button className="st1" aria-pressed={d.prioridade} aria-label={`Priorizar ${d.quem}`} title="Priorizar" onClick={() => acoes.prioriza(d)}><Icone nome="star" /></button>}
      </div>
      <div className="pr"><i style={{ width: `${(pagas(d) / n) * 100}%` }} /></div>
      {p ? <>
        <div className="row"><div><b className="num" style={{ fontSize: 22 }}>{reais(p.valor)}</b><p className="mut">{dataBR(p.vencimento)}</p></div><span className={`tag ${diasAte(p.vencimento) < 0 ? 'x' : ''}`}>{textoPrazo(diasAte(p.vencimento))}</span></div>
        <p className="mut">Restam {reais(resta(d))} no total</p>
        {depois > 0 && <p className="warn">Vai até {dataBR(d.parcelas.at(-1).vencimento).slice(3)}, depois da sua meta. Precisa antecipar {d.parcelada ? plural(depois, 'parcela', 'parcelas') : 'o pagamento'}.</p>}
      </> : <p>Quitada, {reais(total(d))} pagos.</p>}
      <div className="ac">
        {p && <button className="b" disabled={pagando} onClick={paga}>{d.parcelada ? 'Pagar parcela' : 'Marcar paga'}</button>}
        <button className="b s" onClick={() => setJanela({ tipo: 'detalhes', id: d.id })}>Detalhes</button>
      </div>
    </article>
  );
}

export default function Metas() {
  const { dados } = useApp();
  const [quitadas, setQuitadas] = useState(false);
  const { meta } = dados.usuario;
  const g = metaGeral(dados);
  const dias = diasAte(meta);
  const lista = quitadas ? dados.dividas.filter((d) => !proxima(d)) : abertas(dados.dividas);
  return <>
    <h1>Metas</h1>
    <section className="pn wine goal">
      <div>
        <p style={{ margin: '0 0 6px' }}>{g.falta || !g.tudo ? 'Falta pagar' : 'Você zerou tudo'}</p>
        <div className="big num">{reaisCurto(g.falta)}</div>
        <p>{dias >= 0 ? `${plural(dias, 'dia', 'dias')} até ${dataBR(meta)}, a data pra não dever mais nada.` : `A data da meta passou em ${dataBR(meta)}. Troque no perfil.`}</p>
      </div>
      <dl><div><dt>Precisa pagar por mês</dt><dd className="num">{reaisCurto(g.porMes)}</dd></div><div><dt>Já quitado</dt><dd>{g.feito}%</dd></div></dl>
      <div className="pr"><i style={{ width: `${g.feito}%` }} /></div>
    </section>
    <div className="seg"><button aria-pressed={!quitadas} onClick={() => setQuitadas(false)}>Em aberto</button><button aria-pressed={quitadas} onClick={() => setQuitadas(true)}>Quitadas</button></div>
    <div className="cards">
      {lista.map((d) => <Cartao key={d.id} d={d} meta={meta} />)}
      {!lista.length && <p className="empty">{quitadas ? 'Nenhuma dívida quitada ainda.' : 'Nenhuma dívida em aberto.'}</p>}
    </div>
  </>;
}
