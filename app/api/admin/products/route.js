import { isAdmin } from '../../../../lib/admin-session';
import { catalogCollection } from '../../../../lib/catalog';
import { jsonError, sameOrigin } from '../../../../lib/http';
import { validSlug, validateProduct } from '../../../../lib/product-input';

export async function POST(request) {
  if (!sameOrigin(request)) return jsonError('Invalid request origin.', 403);
  if (!await isAdmin()) return jsonError('Sign in as admin first.', 401);
  const input = await request.json().catch(() => null);
  if (!input) return jsonError('Check the product data.', 400);
  const { originalSlug, inventoryVersion, action } = input;
  if (originalSlug && !validSlug(originalSlug)) return jsonError('Invalid product slug.', 400);
  if (action && !['archive', 'restore', 'show', 'hide'].includes(action)) return jsonError('Invalid product action.', 400);
  if (action && !originalSlug) return jsonError('Choose a product first.', 400);
  if (originalSlug && (!Number.isSafeInteger(inventoryVersion) || inventoryVersion < 0)) {
    return jsonError('Reload the product before saving.', 400);
  }

  let product;
  if (!action) {
    try {
      product = validateProduct(originalSlug ? { ...input, slug: originalSlug } : input);
      if (!Number.isSafeInteger(input.quantity) || input.quantity < 0 || input.quantity > 1000000) {
        throw new Error('Enter a whole stock quantity between 0 and 1,000,000.');
      }
      product.quantity = input.quantity;
    } catch (error) {
      return jsonError(error instanceof SyntaxError ? 'Check the product data and URLs.' : error.message, 400);
    }
  }

  try {
    const products = await catalogCollection();
    if (!originalSlug) {
      await products.insertOne({ _id: product.slug, ...product, inventoryVersion: 0, sort: Date.now() });
      return Response.json({ ok: true, slug: product.slug, inventoryVersion: 0 });
    }

    // A sale and an admin update both change the version. Never overwrite a sale with a stale form.
    const version = inventoryVersion === 0 ? { $in: [0, null] } : inventoryVersion;
    const filter = {
      _id: originalSlug,
      inventoryVersion: version,
      archivedAt: action === 'restore' ? { $type: 'date' } : null,
    };
    const changes = action === 'archive' ? { archivedAt: new Date(), active: false }
      : action === 'restore' ? { archivedAt: null, active: false }
      : action ? { active: action === 'show' } : product;
    const result = await products.updateOne(filter, { $set: changes, $inc: { inventoryVersion: 1 } });
    if (!result.matchedCount) return jsonError('Product or stock changed. Reload it and try again.', 409);
    return Response.json({ ok: true, slug: originalSlug, inventoryVersion: inventoryVersion + 1 });
  } catch (error) {
    if (error.code === 11000) return jsonError('That product URL already exists.', 409);
    return jsonError('Could not save the product.', 503);
  }
}
