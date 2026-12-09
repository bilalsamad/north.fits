const pages = { index: '/', arrivals: '/arrivals', bottoms: '/bottoms', tops: '/tops', collections: '/collections', about: '/about' };

export default {
  poweredByHeader: false,
  async redirects() {
    return Object.entries(pages).map(([old, destination]) => ({ source: '/' + old + '.html', destination, permanent: true }));
  },
  async headers() {
    const headers = [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }];
    return [{ source: '/northmanage.html/:path*', headers }];
  },
};
