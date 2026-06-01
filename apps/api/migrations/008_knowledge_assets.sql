-- Migration 008: Knowledge Assets table for non-PPTX practice documents
-- Supports Excel, PDF, DOCX files as searchable catalog assets

CREATE TABLE IF NOT EXISTS knowledge_assets (
  id TEXT PRIMARY KEY,
  source_file_id TEXT NOT NULL REFERENCES source_files(id) ON DELETE CASCADE,

  -- Identity
  asset_kind TEXT NOT NULL DEFAULT 'document',
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  extracted_text TEXT NOT NULL DEFAULT '',

  -- Spreadsheet-specific (Excel)
  sheet_name TEXT,
  row_count INTEGER,
  column_headers JSON,
  sample_rows JSON,
  full_rows JSON,

  -- Document-specific (PDF)
  page_count INTEGER,

  -- Shared metadata vocabulary (same as slide_assets)
  taxonomy_category TEXT,
  domain TEXT,
  platform TEXT,
  tags JSON NOT NULL DEFAULT '[]',
  approval_status TEXT NOT NULL DEFAULT 'Draft',
  confidence_score REAL,
  needs_review BOOLEAN NOT NULL DEFAULT 0,
  hidden_from_gallery BOOLEAN NOT NULL DEFAULT 0,

  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_knowledge_assets_source_file ON knowledge_assets(source_file_id);
CREATE INDEX IF NOT EXISTS idx_knowledge_assets_asset_kind ON knowledge_assets(asset_kind);
CREATE INDEX IF NOT EXISTS idx_knowledge_assets_domain ON knowledge_assets(domain);
CREATE INDEX IF NOT EXISTS idx_knowledge_assets_platform ON knowledge_assets(platform);
CREATE INDEX IF NOT EXISTS idx_knowledge_assets_taxonomy ON knowledge_assets(taxonomy_category);
CREATE INDEX IF NOT EXISTS idx_knowledge_assets_approval ON knowledge_assets(approval_status);
