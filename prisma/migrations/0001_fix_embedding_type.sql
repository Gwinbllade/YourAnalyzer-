-- Міграція для зміни типу колонки embedding на vector(1536)
-- Виконайте цю міграцію після створення таблиць через Prisma

-- Спочатку переконайтеся, що розширення pgvector встановлено
CREATE EXTENSION IF NOT EXISTS vector;

-- Змінюємо тип колонки embedding
ALTER TABLE "DocumentChunk" ALTER COLUMN embedding TYPE vector(1536) USING embedding::vector(1536);

-- Створюємо індекс для швидкого пошуку (опціонально, для великих обсягів даних)
-- CREATE INDEX ON "DocumentChunk" USING ivfflat (embedding vector_l2_ops) WITH (lists = 100);

