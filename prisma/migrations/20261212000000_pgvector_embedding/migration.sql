-- Enable pgvector and store embeddings in a native vector column
CREATE EXTENSION IF NOT EXISTS vector;

ALTER TABLE "DocumentChunk" ALTER COLUMN "embedding" TYPE vector(1536) USING "embedding"::vector(1536);
