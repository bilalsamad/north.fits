import { ObjectId } from 'mongodb';
import { database, hasDatabase } from '../../../lib/db';

export async function GET(_request, { params }) {
  const { id } = await params;
  if (!hasDatabase() || !/^[a-f\d]{24}$/i.test(id)) return new Response(null, { status: 404 });
  const image = await (await database()).collection('media').findOne({ _id: new ObjectId(id) });
  if (!image) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(image.bytes.value()), {
    headers: { 'Content-Type': image.type, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' },
  });
}
