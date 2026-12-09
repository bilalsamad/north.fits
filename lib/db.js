import 'server-only';
import { MongoClient } from 'mongodb';

let connection;

export function hasDatabase() {
  return Boolean(process.env.MONGODB_URI);
}

async function connect() {
  if (!hasDatabase()) throw new Error('MongoDB has not been configured');
  if (!connection) {
    const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    connection = client.connect().catch(async error => {
      connection = undefined;
      await client.close();
      throw error;
    });
  }
  return connection;
}

export async function database() {
  return (await connect()).db(process.env.MONGODB_DB || 'northfits_copy');
}

export async function transaction(work) {
  const client = await connect();
  const db = client.db(process.env.MONGODB_DB || 'northfits_copy');
  return client.withSession(session => session.withTransaction(() => work(db, session), {
    readConcern: { level: 'snapshot' },
    writeConcern: { w: 'majority' },
    readPreference: 'primary',
  }));
}
