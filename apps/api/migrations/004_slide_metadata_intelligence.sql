ALTER TABLE slide_assets ADD COLUMN slide_type VARCHAR(80);
ALTER TABLE slide_assets ADD COLUMN solution_plan_layer VARCHAR(160);
ALTER TABLE slide_assets ADD COLUMN section_context VARCHAR(255);
ALTER TABLE slide_assets ADD COLUMN confidence_score DOUBLE PRECISION;
ALTER TABLE slide_assets ADD COLUMN classification_reason TEXT;
ALTER TABLE slide_assets ADD COLUMN needs_review BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX idx_slide_assets_slide_type ON slide_assets(slide_type);
CREATE INDEX idx_slide_assets_solution_plan_layer ON slide_assets(solution_plan_layer);
CREATE INDEX idx_slide_assets_needs_review ON slide_assets(needs_review);
