import { ensureIndexes } from '../server/indexes.js'
import { closeMongo, getMongo } from '../server/mongo.js'

async function main() {
  if (!process.env.MONGODB_URI) {
    throw new Error('Set MONGODB_URI before creating indexes.')
  }
  const { db } = await getMongo()
  await ensureIndexes(db)
  console.log('Indexes are ready.')
  await closeMongo()
}

void main()
