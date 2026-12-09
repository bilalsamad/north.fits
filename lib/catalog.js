import 'server-only';
import { cache } from 'react';
import seed from './catalog-seed.json';
import { database, hasDatabase } from './db';

let seeded;

export const LOW_STOCK = 5;

export function stockLevel(product) {
  return Number.isInteger(product.quantity) && product.quantity >= 0 ? product.quantity : null;
}

function publicProduct({ quantity, inventoryVersion, archivedAt, ...product }) {
  return { ...product, inStock: Number.isInteger(quantity) && quantity > 0 };
}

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
  return (await products.find({ active: true, archivedAt: null }, { projection: { _id: 0 } }).sort({ sort: 1, slug: 1 }).toArray()).map(publicProduct);
});

export const getProduct = cache(async function getProduct(slug) {
  if (!hasDatabase()) return seed.find(product => product.slug === slug);
  const products = await catalogCollection();
  const product = await products.findOne({ _id: slug, active: true, archivedAt: null }, { projection: { _id: 0 } });
  return product ? publicProduct(product) : null;
});

export async function getAdminProducts() {
  const products = await catalogCollection();
  return (await products.find({}, { projection: { _id: 0 } }).sort({ sort: 1, slug: 1 }).toArray()).map(product => ({
    ...product, quantity: stockLevel(product), archivedAt: product.archivedAt?.toISOString() ?? null,
    inventoryVersion: product.inventoryVersion ?? 0,
  }));
}
