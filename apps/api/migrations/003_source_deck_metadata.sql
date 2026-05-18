ALTER TABLE source_decks ADD COLUMN deck_content_type VARCHAR(120);
ALTER TABLE source_decks ADD COLUMN industry VARCHAR(120);
ALTER TABLE source_decks ADD COLUMN domain VARCHAR(120);
ALTER TABLE source_decks ADD COLUMN platform VARCHAR(120);
ALTER TABLE source_decks ADD COLUMN offering VARCHAR(160);
ALTER TABLE source_decks ADD COLUMN implementation_context TEXT;
ALTER TABLE source_decks ADD COLUMN reusable_evidence_type VARCHAR(120);
ALTER TABLE source_decks ADD COLUMN confidentiality VARCHAR(80);
ALTER TABLE source_decks ADD COLUMN approval_status VARCHAR(32) NOT NULL DEFAULT 'Draft';
