import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getAuthUser } from '@/lib/middleware'
import { openai, createEmbedding, findSimilarChunks } from '@/lib/openai'
import { z } from 'zod'

const sendMessageSchema = z.object({
  content: z.string().min(1),
})

// Відправити повідомлення в чат
export async function POST(
  request: NextRequest,
  { params }: { params: { chatId: string } }
) {
  try {
    const user = await getAuthUser(request)

    if (!user) {
      return NextResponse.json(
        { error: 'Не авторизовано' },
        { status: 401 }
      )
    }

    // Перевіряємо чи чат належить користувачу
    const chat = await prisma.chat.findFirst({
      where: {
        id: params.chatId,
        userId: user.userId,
      },
    })

    if (!chat) {
      return NextResponse.json(
        { error: 'Чат не знайдено' },
        { status: 404 }
      )
    }

    const body = await request.json()
    const { content } = sendMessageSchema.parse(body)

    // Зберігаємо повідомлення користувача
    const userMessage = await prisma.message.create({
      data: {
        role: 'user',
        content,
        chatId: params.chatId,
      },
    })

    // Створюємо embedding для запиту користувача
    const queryEmbedding = await createEmbedding(content)

    // Шукаємо схожі чанки з документів
    const relevantChunks = await findSimilarChunks(
      queryEmbedding,
      params.chatId,
      5
    )

    // Формуємо контекст з релевантних чанків
    const context = relevantChunks
      .map((chunk) => chunk.content)
      .join('\n\n')

    // Отримуємо історію повідомлень
    const messages = await prisma.message.findMany({
      where: { chatId: params.chatId },
      orderBy: { createdAt: 'asc' },
    })

    // Формуємо промпт з контекстом
    const systemPrompt = context
      ? `Ти корисний асистент. Використовуй наступну інформацію з документів для відповіді на питання користувача:\n\n${context}\n\nЯкщо інформація з документів не відповідає на питання, використовуй свої знання.`
      : 'Ти корисний асистент.'

    // Формуємо масив повідомлень для OpenAI
    const openAIMessages: Array<{
      role: 'system' | 'user' | 'assistant'
      content: string
    }> = [
      { role: 'system', content: systemPrompt },
      ...messages.map((msg) => ({
        role: msg.role as 'user' | 'assistant',
        content: msg.content,
      })),
    ]

    // Отримуємо відповідь від OpenAI
    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: openAIMessages,
      temperature: 0.7,
    })

    const assistantMessage = completion.choices[0].message.content || ''

    // Зберігаємо відповідь асистента
    const savedAssistantMessage = await prisma.message.create({
      data: {
        role: 'assistant',
        content: assistantMessage,
        chatId: params.chatId,
      },
    })

    return NextResponse.json({
      userMessage,
      assistantMessage: savedAssistantMessage,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Невірні дані', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Send message error:', error)
    return NextResponse.json(
      { error: 'Помилка відправки повідомлення' },
      { status: 500 }
    )
  }
}

