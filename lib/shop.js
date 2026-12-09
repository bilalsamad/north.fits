export const SITE_NAME = 'North Fits';

export function productPath(slug) {
  return '/products/' + encodeURIComponent(slug);
}

export function slugify(name) {
  return name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 100).replace(/-$/, '');
}

export function formatPrice(amount) {
  return 'Rs. ' + amount.toLocaleString('en-PK');
}

export function deliveryPrice(city) {
  return city.trim().toLowerCase() === 'karachi' ? 300 : 550;
}

export function inProductLocation(product, filter) {
  const location = filter === 'featured' ? 'new' : filter === 'all' ? 'collections' : filter;
  if (Array.isArray(product.locations)) return product.locations.includes(location);
  return location === 'collections' || (location === 'new' && product.new)
    || (location === 'trousers' && product.category === 'Trousers')
    || (location === 'outfits' && product.category === 'Outfit');
}
