# Setup guide

## 1. Install PostgreSQL with pgvector

Choose one option.

### Docker (simplest, any OS)

```bash
docker run -d --name pgvector -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=chatgpt_analog -p 5432:5432 pgvector/pgvector:pg16
```

The database is created automatically, so you can skip step 2.

### Windows (native)

1. Install PostgreSQL from the [official site](https://www.postgresql.org/download/windows/).
2. Build and install pgvector by following the [Windows instructions](https://github.com/pgvector/pgvector#windows) (Visual Studio C++ build tools are required).

### Linux (Ubuntu/Debian)

```bash
sudo apt-get update
sudo apt-get install postgresql postgresql-contrib
sudo apt-get install postgresql-16-pgvector   # match your PostgreSQL version
```

### macOS

```bash
brew install postgresql
brew install pgvector
```

## 2. Create the database

```sql
-- psql -U postgres
CREATE DATABASE chatgpt_analog;
```

## 3. Configure the project

Copy `.env.example` to `.env` and fill in the values:

- `DATABASE_URL`: PostgreSQL connection string
- `OPENAI_API_KEY`: your OpenAI API key
- `JWT_SECRET`: a long random string used to sign JWT tokens

## 4. Install dependencies and migrate the database

```bash
npm install
npx prisma generate
npx prisma migrate deploy
```

The migrations create the tables, enable the `vector` extension and set the type of the embedding column. No manual SQL is needed.

The database user must be allowed to create extensions.

## 5. Run

```bash
npm run dev
```

Open http://localhost:3000.

## Troubleshooting

### `extension "vector" is not available`

pgvector is not installed on the database server. Return to step 1.

### Database connection error

Check `DATABASE_URL` in `.env` and make sure PostgreSQL is running.

### OpenAI API error

Check that `OPENAI_API_KEY` is correct and that the account has available credit.

### `JWT_SECRET is not set`

Add `JWT_SECRET` to `.env` and restart the server.
