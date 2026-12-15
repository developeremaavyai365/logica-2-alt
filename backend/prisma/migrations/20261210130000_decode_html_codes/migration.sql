-- Product text copied from the old site carried HTML codes ("&amp;amp;" for
-- "&", blank "&amp;nbsp;" highlights). Turn them back into the characters,
-- and drop highlights that were only a blank space. Safe to run again.

CREATE FUNCTION pg_temp.unent(t text) RETURNS text AS $$
DECLARE prev text;
BEGIN
  IF t IS NULL THEN RETURN NULL; END IF;
  LOOP
    prev := t;
    t := replace(replace(replace(replace(t, '&nbsp;', ' '), '&lt;', '<'), '&gt;', '>'), '&amp;', '&');
    EXIT WHEN t = prev;
  END LOOP;
  RETURN t;
END $$ LANGUAGE plpgsql;

CREATE TEMP TABLE touched AS
  SELECT id FROM "Product" p WHERE p::text ~ '&(amp|nbsp|lt|gt);';

UPDATE "Product" p SET
  name = pg_temp.unent(name),
  description = pg_temp.unent(description),
  "inTheBox" = pg_temp.unent("inTheBox"),
  warranty = pg_temp.unent(warranty),
  "manufacturerDetails" = pg_temp.unent("manufacturerDetails"),
  "packerDetails" = pg_temp.unent("packerDetails"),
  "importerDetails" = pg_temp.unent("importerDetails"),
  "modelName" = pg_temp.unent("modelName"),
  variant = pg_temp.unent(variant),
  -- A highlight that was only a blank space is dropped, not shown empty.
  highlights = ARRAY(
    SELECT d FROM unnest(p.highlights) WITH ORDINALITY AS u(h, i), LATERAL (SELECT trim(pg_temp.unent(h)) AS d) x
    WHERE d <> '' ORDER BY i
  ),
  specs = CASE WHEN specs IS NULL THEN NULL ELSE pg_temp.unent(specs::text)::jsonb END,
  attrs = CASE WHEN attrs IS NULL THEN NULL ELSE pg_temp.unent(attrs::text)::jsonb END,
  "updatedAt" = now()
WHERE id IN (SELECT id FROM touched);

