'use client';
import { useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';

const NOMES = { entradas: ['Entrada', 'Entrada excluída'], dividas: ['Saída', 'Dívida excluída'], guardados: ['Movimentação', 'Movimentação excluída'], recebiveis: ['Valor a receber', 'Valor a receber excluído'] };

const Contexto = createContext(null);
export const useApp = () => useContext(Contexto);

export default function Provedor({ children }) {
  const rota = useRouter();
  const [dados, setDados] = useState(null);
  const [falha, setFalha] = useState('');
  const [lento, setLento] = useState(false);
  const [busca, setBusca] = useState('');
  const [aviso, setAviso] = useState(null);
  const [janela, setJanela] = useState(null);
  const relogio = useRef();

  const carrega = useCallback(async () => {
    setFalha('');
    const t = setTimeout(() => setLento(true), 4000);
    try {
      setDados(await api('GET', '/tudo'));
    } catch (e) {
      if (e.status === 401) rota.replace('/entrar');
      else setFalha(e.message);
    } finally {
      clearTimeout(t);
    }
  }, [rota]);
  useEffect(() => { carrega(); }, [carrega]);

  useEffect(() => {
    const volta = () => { if (document.visibilityState === 'visible') api('GET', '/tudo').then(setDados).catch(() => {}); };
    document.addEventListener('visibilitychange', volta);
    return () => document.removeEventListener('visibilitychange', volta);
  }, []);

  const avisa = useCallback((texto, desfazer) => {
    clearTimeout(relogio.current);
    setAviso({ texto, desfazer });
    relogio.current = setTimeout(() => setAviso(null), 6000);
  }, []);

  const guarda = (lista, item) => setDados((d) => ({
    ...d,
    [lista]: d[lista].some((x) => x.id === item.id) ? d[lista].map((x) => (x.id === item.id ? item : x)) : [...d[lista], item],
  }));
  const tira = (lista, id) => setDados((d) => ({ ...d, [lista]: d[lista].filter((x) => x.id !== id) }));

  const tenta = async (f) => {
    try {
      await f();
    } catch (e) {
      if (e.status === 401) rota.replace('/entrar');
      else avisa(e.message);
    }
  };

  const acoes = {
    async salva(lista, id, corpo) {
      const item = await api(id ? 'PUT' : 'POST', `/${lista}${id ? `/${id}` : ''}`, corpo);
      guarda(lista, item);
      const nome = NOMES[lista][0];
      const novo = { guardados: item.retirada ? 'Tirado do guardado' : 'Dinheiro guardado', recebiveis: 'Valor a receber registrado' }[lista] ?? `${nome} registrada`;
      if (id) avisa(lista === 'recebiveis' ? 'Valor a receber atualizado' : `${nome} atualizada`);
      else avisa(novo, () => tenta(async () => { await api('DELETE', `/${lista}/${item.id}`); tira(lista, item.id); }));
    },
    exclui: (lista, item) => tenta(async () => {
      await api('DELETE', `/${lista}/${item.id}`);
      tira(lista, item.id);
      setJanela(null);
      avisa(NOMES[lista][1], () => tenta(async () => {
        await api('POST', `/${lista}/${item.id}/restaurar`);
        guarda(lista, item);
      }));
    }),
    paga: (d, numero, paga) => tenta(async () => {
      const muda = async (v) => guarda('dividas', await api('PUT', `/dividas/${d.id}/parcelas/${numero}`, { paga: v }));
      await muda(paga);
      avisa(paga ? 'Pagamento registrado' : 'Parcela reaberta', paga ? () => tenta(() => muda(false)) : null);
    }),
    recebe: (r, recebido) => tenta(async () => {
      const muda = async (v) => guarda('recebiveis', await api('PUT', `/recebiveis/${r.id}/recebido`, { recebido: v }));
      await muda(recebido);
      setJanela(null);
      avisa(recebido ? 'Recebido, já entrou na conta' : 'Voltou pra a receber', () => tenta(() => muda(!recebido)));
    }),
    prioriza: (d) => tenta(async () => {
      guarda('dividas', await api('PUT', `/dividas/${d.id}/prioridade`, { prioridade: !d.prioridade }));
      avisa(d.prioridade ? 'Prioridade removida' : 'Dívida priorizada');
    }),
    async perfil(corpo) {
      const usuario = await api('PATCH', '/perfil', corpo);
      setDados((d) => ({ ...d, usuario }));
      avisa('Perfil salvo');
    },
    sai: () => tenta(async () => { await api('POST', '/sair'); rota.replace('/entrar'); }),
  };

  if (!dados) {
    return (
      <div className="carrega" role="status">
        {falha ? <><p>{falha}</p><button className="b" onClick={carrega}>Tentar de novo</button></>
          : <p>{lento ? 'Acordando o servidor, pode levar cerca de um minuto…' : 'Carregando…'}</p>}
      </div>
    );
  }
  return (
    <Contexto.Provider value={{ dados, acoes, busca, setBusca, avisa, janela, setJanela }}>
      {children}
      {aviso && (
        <div id="toast" role="status"><span>{aviso.texto}</span>
          {aviso.desfazer ? <button onClick={() => { setAviso(null); aviso.desfazer(); }}>Desfazer</button> : <span />}
        </div>
      )}
    </Contexto.Provider>
  );
}
