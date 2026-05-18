ALTER TABLE slide_assets
ADD COLUMN IF NOT EXISTS tags jsonb NOT NULL DEFAULT '[]'::jsonb;

CREATE INDEX IF NOT EXISTS idx_slide_assets_tags ON slide_assets USING gin (tags);
