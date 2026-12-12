import pdf from 'pdf-parse'
import { createEmbedding } from './openai'
import { prisma } from './db'
import fs from 'fs/promises'
import path from 'path'
import { randomUUID } from 'crypto'

const CHUNK_SIZE = 1000 // characters per chunk
const CHUNK_OVERLAP = 200 // overlap between neighbouring chunks

// Split text into chunks
function splitTextIntoChunks(text: string): string[] {
  if (!text || text.length === 0) {
    return []
  }

  const chunks: string[] = []
  let start = 0
  const step = CHUNK_SIZE - CHUNK_OVERLAP // actual forward step

  while (start < text.length) {
    const end = Math.min(start + CHUNK_SIZE, text.length)
    const chunk = text.slice(start, end)
    
    if (chunk.length > 0) {
      chunks.push(chunk)
    }
    
    // Move forward, never backward
    start += step
    
    // Guard against an infinite loop
    if (step <= 0) {
      break
    }
  }

  return chunks
}

// Process a PDF file
export async function processPDF(
  filePath: string,
  filename: string,
  chatId: string
) {
  try {
    // Read the PDF
    const dataBuffer = await fs.readFile(filePath)
    const data = await pdf(dataBuffer)

    // Make sure the PDF contains text
    if (!data.text || data.text.trim().length === 0) {
      throw new Error('PDF файл не містить тексту або текст не може бути прочитаний')
    }

    // Create the document record
    const document = await prisma.document.create({
      data: {
        filename,
        filepath: filePath,
        chatId,
      },
    })

    // Split the text into chunks
    const chunks = splitTextIntoChunks(data.text)

    if (chunks.length === 0) {
      throw new Error('Не вдалося розбити PDF на чанки')
    }

    // Create an embedding for each chunk (the count is capped for safety)
    const MAX_CHUNKS = 1000 // maximum number of chunks
    const chunksToProcess = chunks.slice(0, MAX_CHUNKS)
    
    const chunksWithEmbeddings = await Promise.all(
      chunksToProcess.map(async (chunk, index) => {
        // Skip empty chunks
        if (!chunk || chunk.trim().length === 0) {
          return null
        }
        
        const embedding = await createEmbedding(chunk)
        return {
          content: chunk,
          embedding,
          chunkIndex: index,
        }
      })
    )

    // Drop the null entries
    const validChunks = chunksWithEmbeddings.filter(
      (chunk): chunk is NonNullable<typeof chunk> => chunk !== null
    )

    // Save the chunks with raw SQL because of the pgvector column
    for (const chunk of validChunks) {
      try {
        const embeddingStr = `[${chunk.embedding.join(',')}]`
        const id = randomUUID()
        await prisma.$executeRawUnsafe(
          `INSERT INTO "DocumentChunk" (id, content, embedding, "documentId", "chunkIndex", "createdAt")
           VALUES ($1, $2, $3::vector, $4, $5, NOW())`,
          id,
          chunk.content,
          embeddingStr,
          document.id,
          chunk.chunkIndex
        )
      } catch (chunkError) {
        console.error(`Error saving chunk ${chunk.chunkIndex}:`, chunkError)
        // Continue with the next chunk
      }
    }

    return document
  } catch (error) {
    console.error('Error processing PDF:', error)
    throw error
  }
}

