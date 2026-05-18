CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TYPE approval_status AS ENUM ('Draft', 'Approved', 'Restricted', 'Retired');
CREATE TYPE editability_score AS ENUM ('High', 'Medium', 'Low', 'Static');

CREATE TABLE source_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  original_name text NOT NULL,
  content_type text,
  storage_path text NOT NULL,
  size_bytes bigint NOT NULL DEFAULT 0,
  checksum text,
  processing_status text NOT NULL DEFAULT 'uploaded',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE source_decks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_file_id uuid NOT NULL REFERENCES source_files(id) ON DELETE CASCADE,
  name text NOT NULL,
  client_name text,
  proposal_archetype text,
  slide_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE slide_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_deck_id uuid NOT NULL REFERENCES source_decks(id) ON DELETE CASCADE,
  slide_number integer NOT NULL,
  title text NOT NULL,
  summary text NOT NULL DEFAULT '',
  extracted_text text NOT NULL DEFAULT '',
  thumbnail_path text,
  taxonomy_category text,
  proposal_archetype text,
  domain text,
  platform text,
  tags jsonb NOT NULL DEFAULT '[]'::jsonb,
  editability_score editability_score NOT NULL DEFAULT 'Medium',
  approval_status approval_status NOT NULL DEFAULT 'Draft',
  embedding vector(1536),
  reuse_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_slide_assets_source_deck ON slide_assets(source_deck_id);
CREATE INDEX idx_slide_assets_taxonomy ON slide_assets(taxonomy_category);
CREATE INDEX idx_slide_assets_archetype ON slide_assets(proposal_archetype);
CREATE INDEX idx_slide_assets_domain ON slide_assets(domain);
CREATE INDEX idx_slide_assets_platform ON slide_assets(platform);
CREATE INDEX idx_slide_assets_tags ON slide_assets USING gin (tags);
CREATE INDEX idx_slide_assets_approval_status ON slide_assets(approval_status);
CREATE INDEX idx_slide_assets_embedding ON slide_assets USING ivfflat (embedding vector_cosine_ops);

CREATE TABLE slide_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  layout_key text NOT NULL,
  thumbnail_path text,
  proposal_archetype text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE proposal_archetypes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE pursuits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  client_name text NOT NULL,
  stage text NOT NULL DEFAULT 'Intake',
  due_date timestamptz,
  rfp_brief text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE requirements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pursuit_id uuid NOT NULL REFERENCES pursuits(id) ON DELETE CASCADE,
  label text NOT NULL,
  description text NOT NULL,
  priority text NOT NULL DEFAULT 'Medium',
  status text NOT NULL DEFAULT 'Open',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE clarification_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pursuit_id uuid NOT NULL REFERENCES pursuits(id) ON DELETE CASCADE,
  question text NOT NULL,
  rationale text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'Draft',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE storyboards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pursuit_id uuid NOT NULL REFERENCES pursuits(id) ON DELETE CASCADE,
  name text NOT NULL,
  narrative text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE storyboard_slides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  storyboard_id uuid NOT NULL REFERENCES storyboards(id) ON DELETE CASCADE,
  slide_asset_id uuid REFERENCES slide_assets(id) ON DELETE SET NULL,
  position integer NOT NULL,
  title text NOT NULL,
  intent text NOT NULL DEFAULT '',
  speaker_notes text NOT NULL DEFAULT ''
);

CREATE TABLE collections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  pursuit_id uuid REFERENCES pursuits(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE collection_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  collection_id uuid NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
  slide_asset_id uuid NOT NULL REFERENCES slide_assets(id) ON DELETE CASCADE,
  position integer NOT NULL DEFAULT 1,
  fit_score numeric,
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_collection_slide UNIQUE(collection_id, slide_asset_id)
);
