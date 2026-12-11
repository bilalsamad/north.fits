import 'server-only';
import { cache } from 'react';
import { database, hasDatabase } from './db';
import { DEFAULT_HOME_SLIDES, parseHomeSlides } from './home-slides';

export const HOME_SLIDES_SETTINGS_ID = 'homepage-slides';

export const getHomeSlides = cache(async function getHomeSlides() {
  if (!hasDatabase()) return DEFAULT_HOME_SLIDES;
  const settings = await (await database()).collection('store_settings').findOne({ _id: HOME_SLIDES_SETTINGS_ID });
  return parseHomeSlides(settings?.slides) ?? DEFAULT_HOME_SLIDES;
});
