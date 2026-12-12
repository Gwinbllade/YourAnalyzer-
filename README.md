# YourAnalyzer

A web chat application that answers questions about your documents. It connects to the OpenAI API and uses Retrieval-Augmented Generation (RAG): uploaded PDF files are split into fragments, turned into embeddings, stored in a vector database, and used as context for the answers.

## Features

- User registration and sign-in (JWT)
- Multiple chats per user: create, rename, delete
- PDF upload, separate for each chat
- Semantic search over the uploaded documents
- Answers that take both the documents and the chat history into account

The user interface is in Ukrainian.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js 14 (App Router), React 18, TypeScript |
| Backend | Next.js API Routes |
| Database | PostgreSQL with the pgvector extension |
| ORM | Prisma 5 |
| AI | OpenAI API: `gpt-3.5-turbo`, `text-embedding-ada-002` |
| Authentication | JWT, bcrypt |

## How RAG works

**Indexing** (on PDF upload):

1. The text is extracted from the PDF with `pdf-parse`.
2. It is split into chunks of 1000 characters with a 200-character overlap (at most 1000 chunks per file).
3. Each chunk is converted into a 1536-dimensional embedding.
4. The chunks and their embeddings are saved to PostgreSQL.

**Answering** (on each message):

1. An embedding is created for the question.
2. The 5 closest chunks of the current chat are selected by cosine distance.
3. They are added to the system prompt.
4. The prompt and the chat history are sent to the chat model.

## Getting started

You need Node.js 18.17 or newer, PostgreSQL with pgvector, and an OpenAI API key. See [SETUP.md](SETUP.md) for detailed instructions.

```bash
npm install
cp .env.example .env        # then fill in the values
npx prisma generate
npx prisma migrate deploy   # creates the tables and enables pgvector
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment variables

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `OPENAI_API_KEY` | OpenAI API key |
| `JWT_SECRET` | Secret used to sign authentication tokens |

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run start` | Run the production build |
| `npm run lint` | Run ESLint |

## Usage

1. Register an account on the start page.
2. Create a chat with the **+ Новий чат** (New chat) button.
3. Upload a document with the **Завантажити PDF** (Upload PDF) button.
4. Ask questions about the document.

## Project structure

```
.
├── app/                    # Next.js App Router
│   ├── api/
│   │   ├── auth/           # Registration and sign-in
│   │   └── chats/          # Chats, messages, uploads
│   ├── chat/               # Chat page
│   └── page.tsx            # Sign-in / registration page
├── lib/
│   ├── auth.ts             # Password hashing and JWT
│   ├── db.ts               # Prisma client
│   ├── middleware.ts       # Request authentication
│   ├── openai.ts           # OpenAI client and similarity search
│   └── pdf-processor.ts    # PDF parsing, chunking, indexing
├── prisma/
│   ├── migrations/         # Database migrations
│   └── schema.prisma       # Database schema
└── uploads/                # Uploaded files (not committed)
```

## API

All `/api/chats` endpoints require the `Authorization: Bearer <token>` header.

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Register |
| `POST` | `/api/auth/login` | Sign in |
| `GET` | `/api/chats` | List chats |
| `POST` | `/api/chats` | Create a chat |
| `GET` | `/api/chats/[chatId]` | Get a chat with its messages and documents |
| `PATCH` | `/api/chats/[chatId]` | Rename a chat |
| `DELETE` | `/api/chats/[chatId]` | Delete a chat |
| `POST` | `/api/chats/[chatId]/messages` | Send a message |
| `POST` | `/api/chats/[chatId]/upload` | Upload a PDF (`multipart/form-data`, field `file`) |

## Known limitations

- Only PDF files with a text layer are supported; scanned pages are not recognised.
- The `pdf-parse` library is old and may reject some unusually structured PDF files.
- All embeddings of a file are requested at once, so large files can hit OpenAI rate limits.
- If indexing fails part-way, the document may stay in the list with missing fragments.
- Deleting a chat removes its database records but not the files in `uploads/`.
- The whole chat history is sent with every message, so very long chats can exceed the model's context window.

## License

MIT
