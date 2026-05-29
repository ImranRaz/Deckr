-- Full-text search vectors with weighted fields and GIN indexes

-- Slide assets: search vector
ALTER TABLE slide_assets ADD COLUMN search_vector tsvector;

UPDATE slide_assets SET search_vector =
  setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
  setweight(to_tsvector('english', coalesce(summary, '')), 'B') ||
  setweight(to_tsvector('english', coalesce(taxonomy_category, '')), 'B') ||
  setweight(to_tsvector('english', coalesce(extracted_text, '')), 'C') ||
  setweight(to_tsvector('english', coalesce(section_context, '')), 'D') ||
  setweight(to_tsvector('english', coalesce(slide_type, '')), 'D');

CREATE INDEX idx_slide_assets_search_vector ON slide_assets USING GIN (search_vector);

CREATE OR REPLACE FUNCTION slide_assets_search_vector_update() RETURNS trigger AS $$
BEGIN
  NEW.search_vector :=
    setweight(to_tsvector('english', coalesce(NEW.title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(NEW.summary, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(NEW.taxonomy_category, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(NEW.extracted_text, '')), 'C') ||
    setweight(to_tsvector('english', coalesce(NEW.section_context, '')), 'D') ||
    setweight(to_tsvector('english', coalesce(NEW.slide_type, '')), 'D');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_slide_assets_search_vector
  BEFORE INSERT OR UPDATE OF title, summary, taxonomy_category, extracted_text, section_context, slide_type
  ON slide_assets
  FOR EACH ROW
  EXECUTE FUNCTION slide_assets_search_vector_update();

-- Source decks: search vector
ALTER TABLE source_decks ADD COLUMN search_vector tsvector;

UPDATE source_decks SET search_vector =
  setweight(to_tsvector('english', coalesce(name, '')), 'A') ||
  setweight(to_tsvector('english', coalesce(client_name, '')), 'A') ||
  setweight(to_tsvector('english', coalesce(industry, '')), 'B') ||
  setweight(to_tsvector('english', coalesce(domain, '')), 'B') ||
  setweight(to_tsvector('english', coalesce(platform, '')), 'B') ||
  setweight(to_tsvector('english', coalesce(proposal_archetype, '')), 'C') ||
  setweight(to_tsvector('english', coalesce(offering, '')), 'C');

CREATE INDEX idx_source_decks_search_vector ON source_decks USING GIN (search_vector);

CREATE OR REPLACE FUNCTION source_decks_search_vector_update() RETURNS trigger AS $$
BEGIN
  NEW.search_vector :=
    setweight(to_tsvector('english', coalesce(NEW.name, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(NEW.client_name, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(NEW.industry, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(NEW.domain, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(NEW.platform, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(NEW.proposal_archetype, '')), 'C') ||
    setweight(to_tsvector('english', coalesce(NEW.offering, '')), 'C');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_source_decks_search_vector
  BEFORE INSERT OR UPDATE OF name, client_name, industry, domain, platform, proposal_archetype, offering
  ON source_decks
  FOR EACH ROW
  EXECUTE FUNCTION source_decks_search_vector_update();
