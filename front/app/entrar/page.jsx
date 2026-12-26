'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Campo from '@/componentes/Campo';
import Icone from '@/componentes/Icone';
import { api } from '@/lib/api';

const VAZIO = { nome: '', telefone: '', senha: '', codigo: '', lembrar: true };

export default function Entrar() {
  const rota = useRouter();
  const [modo, setModo] = useState('entrar');
  const [f, setF] = useState(VAZIO);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [lento, setLento] = useState(false);
  const [codigo, setCodigo] = useState('');
  const campo = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  const troca = (m) => { setModo(m); setErro(''); };

  useEffect(() => { api('GET', '/saude').catch(() => {}); }, []);

  async function envia(e) {
    e.preventDefault();
    setErro('');
    if (modo === 'cadastro' && !f.nome.trim()) return setErro('Coloque seu nome.');
    if (f.telefone.replace(/\D/g, '').length < 10) return setErro('Digite o número com DDD.');
    if (modo !== 'entrar' && f.senha.length < 8) return setErro('Use uma senha com pelo menos 8 caracteres.');
    setEnviando(true);
    const t = setTimeout(() => setLento(true), 4000);
    try {
      if (modo === 'entrar') {
        await api('POST', '/entrar', { telefone: f.telefone, senha: f.senha, lembrar: f.lembrar });
        rota.replace('/dashboard');
        return;
      }
      const r = modo === 'cadastro'
        ? await api('POST', '/cadastro', { nome: f.nome, telefone: f.telefone, senha: f.senha })
        : await api('POST', '/recuperar', { telefone: f.telefone, codigo: f.codigo, nova_senha: f.senha });
      setCodigo(r.codigo);
    } catch (x) {
      setErro(x.message);
    } finally {
      clearTimeout(t);
      setLento(false);
      setEnviando(false);
    }
  }

  const numero = <Campo id="a-tel" rotulo="Número" type="tel" inputMode="tel" autoComplete="tel" placeholder="(62) 90000-0000" {...campo('telefone')} />;
  const senha = (rotulo, ac) => <Campo id="a-senha" rotulo={rotulo} type="password" autoComplete={ac} {...campo('senha')} />;
  const botao = (texto) => <button className="b" disabled={enviando}>{enviando ? (lento ? 'Acordando o servidor…' : 'Só um instante…') : texto}</button>;
  const link = (m, texto) => <button type="button" className="lk" onClick={() => troca(m)}>{texto}</button>;

  return (
    <main id="auth">
      <svg viewBox="0 0 800 1000" preserveAspectRatio="none" fill="none" strokeWidth="3" aria-hidden="true">
        <path stroke="#35a853" d="M-20 700 40 10 330 1010M480 880 620 0" /><path stroke="#1aa5c4" d="M-10 660 190 110 860 960" /><path stroke="#f0444a" d="M60 1010 350 770 470 900M400 1010 800 500" />
      </svg>
      <section className="brand">
        <p className="q">Sua vida tá difícil?</p><div className="logo">Facillyta</div><p className="t">Sua vida financeira em um clique</p>
        <ul>{[['mais', 'Registre'], ['painel', 'Acompanhe'], ['alvo', 'Quite']].map(([i, l]) => <li key={l}><span><Icone nome={i} /></span>{l}</li>)}</ul>
      </section>
      <section className="pane">
        {codigo ? <form onSubmit={(e) => { e.preventDefault(); rota.replace('/dashboard'); }}>
          <h1>Guarde este código</h1>
          <p>Se esquecer a senha, é com ele que você entra de novo. Ele só aparece agora, então tire um print ou anote.</p>
          <p className="cod" id="codigo">{codigo}</p>
          <button className="b">Já guardei</button>
        </form> : <form onSubmit={envia} noValidate>
          {modo === 'entrar' && <><h1>Entrar agora</h1>{numero}{senha('Senha', 'current-password')}
            <div className="row"><label className="chk"><input type="checkbox" checked={f.lembrar} onChange={(e) => setF({ ...f, lembrar: e.target.checked })} />Lembrar de mim</label>{link('recuperar', 'Esqueci a senha')}</div>
            {botao('Entrar')}<div className="row"><span>Não tem conta?</span>{link('cadastro', 'Criar conta')}</div></>}
          {modo === 'cadastro' && <><h1>Criar conta</h1><Campo id="a-nome" rotulo="Nome" autoComplete="name" maxLength={80} {...campo('nome')} />{numero}{senha('Senha', 'new-password')}
            {botao('Criar conta')}<div className="row"><span>Já tem conta?</span>{link('entrar', 'Entrar')}</div></>}
          {modo === 'recuperar' && <><h1>Recuperar senha</h1><p>Use o código que apareceu quando você criou a conta.</p>{numero}<Campo id="a-codigo" rotulo="Código de recuperação" autoComplete="off" {...campo('codigo')} />{senha('Nova senha', 'new-password')}
            {botao('Trocar senha')}{link('entrar', 'Voltar')}</>}
          {erro && <p className="err" role="alert">{erro}</p>}
        </form>}
      </section>
    </main>
  );
}
