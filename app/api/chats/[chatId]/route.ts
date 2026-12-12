import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getAuthUser } from '@/lib/middleware'
import { z } from 'zod'

const updateChatSchema = z.object({
  title: z.string().min(1).max(200),
})

// Отримати чат з повідомленнями
export async function GET(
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

    const chat = await prisma.chat.findFirst({
      where: {
        id: params.chatId,
        userId: user.userId,
      },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
        },
        documents: true,
      },
    })

    if (!chat) {
      return NextResponse.json(
        { error: 'Чат не знайдено' },
        { status: 404 }
      )
    }

    return NextResponse.json(chat)
  } catch (error) {
    console.error('Get chat error:', error)
    return NextResponse.json(
      { error: 'Помилка отримання чату' },
      { status: 500 }
    )
  }
}

// Оновити назву чату
export async function PATCH(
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

    const body = await request.json()
    const { title } = updateChatSchema.parse(body)

    const chat = await prisma.chat.updateMany({
      where: {
        id: params.chatId,
        userId: user.userId,
      },
      data: {
        title,
      },
    })

    if (chat.count === 0) {
      return NextResponse.json(
        { error: 'Чат не знайдено' },
        { status: 404 }
      )
    }

    const updatedChat = await prisma.chat.findUnique({
      where: { id: params.chatId },
    })

    return NextResponse.json(updatedChat)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Невірні дані', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Update chat error:', error)
    return NextResponse.json(
      { error: 'Помилка оновлення чату' },
      { status: 500 }
    )
  }
}

// Видалити чат
export async function DELETE(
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

    await prisma.chat.deleteMany({
      where: {
        id: params.chatId,
        userId: user.userId,
      },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete chat error:', error)
    return NextResponse.json(
      { error: 'Помилка видалення чату' },
      { status: 500 }
    )
  }
}

