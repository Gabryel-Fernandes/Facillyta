'use client';
import { useState } from 'react';
import LinhaExtrato from '@/componentes/LinhaExtrato';
import { useApp } from '@/componentes/Provedor';
import { extrato } from '@/lib/calculos';
import { dataBR, plural, reais } from '@/lib/formato';

const FILTROS = [['tudo', 'Tudo'], ['entrada', 'Entradas'], ['divida', 'Dívidas'], ['pagamento', 'Pagamentos'], ['guardado', 'Guardado'], ['receber', 'A receber']];
const simples = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u00a0/g, ' ');

export default function Extrato() {
  const { dados, busca } = useApp();
  const [filtro, setFiltro] = useState('tudo');
  const q = simples(busca.trim());
  const lista = extrato(dados).filter((e) => (filtro === 'tudo' || e.tipo === filtro)
    && (!q || simples(`${e.nome} ${e.texto} ${reais(e.valor)} ${dataBR(e.data)}`).includes(q)));
  return <>
    <div className="row"><h1>Extrato</h1><div className="seg">{FILTROS.map(([k, l]) => <button key={k} aria-pressed={filtro === k} onClick={() => setFiltro(k)}>{l}</button>)}</div></div>
    <section className="pn">
      {q && <p className="mut" style={{ paddingBottom: 10 }}>{plural(lista.length, 'resultado', 'resultados')} pra “{busca.trim()}”</p>}
      {lista.map((e, i) => <LinhaExtrato key={i} e={e} />)}
      {!lista.length && <p className="empty">Nada por aqui.</p>}
    </section>
  </>;
}
