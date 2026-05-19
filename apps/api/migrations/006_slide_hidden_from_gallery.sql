ALTER TABLE slide_assets ADD COLUMN hidden_from_gallery BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX idx_slide_assets_hidden_from_gallery ON slide_assets(hidden_from_gallery);
