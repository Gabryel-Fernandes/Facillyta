'use client';
import { useEffect, useRef, useState } from 'react';
import { paraData, reaisCurto } from '@/lib/formato';

export const SERIES = [
  { chave: 'entrou', nome: 'Entrou', cor: 'var(--in)' },
  { chave: 'falta', nome: 'Falta pagar', cor: 'var(--div)' },
  { chave: 'pago', nome: 'Pago', cor: 'var(--pago)' },
  { chave: 'guardado', nome: 'Guardado', cor: 'var(--guar)', extra: true },
  { chave: 'receber', nome: 'A receber', cor: 'var(--rec)', extra: true, traco: '7 7' },
];
const PASSOS = [2e4, 5e4, 1e5, 2e5, 25e4, 5e5, 1e6, 2e6, 25e5, 5e6, 1e7, 2e7, 5e7, 1e8, 1e9];
const eixo = (c) => (c >= 1e5 ? `${(c / 1e5).toLocaleString('pt-BR')} mil` : String(c / 100));
const nomeMes = (m, o) => paraData(`${m}-01`).toLocaleDateString('pt-BR', o).replace('.', '');

export default function Grafico({ meses, mostra }) {
  const caixa = useRef();
  const [L, setL] = useState({ w: 0, h: 320 });
  const [foco, setFoco] = useState(null);
  useEffect(() => {
    const svg = caixa.current.querySelector('svg');
    const ro = new ResizeObserver(() => setL({ w: svg.clientWidth, h: svg.clientHeight }));
    ro.observe(svg);
    return () => ro.disconnect();
  }, []);

  const { w: W, h: H } = L;
  const series = SERIES.filter((s) => (mostra === 'tudo' ? !s.extra || meses.some((m) => m[s.chave] > 0) : s.chave === mostra));
  const n = meses.length;
  const barras = W < 560;
  const [esq, dir, topo, base] = [barras ? 48 : 62, 10, 14, 30];
  const maior = Math.max(40000, ...meses.flatMap((m) => series.map((s) => m[s.chave])));
  const passo = PASSOS.find((s) => maior / s <= 4) || maior / 4;
  const teto = Math.ceil(maior / passo) * passo;
  const y = (c) => topo + (H - topo - base) * (1 - c / teto);
  const faixa = (W - esq - dir) / n;
  const x = (i) => (barras ? esq + faixa * (i + 0.5) : esq + 18 + ((W - esq - dir - 36) * i) / (n - 1));
  const vao = n > 6 ? 1 : 2;
  const larg = Math.min(26, (faixa - (n > 6 ? 4 : 10)) / series.length - vao);

  const aponta = (e) => {
    const px = e.clientX - caixa.current.getBoundingClientRect().left;
    setFoco(meses.reduce((b, _, k) => (Math.abs(x(k) - px) < Math.abs(x(b) - px) ? k : b), 0));
  };
  const barra = (v, i, j) => {
    const X = x(i) - ((larg + vao) * series.length) / 2 + j * (larg + vao);
    const h = H - base - y(v);
    const r = Math.min(4, h, larg / 2);
    return `M${X} ${H - base}v${-(h - r)}q0 ${-r} ${r} ${-r}h${larg - 2 * r}q${r} 0 ${r} ${r}v${h - r}z`;
  };
  const m = foco !== null && meses[foco];

  return (
    <div id="ch" ref={caixa}>
      <svg role="img" aria-label="Entradas, dívidas em aberto, pagamentos, dinheiro guardado e a receber por mês" onPointerMove={aponta} onPointerDown={aponta} onPointerLeave={() => setFoco(null)}>
        {W > 0 && <>
          {Array.from({ length: Math.round(teto / passo) + 1 }, (_, i) => i * passo).map((t) => (
            <g key={t}><line x1={esq} x2={W - dir} y1={y(t)} y2={y(t)} stroke="var(--ln)" /><text x={esq - 8} y={y(t) + 4} textAnchor="end">{eixo(t)}</text></g>
          ))}
          {meses.map((q, i) => (n < 9 || W > 760 || i % 2 === 1) && <text key={q.mes} x={x(i)} y={H - 8} textAnchor="middle">{nomeMes(q.mes, { month: 'short' })}</text>)}
          {m && <line x1={x(foco)} x2={x(foco)} y1={topo} y2={H - base} stroke="#fff" strokeOpacity=".5" />}
          {barras
            ? meses.map((q, i) => series.map((s, j) => q[s.chave] > 0 && <path key={q.mes + s.chave} fill={s.cor} d={barra(q[s.chave], i, j)} />))
            : series.map((s) => <g key={s.chave}>
              <polyline fill="none" stroke={s.cor} strokeWidth="3" strokeDasharray={s.traco} strokeLinejoin="round" strokeLinecap="round" points={meses.map((q, i) => `${x(i)},${y(q[s.chave])}`).join(' ')} />
              {meses.map((q, i) => <circle key={q.mes} cx={x(i)} cy={y(q[s.chave])} r="5" fill={s.cor} stroke="var(--pn)" strokeWidth="2" />)}
            </g>)}
        </>}
      </svg>
      {m && <div id="tip" style={{ left: x(foco) + 224 > W ? Math.max(0, x(foco) - 222) : x(foco) + 12 }}>
        <b>{nomeMes(m.mes, { month: 'long', year: 'numeric' })}</b>
        {series.map((s) => <div key={s.chave}><span><i style={{ display: 'inline-block', width: 9, height: 9, borderRadius: 3, background: s.cor }} /> {s.nome}</span><b className="num">{reaisCurto(m[s.chave])}</b></div>)}
      </div>}
    </div>
  );
}
