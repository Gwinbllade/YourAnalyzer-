import pdf from 'pdf-parse'
import { createEmbedding } from './openai'
import { prisma } from './db'
import fs from 'fs/promises'
import path from 'path'
import { randomUUID } from 'crypto'

const CHUNK_SIZE = 1000 // кількість символів в чанку
const CHUNK_OVERLAP = 200 // перекриття між чанками

// Розбиваємо текст на чанки
function splitTextIntoChunks(text: string): string[] {
  if (!text || text.length === 0) {
    return []
  }

  const chunks: string[] = []
  let start = 0
  const step = CHUNK_SIZE - CHUNK_OVERLAP // Реальний крок вперед

  while (start < text.length) {
    const end = Math.min(start + CHUNK_SIZE, text.length)
    const chunk = text.slice(start, end)
    
    if (chunk.length > 0) {
      chunks.push(chunk)
    }
    
    // Переміщуємося вперед, але не назад
    start += step
    
    // Захист від нескінченного циклу
    if (step <= 0) {
      break
    }
  }

  return chunks
}

// Обробка PDF файлу
export async function processPDF(
  filePath: string,
  filename: string,
  chatId: string
) {
  try {
    // Читаємо PDF
    const dataBuffer = await fs.readFile(filePath)
    const data = await pdf(dataBuffer)

    // Перевіряємо чи є текст
    if (!data.text || data.text.trim().length === 0) {
      throw new Error('PDF файл не містить тексту або текст не може бути прочитаний')
    }

    // Створюємо запис документа в БД
    const document = await prisma.document.create({
      data: {
        filename,
        filepath: filePath,
        chatId,
      },
    })

    // Розбиваємо текст на чанки
    const chunks = splitTextIntoChunks(data.text)

    if (chunks.length === 0) {
      throw new Error('Не вдалося розбити PDF на чанки')
    }

    // Створюємо embeddings для кожного чанку (обмежуємо кількість для безпеки)
    const MAX_CHUNKS = 1000 // Максимальна кількість чанків
    const chunksToProcess = chunks.slice(0, MAX_CHUNKS)
    
    const chunksWithEmbeddings = await Promise.all(
      chunksToProcess.map(async (chunk, index) => {
        // Пропускаємо порожні чанки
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

    // Фільтруємо null значення
    const validChunks = chunksWithEmbeddings.filter(
      (chunk): chunk is NonNullable<typeof chunk> => chunk !== null
    )

    // Зберігаємо чанки в БД через raw SQL для підтримки pgvector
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
        // Продовжуємо з наступним чанком
      }
    }

    return document
  } catch (error) {
    console.error('Error processing PDF:', error)
    throw error
  }
}

