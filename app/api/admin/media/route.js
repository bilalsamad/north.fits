import { Binary } from 'mongodb';
import { isAdmin } from '../../../../lib/admin-session';
import { database } from '../../../../lib/db';
import { jsonError, sameOrigin } from '../../../../lib/http';

const MAX_BYTES = 2 * 1024 * 1024;

function detectMime(bytes) {
  if (bytes.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'))) return 'image/jpeg';
  if (bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return 'image/png';
  if (bytes.length >= 12 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

export async function POST(request) {
  if (!sameOrigin(request)) return jsonError('Invalid request origin.', 403);
  if (!await isAdmin()) return jsonError('Sign in as admin first.', 401);
  const type = request.headers.get('content-type');
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(type)) return jsonError('Upload a JPEG, PNG or WebP image.', 415);
  const reader = request.body?.getReader();
  if (!reader) return jsonError('Choose an image.', 400);
  const chunks = [];
  let size = 0;
  try {
    for (let part = await reader.read(); !part.done; part = await reader.read()) {
      size += part.value.byteLength;
      if (size > MAX_BYTES) {
        await reader.cancel();
        return jsonError('Image must be 2 MB or smaller.', 413);
      }
      chunks.push(part.value);
    }
    const bytes = Buffer.concat(chunks, size);
    if (detectMime(bytes) !== type) return jsonError('The image does not match its file type.', 415);
    const result = await (await database()).collection('media').insertOne({ type, bytes: new Binary(bytes), createdAt: new Date() });
    return Response.json({ url: '/media/' + result.insertedId.toString() }, { status: 201 });
  } catch {
    return jsonError('Could not upload the image.', 503);
  }
}
