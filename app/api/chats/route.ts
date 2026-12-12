import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getAuthUser } from '@/lib/middleware'
import { z } from 'zod'

const createChatSchema = z.object({
  title: z.string().optional(),
})

// Отримати всі чати користувача
export async function GET(request: NextRequest) {
  try {
    const user = await getAuthUser(request)

    if (!user) {
      return NextResponse.json(
        { error: 'Не авторизовано' },
        { status: 401 }
      )
    }

    const chats = await prisma.chat.findMany({
      where: { userId: user.userId },
      orderBy: { updatedAt: 'desc' },
      include: {
        _count: {
          select: { messages: true },
        },
      },
    })

    return NextResponse.json(chats)
  } catch (error) {
    console.error('Get chats error:', error)
    return NextResponse.json(
      { error: 'Помилка отримання чатів' },
      { status: 500 }
    )
  }
}

// Створити новий чат
export async function POST(request: NextRequest) {
  try {
    const user = await getAuthUser(request)

    if (!user) {
      return NextResponse.json(
        { error: 'Не авторизовано' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { title } = createChatSchema.parse(body)

    const chat = await prisma.chat.create({
      data: {
        title: title || 'New Chat',
        userId: user.userId,
      },
    })

    return NextResponse.json(chat)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Невірні дані', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Create chat error:', error)
    return NextResponse.json(
      { error: 'Помилка створення чату' },
      { status: 500 }
    )
  }
}

