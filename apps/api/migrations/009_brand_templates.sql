-- Migration 009: Brand Templates for template-rebased export
-- Supports uploading .POTX/.PPTX brand templates for the "Export as New" feature

CREATE TABLE IF NOT EXISTS brand_templates (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    role TEXT NOT NULL DEFAULT 'overall',
    storage_path TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT 1,
    layout_count INTEGER NOT NULL DEFAULT 0,
    slide_width_emu INTEGER NOT NULL DEFAULT 12192000,
    slide_height_emu INTEGER NOT NULL DEFAULT 6858000,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_brand_templates_role ON brand_templates(role);
CREATE INDEX IF NOT EXISTS idx_brand_templates_active ON brand_templates(is_active);
