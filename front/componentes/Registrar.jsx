'use client';
import { useState } from 'react';
import { guardado, pagas } from '@/lib/calculos';
import { centavos, dataBR, hoje, paraCampo, reais, somaMeses } from '@/lib/formato';
import Campo from './Campo';
import Icone from './Icone';
import Janela from './Janela';
import { useApp } from './Provedor';

const ABAS = [['entrada', 'Entrada'], ['saida', 'Saída'], ['guardado', 'Guardado'], ['receber', 'A receber']];
const TEXTOS = {
  entrada: { nome: 'De onde veio', exemplo: 'Ex.: Salário, freela', falta: 'Diga de onde veio.', data: 'Quando entrou', lista: 'entradas', exclui: 'Excluir entrada' },
  saida: { nome: 'Quem vai receber', exemplo: 'Ex.: Banco, loja, pessoa', falta: 'Diga quem vai receber.' },
  guardado: { nome: 'Pra quê (opcional)', exemplo: 'Ex.: Reserva, viagem', data: 'Quando', lista: 'guardados', exclui: 'Excluir movimentação' },
  receber: { nome: 'Quem vai te pagar', exemplo: 'Ex.: Cliente, amigo', falta: 'Diga quem vai te pagar.', data: 'Quando deve cair (opcional)', lista: 'recebiveis', exclui: 'Excluir valor a receber' },
};

function inicial(item, aba) {
  const vazio = { tipo: 'saida', nome: '', valor: '', data: hoje(), parcelada: false, quantidade: '', pagas: '0', vencimento: hoje(), ja: false, retirada: false, previsto: '' };
  if (!item) return { ...vazio, tipo: aba ?? 'saida' };
  if ('previsto' in item) return { ...vazio, tipo: 'receber', nome: item.nome, valor: paraCampo(item.valor), previsto: item.previsto ?? '' };
  if (!item.parcelas) return { ...vazio, tipo: 'retirada' in item ? 'guardado' : 'entrada', nome: item.nome, valor: paraCampo(item.valor), data: item.data, retirada: !!item.retirada };
  const [p] = item.parcelas;
  return { ...vazio, nome: item.quem, valor: paraCampo(p.valor), parcelada: item.parcelada, quantidade: item.parcelada ? String(item.parcelas.length) : '', pagas: String(item.parcelada ? pagas(item) : 0), vencimento: p.vencimento, ja: !!p.paga_em };
}

export default function Registrar({ item, aba, fecha }) {
  const { acoes, dados } = useApp();
  const [f, setF] = useState(() => inicial(item, aba));
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const texto = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  const marca = (k) => ({ checked: f[k], onChange: (e) => setF({ ...f, [k]: e.target.checked }) });
  const saida = f.tipo === 'saida';
  const guarda = f.tipo === 'guardado';
  const receber = f.tipo === 'receber';
  const t = TEXTOS[f.tipo];
  const c = centavos(f.valor);
  const n = f.parcelada ? Number(f.quantidade) : 1;
  const nOk = Number.isInteger(n) && n >= 1 && n <= 420;

  async function salva(e) {
    e.preventDefault();
    const nome = f.nome.trim();
    const pg = f.parcelada ? Number(f.pagas || 0) : Number(f.ja);
    if (!nome && !guarda) return setErro(t.falta);
    if (!c) return setErro('Coloque um valor maior que zero.');
    if (!receber && !(saida ? f.vencimento : f.data)) return setErro('Escolha a data.');
    if (saida && !nOk) return setErro('Confira o número de parcelas.');
    if (saida && !(Number.isInteger(pg) && pg >= 0 && pg <= n)) return setErro('As parcelas pagas não podem passar do total.');
    setSalvando(true);
    setErro('');
    try {
      if (saida) await acoes.salva('dividas', item?.id, { quem: nome, parcelada: f.parcelada, valor: c, quantidade: n, pagas: pg, vencimento: f.vencimento });
      else if (guarda) await acoes.salva('guardados', item?.id, { nome, valor: c, data: f.data, retirada: f.retirada });
      else if (receber) await acoes.salva('recebiveis', item?.id, { nome, valor: c, previsto: f.previsto || null });
      else await acoes.salva('entradas', item?.id, { nome, valor: c, data: f.data });
      fecha();
    } catch (x) {
      setErro(x.message);
      setSalvando(false);
    }
  }

  return (
    <Janela rotulo="Registrar entrada ou saída" fecha={fecha}>
      <form className="dlg" onSubmit={salva} noValidate>
        <div className="hd"><h2>{item ? 'Editar' : 'Registrar'}</h2><button type="button" className="st1" onClick={fecha} aria-label="Fechar"><Icone nome="x" /></button></div>
        {!item && <div className="seg abas">
          {ABAS.map(([k, l]) => <button key={k} type="button" aria-pressed={f.tipo === k} onClick={() => { setErro(''); setF({ ...f, tipo: k }); }}>{l}</button>)}
        </div>}
        {guarda && <>
          <div className="seg"><button type="button" aria-pressed={!f.retirada} onClick={() => setF({ ...f, retirada: false })}>Guardar</button><button type="button" aria-pressed={f.retirada} onClick={() => setF({ ...f, retirada: true })}>Tirar</button></div>
          <p className="mut">Você tem {reais(guardado(dados.guardados))} guardados. Isso não conta como entrada nem saída.</p>
        </>}
        {receber && !item && <p className="mut">Só entra na conta quando você confirmar que recebeu.</p>}
        {receber && item && (item.recebido_em
          ? <p className="mut">Recebido em {dataBR(item.recebido_em)}, já conta como entrada.</p>
          : <button type="button" className="b" onClick={() => acoes.recebe(item, true)}>Já recebi</button>)}
        <Campo id="r-nome" rotulo={t.nome} placeholder={t.exemplo} maxLength={80} autoComplete="off" {...texto('nome')} />
        {saida && <label className="chk"><input id="r-parc" type="checkbox" {...marca('parcelada')} />É parcelada</label>}
        <Campo id="r-valor" rotulo={saida && f.parcelada ? 'Valor de cada parcela' : 'Valor'} inputMode="decimal" placeholder="0,00" autoComplete="off" {...texto('valor')} />
        {saida && f.parcelada && <div className="g2">
          <Campo id="r-n" rotulo="Quantas parcelas" inputMode="numeric" placeholder="12" {...texto('quantidade')} />
          <Campo id="r-pg" rotulo="Já pagas" inputMode="numeric" {...texto('pagas')} />
        </div>}
        {saida
          ? <Campo id="r-venc" rotulo={f.parcelada ? 'Vencimento da 1ª parcela' : 'Data do pagamento'} type="date" {...texto('vencimento')} />
          : <Campo id="r-data" rotulo={t.data} type="date" {...texto(receber ? 'previsto' : 'data')} />}
        {saida && !f.parcelada && <label className="chk"><input id="r-ja" type="checkbox" {...marca('ja')} />Já paguei</label>}
        {saida && f.parcelada && nOk && c > 0 && f.vencimento && <p className="mut" id="r-res">Total de {reais(c * n)}, última parcela em {dataBR(somaMeses(f.vencimento, n - 1))}.</p>}
        {erro && <p className="err" role="alert">{erro}</p>}
        <button className={`b ${receber && item && !item.recebido_em ? 's' : ''}`} disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar'}</button>
        {item && !saida && <button type="button" className="b s" onClick={() => acoes.exclui(t.lista, item)}>{t.exclui}</button>}
        {item?.recebido_em && <button type="button" className="b s" onClick={() => acoes.recebe(item, false)}>Ainda não recebi</button>}
      </form>
    </Janela>
  );
}
