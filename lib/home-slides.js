export const HOME_SLIDE_LINKS = {
  '/collections': 'All collections',
  '/tops': 'Hoodies & tops',
  '/bottoms': 'Trousers & bottoms',
  '/arrivals': 'New arrivals',
  '/': 'Homepage',
};

export const DEFAULT_HOME_SLIDES = [
  { image: '/uploads/exhibit.webp', title: 'Exhibit.', line: 'The North Fits winter edit', href: '/collections' },
  { image: '/uploads/northbound.webp', title: 'Northbound.', line: 'Mountain graphics. Everyday layers.', href: '/tops' },
  { image: '/uploads/forest-edit.webp', title: 'The Forest Edit.', line: 'Forest green and stone grey', href: '/tops' },
  { image: '/uploads/off-duty.webp', title: 'Off Duty.', line: 'Relaxed fits for everyday wear', href: '/bottoms' },
];

export const HOME_SLIDE_LIMITS = { title: 55, line: 110 };

export function parseHomeSlides(value) {
  if (!Array.isArray(value) || value.length !== DEFAULT_HOME_SLIDES.length) return null;
  const defaultImages = DEFAULT_HOME_SLIDES.map(slide => slide.image);
  const slides = value.map(slide => {
    if (!slide || typeof slide.image !== 'string' || typeof slide.href !== 'string' ||
        typeof slide.title !== 'string' || typeof slide.line !== 'string') return null;
    const { image, href } = slide;
    const title = slide.title.trim();
    const line = slide.line.trim();
    if ((!defaultImages.includes(image) && !/^\/media\/[a-f0-9]{24}$/.test(image)) ||
        !Object.hasOwn(HOME_SLIDE_LINKS, href) || !title || title.length > HOME_SLIDE_LIMITS.title ||
        line.length > HOME_SLIDE_LIMITS.line) return null;
    return { image, title, line, href };
  });
  return slides.every(Boolean) ? slides : null;
}
