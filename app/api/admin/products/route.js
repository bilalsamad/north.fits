import { isAdmin } from '../../../../lib/admin-session';
import { catalogCollection } from '../../../../lib/catalog';
import { jsonError, sameOrigin } from '../../../../lib/http';
import { validSlug, validateProduct } from '../../../../lib/product-input';

export async function POST(request) {
  if (!sameOrigin(request)) return jsonError('Invalid request origin.', 403);
  if (!await isAdmin()) return jsonError('Sign in as admin first.', 401);
  let product;
  let originalSlug;
  try {
    const input = await request.json();
    originalSlug = input.originalSlug;
    if (originalSlug && !validSlug(originalSlug)) throw new Error('Invalid product slug.');
    product = validateProduct(originalSlug ? { ...input, slug: originalSlug } : input);
  } catch (error) {
    return jsonError(error instanceof SyntaxError ? 'Check the product data and URLs.' : error.message, 400);
  }
  try {
    const products = await catalogCollection();
    if (originalSlug) {
      const result = await products.updateOne({ _id: originalSlug }, { $set: product });
      if (!result.matchedCount) return jsonError('Product was not found.', 404);
    } else {
      await products.insertOne({ _id: product.slug, ...product, sort: Date.now() });
    }
    return Response.json({ ok: true, slug: product.slug });
  } catch (error) {
    if (error.code === 11000) return jsonError('That product URL already exists.', 409);
    return jsonError('Could not save the product.', 503);
  }
}
