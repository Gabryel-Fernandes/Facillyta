import '@fontsource-variable/inter';
import './globals.css';

export const metadata = {
  title: 'Facillyta',
  description: 'Sua vida financeira em um clique',
  appleWebApp: { capable: true, title: 'Facillyta', statusBarStyle: 'black' },
  robots: { index: false },
};
export const viewport = { themeColor: '#1a1818', viewportFit: 'cover' };

export default function Layout({ children }) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}
