import 'server-only';
import { boundedString } from './http';
import { slugify } from './shop';

const locations = ['home', 'new', 'trousers', 'outfits', 'collections'];
const validHex = /^#[0-9a-f]{6}$/i;
const imagePath = /^(?:\/uploads\/[\w.%()-]+|\/media\/[a-f\d]{24})$/i;

export function validSlug(slug) {
  return typeof slug === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length <= 100;
}

function array(value, max, message) {
  if (!Array.isArray(value) || value.length > max) throw new Error(message);
  return value;
}

export function validateProduct(data) {
  const name = boundedString(data.name, 2, 120);
  const slug = data.slug || slugify(name);
  if (!validSlug(slug)) throw new Error('Enter a slug using letters, numbers and hyphens.');
  if (!['Trousers', 'Outfit'].includes(data.category)) throw new Error('Choose a category.');
  if (!Number.isInteger(data.price) || data.price < 1 || data.price > 10000000) throw new Error('Enter a valid whole-rupee price.');
  if (data.oldPrice != null && (!Number.isInteger(data.oldPrice) || data.oldPrice < data.price || data.oldPrice > 10000000)) {
    throw new Error('The original price must be at least the sale price.');
  }
  const sizes = [...new Set(array(data.sizes, 20, 'Add up to 20 sizes.').map(size => boundedString(size, 1, 20)))];
  if (!sizes.length) throw new Error('Add at least one size.');
  const colors = array(data.colors, 20, 'Add up to 20 colours.').map(color => {
    const name = boundedString(color?.name, 1, 40);
    if (typeof color.hex !== 'string' || !validHex.test(color.hex)) throw new Error('Use a #RRGGBB hex colour.');
    return { name, hex: color.hex };
  });
  if (new Set(colors.map(color => color.name)).size !== colors.length) throw new Error('Each colour needs a unique name.');
  const images = [...new Set(array(data.images, 16, 'Add up to 16 images.'))];
  if (!images.every(path => typeof path === 'string' && imagePath.test(path) && !path.includes('..'))) {
    throw new Error('Choose uploaded images.');
  }
  const colorImages = Object.fromEntries(colors.filter(color => images.includes(data.colorImages?.[color.name]))
    .map(color => [color.name, data.colorImages[color.name]]));
  const colorBackImages = Object.fromEntries(colors.filter(color => images.includes(data.colorBackImages?.[color.name]))
    .map(color => [color.name, data.colorBackImages[color.name]]));
  let insta = '';
  if (data.insta) {
    const link = new URL(boundedString(data.insta, 1, 300));
    if (link.protocol !== 'https:' || !['instagram.com', 'www.instagram.com'].includes(link.hostname) || link.username || link.password) {
      throw new Error('Enter a valid HTTPS Instagram link.');
    }
    insta = link.href;
  }
  const badgeLabel = data.badgeText === undefined ? undefined : boundedString(data.badgeText, 0, 40);
  return {
    ...(badgeLabel !== undefined && { badge: badgeLabel ? { label: badgeLabel, type: 'new' } : null }),
    slug, name, category: data.category, price: data.price, oldPrice: data.oldPrice ?? null,
    desc: boundedString(data.desc ?? '', 0, 2500),
    sizes, colors, images, colorImages, colorBackImages, insta, customizable: data.customizable === true, visual: 'visual-fabric',
    locations: [...new Set(array(data.locations, locations.length, 'Choose valid storefront locations.').filter(location => locations.includes(location)))],
    active: data.active === true, new: data.new === true,
  };
}
