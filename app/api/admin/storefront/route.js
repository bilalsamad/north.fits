import { ObjectId } from 'mongodb';
import { isAdmin } from '../../../../lib/admin-session';
import { database } from '../../../../lib/db';
import { jsonError, sameOrigin } from '../../../../lib/http';
import { HOME_SLIDES_SETTINGS_ID } from '../../../../lib/home-slide-settings';
import { parseHomeSlides } from '../../../../lib/home-slides';
import { DEFAULT_SIGNATURE_IMAGES } from '../../../../lib/signature-images';

export async function POST(request) {
  if (!sameOrigin(request)) return jsonError('Invalid request origin.', 403);
  if (!await isAdmin()) return jsonError('Sign in as admin first.', 401);
  const data = await request.json().catch(() => null);
  const editingSlides = data && Object.hasOwn(data, 'slides');
  const slides = editingSlides ? parseHomeSlides(data.slides) : null;
  const images = editingSlides ? slides?.map(slide => slide.image) : data?.images;
  if (editingSlides && !slides) return jsonError('Enter four valid slides with a photo, heading and shop destination.', 400);
  if (!editingSlides && (!Array.isArray(images) || images.length !== 2 || !images.every(path =>
    typeof path === 'string' && (DEFAULT_SIGNATURE_IMAGES.includes(path) || /^\/media\/[a-f0-9]{24}$/.test(path))))) {
    return jsonError('Choose two valid signature images.', 400);
  }

  try {
    const db = await database();
    const ids = [...new Set(images.filter(path => path.startsWith('/media/')))].map(path => new ObjectId(path.slice(7)));
    if (ids.length && await db.collection('media').countDocuments({ _id: { $in: ids } }) !== ids.length) {
      return jsonError('An uploaded image no longer exists.', 400);
    }
    await db.collection('store_settings').updateOne(
      { _id: editingSlides ? HOME_SLIDES_SETTINGS_ID : 'signature-images' },
      { $set: editingSlides ? { slides } : { images } },
      { upsert: true },
    );
    return Response.json({ ok: true });
  } catch {
    return jsonError(editingSlides ? 'Could not save homepage slides.' : 'Could not save storefront images.', 503);
  }
}
