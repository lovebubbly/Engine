-- 006_embeddings_pipeline.sql
-- Enhance module and feedback-loop schema alignment

CREATE EXTENSION IF NOT EXISTS vector;

ALTER TABLE IF EXISTS goals
    ADD COLUMN IF NOT EXISTS source_idea_id UUID;

ALTER TABLE IF EXISTS tasks
    ADD COLUMN IF NOT EXISTS actual_minutes INTEGER CHECK (actual_minutes >= 0 AND actual_minutes <= 1440);

CREATE INDEX IF NOT EXISTS idx_ideas_user_embedding_notnull
ON ideas(user_id)
WHERE embedding IS NOT NULL;

-- pgvector similarity function for ideas
CREATE OR REPLACE FUNCTION match_ideas(
    query_embedding vector(1536),
    match_threshold float,
    match_count int,
    p_user_id uuid
)
RETURNS TABLE (
    id uuid,
    title text,
    raw_input text,
    tags text[],
    similarity float
)
LANGUAGE sql
STABLE
AS $$
    SELECT
        ideas.id,
        ideas.title,
        ideas.raw_input,
        ideas.tags,
        1 - (ideas.embedding <=> query_embedding) AS similarity
    FROM ideas
    WHERE ideas.user_id = p_user_id
      AND ideas.embedding IS NOT NULL
      AND (1 - (ideas.embedding <=> query_embedding)) > match_threshold
    ORDER BY ideas.embedding <=> query_embedding
    LIMIT match_count;
$$;
