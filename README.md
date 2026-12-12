# ChatGPT Analog - Веб-застосунок з підтримкою PDF документів

Це повнофункціональний аналог ChatGPT, побудований на Next.js з використанням OpenAI API та векторної бази даних PostgreSQL з pgvector.

## Особливості

- 🔐 Аутентифікація користувачів (реєстрація/вхід)
- 💬 Створення та управління чатами
- 📄 Завантаження PDF файлів
- 🔍 RAG (Retrieval-Augmented Generation) - використання контексту з PDF для відповідей
- 🎨 Сучасний та зручний інтерфейс

## Технології

- **Frontend**: Next.js 14, React, TypeScript
- **Backend**: Next.js API Routes
- **База даних**: PostgreSQL з pgvector
- **ORM**: Prisma
- **AI**: OpenAI API (GPT-3.5-turbo, text-embedding-ada-002)
- **Аутентифікація**: JWT

## Встановлення

### 1. Клонування та встановлення залежностей

```bash
npm install
```

### 2. Налаштування бази даних

1. Встановіть PostgreSQL (версія 12+)
2. Встановіть розширення pgvector:

```sql
CREATE EXTENSION vector;
```

3. Створіть базу даних:

```sql
CREATE DATABASE chatgpt_analog;
```

4. Налаштуйте змінну оточення `DATABASE_URL` у файлі `.env`:

```
DATABASE_URL="postgresql://user:password@localhost:5432/chatgpt_analog?schema=public"
```

### 3. Налаштування змінних оточення

Створіть файл `.env` в корені проекту:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/chatgpt_analog?schema=public"
OPENAI_API_KEY="your-openai-api-key-here"
JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"
```

### 4. Міграція бази даних

```bash
npx prisma generate
npx prisma migrate dev --name init
```

Після міграції виконайте SQL для зміни типу колонки embedding (або використайте файл `prisma/migrations/0001_fix_embedding_type.sql`):

```sql
-- Переконайтеся, що pgvector встановлено
CREATE EXTENSION IF NOT EXISTS vector;

-- Змінюємо тип колонки embedding
ALTER TABLE "DocumentChunk" ALTER COLUMN embedding TYPE vector(1536) USING embedding::vector(1536);
```

### 5. Запуск проекту

```bash
npm run dev
```

Відкрийте [http://localhost:3000](http://localhost:3000) у браузері.

## Структура проекту

```
.
├── app/                    # Next.js App Router
│   ├── api/               # API routes
│   │   ├── auth/         # Аутентифікація
│   │   └── chats/        # API для чатів
│   ├── chat/             # Сторінка чатів
│   └── page.tsx          # Головна сторінка (авторизація)
├── lib/                   # Утиліти
│   ├── auth.ts           # Функції аутентифікації
│   ├── db.ts             # Prisma client
│   ├── openai.ts         # OpenAI інтеграція
│   ├── pdf-processor.ts  # Обробка PDF
│   └── middleware.ts     # Middleware для API
├── prisma/               # Prisma схема
│   └── schema.prisma     # Схема бази даних
└── uploads/              # Завантажені PDF файли
```

## Використання

1. **Реєстрація**: Створіть новий акаунт на головній сторінці
2. **Створення чату**: Натисніть "Новий чат" у бічній панелі
3. **Завантаження PDF**: Натисніть "Завантажити PDF" у чаті та виберіть файл
4. **Спілкування**: Введіть повідомлення та отримайте відповідь з урахуванням контексту з PDF

## API Endpoints

### Аутентифікація

- `POST /api/auth/register` - Реєстрація
- `POST /api/auth/login` - Вхід

### Чати

- `GET /api/chats` - Отримати всі чати
- `POST /api/chats` - Створити новий чат
- `GET /api/chats/[chatId]` - Отримати чат з повідомленнями
- `DELETE /api/chats/[chatId]` - Видалити чат
- `POST /api/chats/[chatId]/messages` - Відправити повідомлення
- `POST /api/chats/[chatId]/upload` - Завантажити PDF

## Примітки

- PDF файли зберігаються локально в директорії `uploads/`
- Embeddings створюються через OpenAI API (модель text-embedding-ada-002)
- Для пошуку використовується cosine similarity через pgvector
- Контекст з PDF додається до системного промпту при відправці повідомлень

## Ліцензія

MIT

