import { NextRequest, NextResponse } from 'next/server'
import { getAuthUser } from '@/lib/middleware'
import { prisma } from '@/lib/db'
import { processPDF } from '@/lib/pdf-processor'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'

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

    // Make sure the chat belongs to the user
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

    const formData = await request.formData()
    const file = formData.get('file') as File

    if (!file) {
      return NextResponse.json(
        { error: 'Файл не надано' },
        { status: 400 }
      )
    }

    if (file.type !== 'application/pdf') {
      return NextResponse.json(
        { error: 'Підтримуються тільки PDF файли' },
        { status: 400 }
      )
    }

    // Create the directory for uploaded files
    const uploadsDir = path.join(process.cwd(), 'uploads', params.chatId)
    await mkdir(uploadsDir, { recursive: true })

    // Save the file (basename() blocks path traversal via the file name)
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    const filename = path.basename(file.name)
    const filepath = path.join(uploadsDir, filename)
    await writeFile(filepath, buffer)

    // Process the PDF
    await processPDF(filepath, filename, params.chatId)

    return NextResponse.json({ success: true, filename })
  } catch (error: any) {
    console.error('Upload error:', error)
    
    // Return a more detailed error message
    const errorMessage = error?.message || 'Помилка завантаження файлу'
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    )
  }
}

