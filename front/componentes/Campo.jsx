export default function Campo({ id, rotulo, ...resto }) {
  return <label htmlFor={id}>{rotulo}<input id={id} {...resto} /></label>;
}
