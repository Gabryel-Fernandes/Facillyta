'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Avatar from './Avatar';
import Detalhes from './Detalhes';
import Icone from './Icone';
import { useApp } from './Provedor';
import Registrar from './Registrar';

const MENU = [['/dashboard', 'painel', 'Dashboard'], ['/extrato', 'lista', 'Extrato'], ['/metas', 'alvo', 'Metas']];
const CHAVE = 'facillyta-menu-fechado';

export default function Moldura({ children }) {
  const { dados: { usuario }, busca, setBusca, janela, setJanela } = useApp();
  const caminho = usePathname();
  const rota = useRouter();
  const [fechado, setFechado] = useState(false);
  const [gaveta, setGaveta] = useState(false);

  useEffect(() => { try { setFechado(localStorage.getItem(CHAVE) === '1'); } catch { } }, []);
  useEffect(() => { setGaveta(false); if (caminho !== '/extrato') setBusca(''); }, [caminho, setBusca]);
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && setGaveta(false);
    addEventListener('keydown', esc);
    return () => removeEventListener('keydown', esc);
  }, []);

  const alterna = () => setFechado((v) => { try { localStorage.setItem(CHAVE, v ? '0' : '1'); } catch { } return !v; });
  const registrar = () => setJanela({ tipo: 'registrar' });
  const atual = (h) => (h === caminho ? 'page' : undefined);

  return (
    <div id="app" className={`${fechado ? 'min' : ''} ${gaveta ? 'open' : ''}`}>
      <aside id="side">
        <Avatar usuario={usuario} />
        <button id="tog" onClick={alterna} aria-label={fechado ? 'Abrir menu' : 'Fechar menu'}><Icone nome="seta" /></button>
        <nav id="nav" aria-label="Menu">
          <p className="mut">Opções</p>
          {MENU.map(([h, i, l]) => <Link key={h} href={h} aria-current={atual(h)} title={l}><Icone nome={i} /><span>{l}</span></Link>)}
        </nav>
        <Link className="usr" href="/perfil" title="Perfil e configurações"><b>{usuario.nome}</b><span><Icone nome="cog" /></span></Link>
      </aside>
      <div id="shade" onClick={() => setGaveta(false)} />
      <main id="main">
        <div id="top">
          <button id="mav" onClick={() => setGaveta(true)} aria-label="Abrir menu"><Avatar usuario={usuario} /></button>
          <form id="fs" role="search" onSubmit={(e) => { e.preventDefault(); if (caminho !== '/extrato') rota.push('/extrato'); e.target.q.blur(); }}>
            <input id="q" name="q" type="search" enterKeyHint="search" autoComplete="off" placeholder="Buscar dívida ou entrada" aria-label="Buscar dívida ou entrada" value={busca} onChange={(e) => setBusca(e.target.value)} />
            <button aria-label="Buscar"><Icone nome="lupa" /></button>
          </form>
          <button className="b" onClick={registrar}><Icone nome="mais" />Registrar entrada ou saída</button>
        </div>
        <div id="view">
          {caminho !== '/dashboard' && <Link href="/dashboard" className="mut volta"><Icone nome="seta" />Dashboard</Link>}
          {children}
        </div>
      </main>
      <nav id="bar" aria-label="Atalhos">
        <Link href="/extrato" aria-current={atual('/extrato')}><Icone nome="lista" />Extrato</Link>
        <button onClick={registrar} aria-label="Registrar entrada ou saída"><Icone nome="mais" /></button>
        <Link href="/metas" aria-current={atual('/metas')}><Icone nome="alvo" />Metas</Link>
      </nav>
      {janela?.tipo === 'registrar' && <Registrar key={janela.item?.id ?? janela.aba ?? 'novo'} item={janela.item} aba={janela.aba} fecha={() => setJanela(null)} />}
      {janela?.tipo === 'detalhes' && <Detalhes id={janela.id} fecha={() => setJanela((j) => (j?.tipo === 'detalhes' ? null : j))} />}
    </div>
  );
}
