import { MongoClient, type Db } from 'mongodb'
import { attachDatabasePool } from '@vercel/functions'
import { mongoDbName, mongoUri } from './env.js'

const globalForMongo = globalThis as typeof globalThis & {
  _khataMongo?: MongoClient
}

export async function getMongo(): Promise<{ client: MongoClient; db: Db }> {
  const uri = mongoUri()
  if (!uri) {
    throw new Error('MONGODB_URI is not set')
  }
  if (!globalForMongo._khataMongo) {
    const client = new MongoClient(uri, {
      maxPoolSize: 10,
      minPoolSize: 0,
      maxIdleTimeMS: 10_000,
      serverSelectionTimeoutMS: 8_000,
    })
    globalForMongo._khataMongo = client
    try {
      attachDatabasePool(client)
    } catch {
      // attachDatabasePool is only meaningful on Vercel.
    }
    await client.connect()
  }
  const client = globalForMongo._khataMongo
  return { client, db: client.db(mongoDbName()) }
}

export async function closeMongo(): Promise<void> {
  if (globalForMongo._khataMongo) {
    await globalForMongo._khataMongo.close()
    globalForMongo._khataMongo = undefined
  }
}
