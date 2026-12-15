-- More tidying of product text copied from the old site. Safe to run again.
--  * Numbered HTML codes ("&#8217;", "&#8243;") become the characters they
--    stand for (’ and ″).
--  * A highlight that says only "About this item" is dropped; one that
--    starts with it keeps the rest.

CREATE FUNCTION pg_temp.unnum(t text) RETURNS text AS $$
DECLARE m text[];
BEGIN
  IF t IS NULL THEN RETURN NULL; END IF;
  LOOP
    m := regexp_match(t, '&#([0-9]{2,6});');
    EXIT WHEN m IS NULL;
    t := replace(t, '&#' || m[1] || ';', chr(m[1]::int));
  END LOOP;
  RETURN t;
END $$ LANGUAGE plpgsql;

-- A decoded character that is a straight quote or backslash would break the
-- JSON text it sits in, so those are escaped there.
CREATE FUNCTION pg_temp.unnum_json(j jsonb) RETURNS jsonb AS $$
DECLARE t text := j::text; m text[]; c text;
BEGIN
  IF j IS NULL THEN RETURN NULL; END IF;
  LOOP
    m := regexp_match(t, '&#([0-9]{2,6});');
    EXIT WHEN m IS NULL;
    c := chr(m[1]::int);
    IF c IN ('"', '\') THEN c := '\' || c; END IF;
    t := replace(t, '&#' || m[1] || ';', c);
  END LOOP;
  RETURN t::jsonb;
END $$ LANGUAGE plpgsql;

UPDATE "Product" p SET
  name = pg_temp.unnum(name),
  description = pg_temp.unnum(description),
  "inTheBox" = pg_temp.unnum("inTheBox"),
  warranty = pg_temp.unnum(warranty),
  "manufacturerDetails" = pg_temp.unnum("manufacturerDetails"),
  "modelName" = pg_temp.unnum("modelName"),
  highlights = ARRAY(
    SELECT d FROM unnest(p.highlights) WITH ORDINALITY AS u(h, i),
      LATERAL (SELECT trim(regexp_replace(pg_temp.unnum(h), '^\s*About this item\s*:?\s*', '', 'i')) AS d) x
    WHERE d <> '' ORDER BY i
  ),
  specs = pg_temp.unnum_json(specs),
  attrs = pg_temp.unnum_json(attrs),
  "updatedAt" = now()
WHERE p::text ~ '&#[0-9]+;'
   OR EXISTS (SELECT 1 FROM unnest(p.highlights) h WHERE h ~* '^\s*About this item');
