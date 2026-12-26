'use client';
import { dataBR, reais } from '@/lib/formato';
import { useApp } from './Provedor';

const SINAL = { entrada: '+ ', pagamento: '− ', divida: '', guardado: '', receber: '' };

export default function LinhaExtrato({ e }) {
  const { dados, setJanela } = useApp();
  const lista = e.recebivel ? dados.recebiveis : { entrada: dados.entradas, guardado: dados.guardados }[e.tipo];
  const abre = () => setJanela(lista
    ? { tipo: 'registrar', item: lista.find((x) => x.id === e.id) }
    : { tipo: 'detalhes', id: e.id });
  return (
    <button className="ex" onClick={abre}>
      <span className="v num">{SINAL[e.tipo]}{reais(e.valor)}</span><b>{e.nome}</b><span className="k mut">{e.texto}</span><span className="d mut num">{dataBR(e.data)}</span>
    </button>
  );
}
