import OpenAI from 'openai'
import { prisma } from './db'

if (!process.env.OPENAI_API_KEY) {
  throw new Error('OPENAI_API_KEY is not set')
}

export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

// Create an embedding for a piece of text
export async function createEmbedding(text: string): Promise<number[]> {
  const response = await openai.embeddings.create({
    model: 'text-embedding-ada-002',
    input: text,
  })
  
  return response.data[0].embedding
}

// Find the chunks most similar to an embedding within one chat's documents
export async function findSimilarChunks(
  embedding: number[],
  chatId: string,
  limit: number = 5
) {
  // Prisma does not support pgvector natively, so use a raw query
  const embeddingStr = `[${embedding.join(',')}]`
  
  const results = await prisma.$queryRawUnsafe<Array<{
    id: string
    content: string
    similarity: number
  }>>(
    `SELECT 
      dc.id,
      dc.content,
      1 - (dc.embedding <=> $1::vector) as similarity
    FROM "DocumentChunk" dc
    JOIN "Document" d ON dc."documentId" = d.id
    WHERE d."chatId" = $2
    ORDER BY dc.embedding <=> $1::vector
    LIMIT $3`,
    embeddingStr,
    chatId,
    limit
  )
  
  return results
}

