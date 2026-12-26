import Moldura from '@/componentes/Moldura';
import Provedor from '@/componentes/Provedor';

export default function PainelLayout({ children }) {
  return <Provedor><Moldura>{children}</Moldura></Provedor>;
}
