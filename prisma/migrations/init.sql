-- Створення розширення pgvector
CREATE EXTENSION IF NOT EXISTS vector;

-- Створення таблиць (Prisma створить їх автоматично, але потрібно змінити тип embedding)
-- Після міграції Prisma виконайте:

-- ALTER TABLE "DocumentChunk" ALTER COLUMN embedding TYPE vector(1536) USING embedding::vector(1536);

-- Створення індексу для швидкого пошуку (якщо потрібно)
-- CREATE INDEX ON "DocumentChunk" USING ivfflat (embedding vector_l2_ops) WITH (lists = 100);

