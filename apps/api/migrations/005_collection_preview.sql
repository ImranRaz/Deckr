ALTER TABLE collections ADD COLUMN preview_slide_asset_id VARCHAR(36) REFERENCES slide_assets(id);
