// Seed файл для тестування (опціонально)
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  // Тут можна додати тестові дані
  console.log('Seed completed')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

