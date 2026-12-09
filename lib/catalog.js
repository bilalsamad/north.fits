import 'server-only';
import { cache } from 'react';
import seed from './catalog-seed.json';
import { database, hasDatabase } from './db';

let seeded;

export async function catalogCollection() {
  const collection = (await database()).collection('products');
  if (!seeded) {
    seeded = collection.bulkWrite(seed.map(product => ({
      updateOne: {
        filter: { _id: product.slug },
        update: { $setOnInsert: product },
        upsert: true,
      },
    }))).catch(error => {
      seeded = undefined;
      throw error;
    });
  }
  await seeded;
  return collection;
}

export const getProducts = cache(async function getProducts() {
  if (!hasDatabase()) return seed;
  const products = await catalogCollection();
  return products.find({ active: true }, { projection: { _id: 0 } }).sort({ sort: 1, slug: 1 }).toArray();
});

export const getProduct = cache(async function getProduct(slug) {
  if (!hasDatabase()) return seed.find(product => product.slug === slug);
  const products = await catalogCollection();
  return products.findOne({ _id: slug, active: true }, { projection: { _id: 0 } });
});

export async function getAdminProducts() {
  const products = await catalogCollection();
  return products.find({}, { projection: { _id: 0 } }).sort({ sort: 1, slug: 1 }).toArray();
}
