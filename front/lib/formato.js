const p2 = (n) => String(n).padStart(2, '0');
const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const moeda0 = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

export const reais = (c) => moeda.format(c / 100);
export const reaisCurto = (c) => moeda0.format(c / 100);
export const paraCampo = (c) => (c / 100).toFixed(2).replace('.', ',');

export function centavos(texto) {
  let s = String(texto).replace(/[^\d.,]/g, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/\.\d{3}(\.|$)/.test(s)) s = s.replace(/\./g, '');
  return Math.round(parseFloat(s) * 100) || 0;
}

export const iso = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const hoje = () => iso(new Date());
export function paraData(s) {
  const [a, m, d] = s.split('-').map(Number);
  return new Date(a, m - 1, d);
}
export const dataBR = (s) => s.split('-').reverse().join('/');
export const diasAte = (s) => Math.round((paraData(s) - paraData(hoje())) / 864e5);

export function somaMeses(s, n) {
  const d = paraData(s);
  const alvo = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const ultimo = new Date(alvo.getFullYear(), alvo.getMonth() + 1, 0).getDate();
  alvo.setDate(Math.min(d.getDate(), ultimo));
  return iso(alvo);
}

export function textoPrazo(n) {
  if (n < 0) return `venceu há ${-n} ${n === -1 ? 'dia' : 'dias'}`;
  if (n === 0) return 'vence hoje';
  return n === 1 ? 'vence amanhã' : `faltam ${n} dias`;
}
export const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
