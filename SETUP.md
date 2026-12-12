# Детальні інструкції з налаштування

## Крок 1: Встановлення PostgreSQL з pgvector

### Windows:
1. Завантажте PostgreSQL з [офіційного сайту](https://www.postgresql.org/download/windows/)
2. Встановіть PostgreSQL
3. Завантажте pgvector з [GitHub](https://github.com/pgvector/pgvector/releases)
4. Скопіюйте файли pgvector в директорію `lib` PostgreSQL
5. Запустіть PostgreSQL

### Linux (Ubuntu/Debian):
```bash
sudo apt-get update
sudo apt-get install postgresql postgresql-contrib
# Встановлення pgvector
git clone --branch v0.5.1 https://github.com/pgvector/pgvector.git
cd pgvector
make
sudo make install
```

### macOS:
```bash
brew install postgresql
brew install pgvector
```

## Крок 2: Створення бази даних

```sql
-- Підключіться до PostgreSQL
psql -U postgres

-- Створіть базу даних
CREATE DATABASE chatgpt_analog;

-- Підключіться до нової бази даних
\c chatgpt_analog

-- Встановіть розширення pgvector
CREATE EXTENSION vector;
```

## Крок 3: Налаштування проекту

1. Скопіюйте `.env.example` в `.env`
2. Заповніть необхідні змінні:
   - `DATABASE_URL` - URL підключення до PostgreSQL
   - `OPENAI_API_KEY` - ваш API ключ з OpenAI
   - `JWT_SECRET` - випадковий рядок для підпису JWT токенів

## Крок 4: Встановлення залежностей та міграція

```bash
npm install
npx prisma generate
npx prisma migrate dev --name init
```

## Крок 5: Виконання SQL міграції для pgvector

Після створення таблиць через Prisma, виконайте:

```sql
\c chatgpt_analog
ALTER TABLE "DocumentChunk" ALTER COLUMN embedding TYPE vector(1536) USING embedding::vector(1536);
```

Або використайте файл `prisma/migrations/0001_fix_embedding_type.sql`

## Крок 6: Запуск

```bash
npm run dev
```

Відкрийте http://localhost:3000

## Усунення проблем

### Помилка "extension vector does not exist"
Переконайтеся, що pgvector встановлено та активовано:
```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

### Помилка підключення до БД
Перевірте `DATABASE_URL` у файлі `.env` та переконайтеся, що PostgreSQL запущено.

### Помилка з OpenAI API
Перевірте, що `OPENAI_API_KEY` встановлено правильно та має достатньо кредитів.

