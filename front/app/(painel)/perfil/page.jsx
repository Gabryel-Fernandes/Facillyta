'use client';
import { useState } from 'react';
import Avatar from '@/componentes/Avatar';
import Campo from '@/componentes/Campo';
import { useApp } from '@/componentes/Provedor';
import { planilha } from '@/lib/calculos';
import { hoje } from '@/lib/formato';

async function reduz(arquivo) {
  const im = await createImageBitmap(arquivo);
  const c = document.createElement('canvas');
  const s = Math.min(im.width, im.height);
  c.width = c.height = 256;
  c.getContext('2d').drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 256, 256);
  return c.toDataURL('image/jpeg', 0.85);
}

export default function Perfil() {
  const { dados, acoes, avisa } = useApp();
  const { usuario } = dados;
  const [f, setF] = useState({ nome: usuario.nome, telefone: usuario.telefone, meta: usuario.meta });
  const [erro, setErro] = useState('');
  const campo = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });

  async function salva(e) {
    e.preventDefault();
    setErro('');
    if (!f.meta) return setErro('Escolha a data da meta.');
    try { await acoes.perfil(f); } catch (x) { setErro(x.message); }
  }
  async function foto(e) {
    const a = e.target.files[0];
    if (!a) return;
    let img;
    try { img = await reduz(a); } catch { return avisa('Não consegui abrir essa imagem.'); }
    try { await acoes.perfil({ foto: img }); } catch (x) { avisa(x.message); }
  }
  function baixa() {
    const url = URL.createObjectURL(new Blob([planilha(dados)], { type: 'text/csv;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `facillyta-${hoje()}.csv` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <>
    <h1>Perfil</h1>
    <section className="pn">
      <form className="pf" onSubmit={salva} noValidate>
        <div className="row" style={{ justifyContent: 'start' }}>
          <Avatar usuario={usuario} />
          <label className="b s" htmlFor="p-foto" style={{ display: 'inline-flex' }}>Trocar foto<input id="p-foto" type="file" accept="image/*" onChange={foto} style={{ position: 'absolute', width: 1, height: 1, minHeight: 0, opacity: 0 }} /></label>
        </div>
        <Campo id="p-nome" rotulo="Nome" autoComplete="name" maxLength={80} {...campo('nome')} />
        <Campo id="p-tel" rotulo="Número" type="tel" autoComplete="tel" {...campo('telefone')} />
        <Campo id="p-meta" rotulo="Quero zerar as dívidas até" type="date" {...campo('meta')} />
        {erro && <p className="err" role="alert">{erro}</p>}
        <button className="b">Salvar</button>
      </form>
    </section>
    <section className="pn seg"><button onClick={baixa}>Baixar meus dados</button><button onClick={acoes.sai}>Sair da conta</button></section>
  </>;
}
