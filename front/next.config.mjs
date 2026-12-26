const back = (process.env.BACK_URL || 'http://localhost:8000').replace(/\/+$/, '');

export default {
  poweredByHeader: false,
  async rewrites() {
    return [{ source: '/api/:caminho*', destination: `${back}/api/:caminho*` }];
  },
  async headers() {
    return [{
      source: '/:tudo*',
      headers: [
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'same-origin' },
      ],
    }];
  },
};
