export default function Avatar({ usuario }) {
  const letras = usuario.nome.split(/\s+/).map((x) => x[0]).slice(0, 2).join('').toUpperCase();
  return <div className="av" style={usuario.foto ? { backgroundImage: `url(${usuario.foto})` } : undefined}>{usuario.foto ? '' : letras}</div>;
}
