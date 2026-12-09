import 'server-only';
import { MongoClient } from 'mongodb';

let connection;

export function hasDatabase() {
  return Boolean(process.env.MONGODB_URI);
}

export async function database() {
  if (!hasDatabase()) throw new Error('MongoDB has not been configured');
  if (!connection) {
    const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    connection = client.connect().catch(async error => {
      connection = undefined;
      await client.close();
      throw error;
    });
  }
  return (await connection).db(process.env.MONGODB_DB || 'northfits_copy');
}
