export default function manifest() {
  return {
    name: 'Facillyta',
    short_name: 'Facillyta',
    description: 'Sua vida financeira em um clique',
    lang: 'pt-BR',
    start_url: '/dashboard',
    display: 'standalone',
    background_color: '#1a1818',
    theme_color: '#1a1818',
    icons: [
      { src: '/icone-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icone-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icone-mascara-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
