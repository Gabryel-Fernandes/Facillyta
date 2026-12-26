'use client';
import { resta } from '@/lib/calculos';
import { dataBR, diasAte, reais, textoPrazo } from '@/lib/formato';
import Icone from './Icone';
import Janela from './Janela';
import { useApp } from './Provedor';

export default function Detalhes({ id, fecha }) {
  const { dados, acoes, setJanela } = useApp();
  const d = dados.dividas.find((x) => x.id === id);
  if (!d) return null;
  return (
    <Janela rotulo="Detalhes da dívida" fecha={fecha}>
      <div className="dlg">
        <div className="hd">
          <div><h2>{d.quem}</h2><p className="mut">Registrada em {dataBR(d.registrada_em)}. Restam {reais(resta(d))}.</p></div>
          <button className="st1" onClick={fecha} aria-label="Fechar"><Icone nome="x" /></button>
        </div>
        <div>{d.parcelas.map((p) => (
          <label key={p.numero} className={`pc ${p.paga_em ? 'pg' : ''}`}>
            <input type="checkbox" checked={!!p.paga_em} onChange={(e) => acoes.paga(d, p.numero, e.target.checked)} />
            <span>{d.parcelada ? `Parcela ${p.numero}` : 'Pagamento'}<br />
              <span className="mut">{p.paga_em ? (p.antes_do_registro ? 'Paga antes do registro' : `Paga em ${dataBR(p.paga_em)}`) : `${dataBR(p.vencimento)}, ${textoPrazo(diasAte(p.vencimento))}`}</span>
            </span>
            <b className="num">{reais(p.valor)}</b>
          </label>
        ))}</div>
        <div className="g2">
          <button className="b s" onClick={() => setJanela({ tipo: 'registrar', item: d })}>Editar</button>
          <button className="b s" onClick={() => acoes.exclui('dividas', d)}>Excluir</button>
        </div>
      </div>
    </Janela>
  );
}
